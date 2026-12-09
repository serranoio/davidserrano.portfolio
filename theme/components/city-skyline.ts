// San Francisco, seen from out on the bay with the sunrise at the viewer's
// back: the city stands opposite the sun (toward +z) and is drawn straight
// into the dawn's shader, so the same water mirrors it.
//
// Everything is measured in radians of the view: `u` is the bearing from due
// west (positive to the north, which is screen-right), `e` the height above
// the horizon. Sizes follow the real ones as seen from about 3.5 km off the
// Embarcadero; Twin Peaks and Sutro Tower stand some 9 km back, the Golden
// Gate further still.
//
// It is built far to near, each layer laid over the last. Distance is told
// the way air tells it: what is far is thin, so the sky shows through it, and
// fog lies between the layers.
//
// `city( d, aa )` returns what the city puts in front of the sky, colour
// already multiplied by cover (rgb) and the cover itself (a). `cityGlow( d )`
// is the light it throws up into the air above it. Both read the sunrise's
// uniforms; `aa` is the width of one pixel in radians.
export const CITY_SKYLINE_GLSL = /* glsl */ `
float cityHash( float n ) {
  return fract( sin( n * 127.1 ) * 43758.5453 );
}

float cityHash2( vec2 p ) {
  return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
}

// 1 inside |x| < halfWidth, with a one-pixel edge.
float cityBox( float x, float halfWidth, float aa ) {
  return 1.0 - smoothstep( halfWidth - aa, halfWidth + aa, abs( x ) );
}

// 1 below height h, with a one-pixel edge.
float cityBelow( float e, float h, float aa ) {
  return 1.0 - smoothstep( h - aa, h + aa, e );
}

// A hairline following height h. Thinner than a pixel, it is drawn a pixel
// wide and fainter, so it never breaks up.
float cityLine( float e, float h, float halfThickness, float aa ) {
  float least = aa * 0.55;
  return cityBox( e - h, max( halfThickness, least ), aa ) * min( 1.0, halfThickness / least );
}

float cityBump( float u, float at, float width ) {
  float x = ( u - at ) / width;
  return exp( - x * x );
}

// Lays a layer over what is already there.
void cityOver( inout vec4 acc, vec3 colour, float alpha ) {
  acc.rgb = acc.rgb * ( 1.0 - alpha ) + colour * alpha;
  acc.a = acc.a * ( 1.0 - alpha ) + alpha;
}

// How much of the night is left: its lamps go out as the day comes.
float cityNight() {
  return 1.0 - 0.9 * smoothstep( 0.1, 0.85, uDawn );
}

// The sun reaches the tops first and comes down the faces as it climbs.
float cityReached( float e ) {
  float line = mix( 0.11, -0.03, uDawn );
  return smoothstep( line - 0.02, line + 0.02, e );
}

// Sunlight on a surface that gives back \`face\` of it: ember first, and
// never wholly gold.
vec3 citySun( float e, float face ) {
  // The air near the water is thick, so the foot of everything stays dim.
  float clear = 0.4 + 0.6 * smoothstep( 0.0, 0.035, e );
  return mix( uEmber, uGold, 0.4 * uDawn ) * cityReached( e ) * clear * face * ( 0.05 + 0.21 * uDawn ) * uGlow;
}

// A lamp: a point of light of radius \`size\`. Smaller than the pixels can
// show, it is drawn wider and fainter by as much.
float cityLamp( float u, float e, float at, float height, float size, float aa ) {
  float r = max( size, aa * 1.3 );
  vec2 off = vec2( u - at, e - height ) / r;
  float spread = size / r;
  return exp( - dot( off, off ) ) * spread * spread;
}

// A red light on a mast, breathing slowly; steady when motion is stilled.
vec3 cityBeacon( float u, float e, float at, float height, float aa ) {
  float pulse = 0.55 + 0.45 * cos( uTime * 9.0 + at * 40.0 );
  return uCrimson * cityLamp( u, e, at, height, 0.0007, aa ) * pulse * ( 0.35 + 0.65 * cityNight() );
}

// One face of a building. \`x\` runs -1 to 1 across it, \`ux\` is the same in
// radians, \`glass\` says whether it is a curtain wall or masonry.
vec3 cityFace( float x, float ux, float e, float id, float glass, float aa ) {
  float tone = 0.5 + 0.5 * cityHash( id + 1.7 );
  // It is seen a little from one side: one face takes the sun, the other
  // turns away from it.
  float corner = mix( -0.6, 0.6, cityHash( id + 5.3 ) );
  float front = smoothstep( -0.08, 0.08, ( x - corner ) * sign( cityHash( id + 6.1 ) - 0.5 ) );

  // Floors and bays, each building's own.
  vec2 size = vec2( mix( 0.0011, 0.002, cityHash( id + 4.1 ) ), mix( 0.0016, 0.0026, cityHash( id + 3.1 ) ) );
  vec2 grid = vec2( ux, e ) / size;
  vec2 cell = floor( grid );
  vec2 within = abs( fract( grid ) - 0.5 );
  // Too fine for the pixels, the grid settles to its own average.
  float detail = clamp( min( size.x, size.y ) / ( aa * 2.0 ) - 0.5, 0.0, 1.0 );
  float pane = ( 1.0 - smoothstep( 0.28, 0.4, within.x ) ) * ( 1.0 - smoothstep( 0.24, 0.36, within.y ) );

  // A few rooms alight, and now and then a whole floor.
  float share = mix( 0.03, 0.3, pow( cityHash( id + 6.7 ), 2.0 ) ) + 0.4 * step( 0.88, cityHash( cell.y * 1.3 + id * 3.1 ) );
  float lit = step( 1.0 - share, cityHash2( cell + id * 17.0 ) );
  float windows = mix( share * 0.4, lit * pane, detail );
  vec3 lamp = mix( uGold, uCore, cityHash2( cell.yx + id ) ) * ( 0.5 + 0.5 * cityHash2( cell * 2.3 + id ) );

  vec3 colour = uCity * ( 0.7 + 0.6 * tone );
  // Glass gives the sky back pane by pane; stone takes the light whole.
  float glazing = mix( 1.0, 0.74 + 0.4 * pane, detail * glass );
  colour += citySun( e, mix( 0.36, 1.0, front ) * tone * mix( 0.85, 1.1, glass ) ) * glazing;
  colour += lamp * windows * 0.42 * cityNight();
  // Here and there a pane throws the sun straight back.
  float glint = step( 0.985, cityHash2( cell * 1.7 + id * 5.0 ) ) * glass * front * pane * detail;
  colour += uCore * glint * cityReached( e ) * smoothstep( 0.3, 0.9, uDawn ) * 0.65;
  return colour;
}

// A tower's outline. Style 0 is a flat roof, 1 a setback crown, 2 two
// setbacks and a mast, 3 a roof cut on the slant.
float cityTower( float ux, float e, float w, float h, float style, float aa ) {
  float n = e / h;
  float width = w;
  float top = h;
  if ( style > 2.5 ) {
    top = h * ( 1.0 + 0.07 * ux / w );
  } else if ( style > 0.5 ) {
    width *= mix( 1.0, 0.62, step( 0.84, n ) );
    if ( style > 1.5 ) width *= mix( 1.0, 0.5, step( 0.93, n ) );
  }
  float cover = cityBox( ux, width, aa ) * cityBelow( e, top, aa );
  if ( style > 1.5 && style < 2.5 ) {
    cover = max( cover, 0.8 * cityBox( ux, aa * 0.6, aa ) * cityBelow( e, h * 1.16, aa ) );
  }
  return cover;
}

// One row of ordinary buildings, each in a cell of bearing \`width\` wide.
// They climb in two clusters, south of Market and the Financial District,
// with a few on Rincon Hill, and fall away along the waterfront.
float cityRow( float u, float e, float width, float seed, float low, float high, float aa, out vec3 colour ) {
  float cell = floor( u / width );
  float id = cell + seed;
  float c = ( cell + 0.5 + 0.2 * ( cityHash( id + 8.3 ) - 0.5 ) ) * width;
  float towers = 0.9 * cityBump( c, -0.1, 0.07 ) + 0.75 * cityBump( c, 0.05, 0.06 ) + 0.5 * cityBump( c, -0.2, 0.025 );
  float extent = smoothstep( -0.29, -0.23, c ) * ( 1.0 - smoothstep( 0.4, 0.5, c ) );
  float rise = cityHash( id );
  float h = ( low * ( 0.5 + cityHash( id + 4.9 ) ) + high * towers * rise * rise ) * extent;
  float w = width * ( 0.24 + 0.16 * cityHash( id + 7.3 ) );
  float style = h < 0.022 ? 0.0 : floor( cityHash( id + 2.2 ) * 4.0 );
  float ux = u - c;
  colour = cityFace( ux / w, ux, e, id, step( 0.45, cityHash( id + 9.1 ) ), aa );
  return cityTower( ux, e, w, h, style, aa );
}

// The far land: the ridge of Twin Peaks behind the city and, north across
// the Golden Gate, the Marin Headlands rising to Mount Tamalpais.
float cityFarHills( float u ) {
  return 0.02 * cityBump( u, -0.13, 0.24 )
    + 0.005 * ( cityBump( u, -0.31, 0.012 ) + cityBump( u, -0.285, 0.012 ) )
    + 0.022 * cityBump( u, 0.8, 0.15 ) + 0.012 * cityBump( u, 1.02, 0.1 );
}

// The city's own hills, roofed over: Rincon, Nob and Russian, Telegraph.
float cityNearHills( float u ) {
  float land = 0.011 * cityBump( u, -0.21, 0.04 ) + 0.013 * cityBump( u, 0.17, 0.1 ) + 0.024 * cityBump( u, 0.36, 0.05 );
  float roofs = 0.0022 * cityHash( floor( u / 0.0035 ) ) * smoothstep( -0.3, -0.22, u ) * ( 1.0 - smoothstep( 0.42, 0.5, u ) );
  return land + roofs;
}

// House lights scattered over a hillside.
float cityHouseLights( float u, float e, float aa ) {
  vec2 size = vec2( 0.0026, 0.002 );
  vec2 grid = vec2( u, e ) / size;
  vec2 cell = floor( grid );
  vec2 off = ( fract( grid ) - 0.5 - 0.3 * ( vec2( cityHash2( cell ), cityHash2( cell.yx + 3.0 ) ) - 0.5 ) ) * 3.2;
  float detail = clamp( size.y / ( aa * 2.0 ) - 0.5, 0.0, 1.0 );
  float on = step( 0.82, cityHash2( cell + 11.0 ) );
  return mix( 0.03, on * exp( - dot( off, off ) * 4.0 ), detail );
}

// Fog off the ocean, lying over the far hills and pouring through the Golden
// Gate. Returns how thick it is here.
float cityFog( float u, float e ) {
  float drift = uTime * 0.05;
  float billow = noise( vec3( u * 7.0 + drift, 1.3, drift * 0.4 ) ) + 0.5 * noise( vec3( u * 19.0 + drift * 1.7, 4.1, drift ) );
  float top = 0.011 + 0.017 * cityBump( u, -0.16, 0.26 ) + 0.005 * cityBump( u, 0.66, 0.13 ) + 0.011 * ( billow - 0.75 );
  float body = 1.0 - smoothstep( top - 0.013, top + 0.004, e );
  float wisps = 0.75 + 0.25 * noise( vec3( u * 30.0 + drift * 2.0, e * 160.0, drift ) );
  return body * wisps * 0.86;
}

// Mist on the water at the city's feet.
float cityMist( float u, float e ) {
  float drift = uTime * 0.08;
  float top = 0.003 + 0.004 * noise( vec3( u * 16.0 - drift, 7.7, drift * 0.5 ) );
  return ( 1.0 - smoothstep( 0.0, top, e ) ) * 0.42;
}

// Fog is lit from below by the city at night, and takes the dawn on its
// upper side before anything else does.
vec3 cityFogColour( float u, float e ) {
  vec3 colour = uSea * 2.6 + mix( uGold, uEmber, 0.3 ) * 0.05 * cityBump( u, -0.02, 0.3 ) * cityNight();
  colour += mix( uCrimson, uEmber, 0.6 ) * ( 0.012 + 0.15 * uDawn ) * uGlow;
  colour += uGold * 0.13 * uDawn * uDawn * smoothstep( 0.0, 0.03, e );
  return colour;
}

// A bridge cable hung from (ua, ha) to (ub, hb), sagging by \`sag\` at
// mid-span. Returns its height, or -1 outside the span.
float cityCable( float u, float ua, float ha, float ub, float hb, float sag ) {
  float t = ( u - ua ) / ( ub - ua );
  if ( t < 0.0 || t > 1.0 ) return -1.0;
  return mix( ha, hb, t ) - sag * 4.0 * t * ( 1.0 - t );
}

// The Bay Bridge's western span: four towers from the city (right) out to
// Yerba Buena Island (left), growing as the bridge comes toward the eye.
float bayScale( float u ) {
  return 1.0 + 0.9 * clamp( ( -0.27 - u ) / 0.5, 0.0, 1.0 );
}

float bayDeck( float u ) {
  return 0.011 * bayScale( u );
}

float bayTop( float u ) {
  return 0.034 * bayScale( u );
}

// The height of the bridge's cable at bearing u (-1 where there is none):
// two suspension spans end to end, meeting at a central anchorage.
float bayCable( float u ) {
  float h = -1.0;
  for ( int i = 0; i < 2; i ++ ) {
    float near = i == 0 ? -0.34 : -0.58;
    float far = i == 0 ? -0.44 : -0.69;
    float shore = i == 0 ? -0.27 : -0.51;
    float anchor = i == 0 ? -0.51 : -0.77;
    float mid = 0.5 * ( near + far );
    float sag = bayTop( mid ) - bayDeck( mid ) - 0.003 * bayScale( mid );
    h = max( h, cityCable( u, far, bayTop( far ), near, bayTop( near ), sag ) );
    h = max( h, cityCable( u, near, bayTop( near ), shore, bayDeck( shore ), 0.0015 ) );
    h = max( h, cityCable( u, anchor, bayDeck( anchor ), far, bayTop( far ), 0.0015 ) );
  }
  return h;
}

void cityBayBridge( inout vec4 acc, float u, float e, float aa ) {
  if ( u > -0.25 || u < -0.8 || e > 0.07 ) return;
  float scale = bayScale( u );
  float deckAt = bayDeck( u );
  float cableAt = bayCable( u );
  float deck = cityLine( e, deckAt, 0.0007 * scale, aa );
  float cable = cableAt < 0.0 ? 0.0 : cityLine( e, cableAt, 0.0003 * scale, aa );
  // The suspenders are too fine to draw one by one: a veil between cable and deck.
  float veil = cableAt < 0.0 ? 0.0 : 0.16 * step( deckAt, e ) * step( e, cableAt );
  float towers = 0.0;
  for ( int i = 0; i < 4; i ++ ) {
    float at = i == 0 ? -0.34 : i == 1 ? -0.44 : i == 2 ? -0.58 : -0.69;
    float top = bayTop( at );
    float width = 0.0011 * bayScale( at ) * ( 1.0 + 0.5 * clamp( 1.0 - e / top, 0.0, 1.0 ) );
    towers = max( towers, cityBox( u - at, width, aa ) * cityBelow( e, top, aa ) );
    acc.rgb += cityBeacon( u, e, at, top + 0.001, aa );
  }
  float cover = max( max( deck, cable ), max( towers, veil ) );
  vec3 colour = uCity * 1.5 + citySun( e, 0.6 );
  // Its lights: a string of them along the cables, lamps along the roadway.
  cityOver( acc, colour, cover * 0.92 );
  float spacing = 0.0019 * scale;
  float beadAt = ( floor( u / spacing ) + 0.5 ) * spacing;
  float night = cityNight();
  if ( cableAt >= 0.0 ) acc.rgb += uCore * cityLamp( u, e, beadAt, bayCable( beadAt ), 0.00032 * scale, aa ) * 1.3 * night;
  acc.rgb += uGold * cityLamp( u, e, beadAt, bayDeck( beadAt ) + 0.0009 * scale, 0.00032 * scale, aa ) * 0.7 * night;
}

// The Golden Gate Bridge, far to the north-west and thin with distance.
void cityGoldenGate( inout vec4 acc, float u, float e, float aa ) {
  if ( u < 0.55 || u > 0.74 || e > 0.03 ) return;
  float deckAt = 0.0065;
  float top = 0.0225;
  float cableAt = max(
    cityCable( u, 0.6, top, 0.69, top, top - deckAt - 0.001 ),
    max( cityCable( u, 0.562, deckAt, 0.6, top, 0.001 ), cityCable( u, 0.69, top, 0.728, deckAt, 0.001 ) )
  );
  float deck = cityLine( e, deckAt, 0.0004, aa ) * step( 0.562, u ) * step( u, 0.728 );
  float cable = cableAt < 0.0 ? 0.0 : cityLine( e, cableAt, 0.0002, aa );
  float towers = max( cityBox( u - 0.6, 0.0009, aa ), cityBox( u - 0.69, 0.0009, aa ) ) * cityBelow( e, top, aa );
  // International orange: it takes the dawn as ember.
  vec3 colour = uCity * 1.4 + uEmber * 0.02 + citySun( e, 1.0 ) * vec3( 1.0, 0.72, 0.6 );
  cityOver( acc, colour, max( max( deck, cable ), towers ) * 0.62 );
  acc.rgb += ( cityBeacon( u, e, 0.6, top + 0.0008, aa ) + cityBeacon( u, e, 0.69, top + 0.0008, aa ) ) * 0.7;
}

// Sutro Tower on its hill: three legs drawn in to a waist, three decks
// across them, and the masts above.
void citySutro( inout vec4 acc, float u, float e, float aa ) {
  float x = u + 0.25;
  float base = cityFarHills( -0.25 ) - 0.002;
  float top = 0.058;
  float n = ( e - base ) / ( top - base );
  if ( n < 0.0 || n > 1.05 || abs( x ) > 0.007 ) return;
  float spread = mix( 0.0042, 0.0014, smoothstep( 0.0, 0.62, n ) ) + 0.0012 * smoothstep( 0.62, 0.85, n );
  float stroke = max( 0.00035, aa * 0.5 );
  float inside = step( n, 1.0 );
  float legs = cityBox( abs( x ) - spread, stroke, aa ) * step( n, 0.85 );
  float middle = cityBox( x, stroke, aa ) * step( 0.3, n ) * inside;
  float masts = cityBox( abs( x ) - 0.0026, stroke, aa ) * step( 0.85, n ) * inside;
  float deckHalf = 0.016;
  float decks = max(
    cityBox( n - 0.3, deckHalf, 0.01 ),
    max( cityBox( n - 0.62, deckHalf, 0.01 ), cityBox( n - 0.85, deckHalf, 0.01 ) )
  ) * cityBox( x, spread, aa );
  float cover = max( max( legs, middle ), max( masts, decks ) );
  cityOver( acc, uCity * 1.3 + citySun( e, 0.75 ), cover * 0.66 );
  acc.rgb += cityBeacon( u, e, -0.25, top, aa ) + cityBeacon( u, e, -0.2526, top, aa ) + cityBeacon( u, e, -0.2474, top, aa );
}

// Salesforce Tower: the tallest, drawing in to a rounded crown that glows
// through the night.
void citySalesforce( inout vec4 acc, float u, float e, float aa ) {
  float ux = u + 0.1;
  float h = 0.094;
  if ( abs( ux ) > 0.01 || e > h + 0.002 ) return;
  float n = clamp( e / h, 0.0, 1.0 );
  float w = 0.0085 * ( 1.0 - 0.42 * pow( n, 2.6 ) );
  float crown = h - 0.005 * pow( abs( ux ) / 0.005, 2.0 );
  float cover = cityBox( ux, w, aa ) * cityBelow( e, crown, aa );
  vec3 colour = cityFace( ux / w, ux, e, 501.0, 1.0, aa );
  colour += mix( uGold, uCore, 0.5 ) * smoothstep( 0.87, 0.99, n ) * 0.16 * cityNight();
  cityOver( acc, colour, cover * 0.96 );
}

// The Transamerica Pyramid: pale stone, two wings high on its sides, and a
// cap of bare metal that takes the sun before anything below it.
void cityPyramid( inout vec4 acc, float u, float e, float aa ) {
  float ux = u - 0.09;
  float h = 0.078;
  if ( abs( ux ) > 0.012 || e > h + 0.002 ) return;
  float n = clamp( e / h, 0.0, 1.0 );
  float w = 0.0102 * ( 1.0 - n ) + 0.0012 * step( 0.5, n ) * step( n, 0.74 );
  float cover = cityBox( ux, w, aa ) * cityBelow( e, h, aa );
  float cap = smoothstep( 0.78, 0.8, n );
  vec3 colour = mix( cityFace( ux / 0.0102, ux, e, 502.0, 0.0, aa ), uCity * 1.5 + citySun( e, 1.5 ), cap );
  colour += citySun( e, 0.35 ) * ( 1.0 - cap );
  cityOver( acc, colour, cover * 0.96 );
}

// A plain tower at a known place.
void cityNamed( inout vec4 acc, float u, float e, float at, float w, float h, float style, float glass, float shade, float id, float aa ) {
  float ux = u - at;
  if ( abs( ux ) > w + 0.002 || e > h * 1.2 ) return;
  vec3 colour = cityFace( ux / w, ux, e, id, glass, aa ) * shade;
  cityOver( acc, colour, cityTower( ux, e, w, h, style, aa ) * 0.96 );
}

// The waterfront: long low piers, the Ferry Building and its clock tower,
// and the lamps of the Embarcadero.
void cityWaterfront( inout vec4 acc, float u, float e, float aa ) {
  if ( e > 0.03 ) return;
  vec3 colour;
  float piers = cityRow( u, e, 0.021, 150.0, 0.0042, 0.0, aa, colour );
  cityOver( acc, colour * 0.8, piers );

  float ux = u - 0.035;
  float tower = max(
    cityBox( ux, 0.0011, aa ) * cityBelow( e, 0.0165, aa ),
    cityBox( ux, 0.0011 * clamp( ( 0.0215 - e ) / 0.005, 0.0, 1.0 ), aa ) * cityBelow( e, 0.0215, aa )
  );
  float hall = cityBox( ux, 0.011, aa ) * cityBelow( e, 0.0048, aa );
  vec3 stone = uCity * 1.5 + citySun( e, 0.95 ) + uCore * 0.05 * cityNight();
  cityOver( acc, stone, max( tower, hall ) );
  // The clock's face, lit.
  acc.rgb += mix( uGold, uCore, 0.6 ) * cityLamp( u, e, 0.035, 0.0142, 0.0007, aa ) * 0.55 * cityNight();

  float along = smoothstep( -0.27, -0.25, u ) * ( 1.0 - smoothstep( 0.44, 0.5, u ) );
  float spacing = 0.0052;
  float lampAt = ( floor( u / spacing ) + 0.5 ) * spacing;
  float burning = step( 0.35, cityHash( lampAt * 311.0 ) ) * ( 0.4 + 0.6 * cityHash( lampAt * 173.0 ) );
  acc.rgb += uGold * cityLamp( u, e, lampAt + spacing * 0.3 * ( cityHash( lampAt * 91.0 ) - 0.5 ), 0.0016, 0.0005, aa ) * along * burning * 0.3 * cityNight();
}

// The light the city throws into the air above itself.
vec3 cityGlow( vec3 d ) {
  if ( d.z < 0.2 ) return vec3( 0.0 );
  float u = atan( - d.x, d.z );
  float e = d.y / length( d.xz );
  float dome = cityBump( u, -0.02, 0.34 ) * exp( - e / 0.07 );
  return mix( uGold, uEmber, 0.35 ) * dome * 0.03 * cityNight() * smoothstep( 0.2, 0.5, d.z );
}

vec4 city( vec3 d, float aa ) {
  vec4 acc = vec4( 0.0 );
  // Nothing of it lies on the sun's side, or high in the sky.
  if ( d.z < 0.3 ) return acc;
  float u = atan( - d.x, d.z );
  float e = d.y / length( d.xz );
  if ( e > 0.115 ) return acc;
  vec3 layer;

  // The far hills, their houses' lights, and what stands on them.
  float far = cityBelow( e, cityFarHills( u ), aa );
  vec3 farColour = uCity * 1.25 + citySun( e, 0.12 );
  farColour += uGold * cityHouseLights( u, e, aa ) * 0.3 * cityNight() * ( 1.0 - smoothstep( 0.2, 0.4, u ) );
  cityOver( acc, farColour, far * 0.6 );
  cityGoldenGate( acc, u, e, aa );
  citySutro( acc, u, e, aa );

  // Alcatraz and its lighthouse.
  float rock = min( 0.0062, 0.009 * cityBump( u, 0.5, 0.022 ) );
  float island = max( cityBelow( e, rock, aa ), cityBox( u - 0.496, 0.0006, aa ) * cityBelow( e, 0.0105, aa ) );
  cityOver( acc, uCity * 1.2 + citySun( e, 0.3 ), island * 0.8 );
  float sweep = pow( 0.5 + 0.5 * cos( uTime * 10.5 ), 6.0 );
  acc.rgb += uCore * cityLamp( u, e, 0.496, 0.0108, 0.0007, aa ) * ( 0.25 + 0.75 * sweep ) * 0.8 * cityNight();

  // Fog between the far land and the city.
  cityOver( acc, cityFogColour( u, e ), cityFog( u, e ) );

  // The city's own hills, and Coit Tower floodlit on Telegraph Hill.
  float near = cityBelow( e, cityNearHills( u ), aa );
  vec3 nearColour = uCity + citySun( e, 0.22 ) + uGold * cityHouseLights( u + 0.7, e, aa ) * 0.42 * cityNight();
  cityOver( acc, nearColour, near * 0.88 );
  float coit = cityBox( u - 0.36, 0.0009, aa ) * cityBelow( e, 0.041, aa ) * step( 0.02, e );
  float flood = 1.0 - 0.7 * smoothstep( 0.024, 0.041, e );
  cityOver( acc, uCity * 1.5 + citySun( e, 0.7 ) + mix( uGold, uCore, 0.6 ) * 0.11 * flood * cityNight(), coit );

  // Downtown, back to front.
  float back = cityRow( u, e, 0.019, 40.0, 0.006, 0.056, aa, layer );
  cityOver( acc, layer, back * 0.86 );
  cityNamed( acc, u, e, 0.045, 0.0068, 0.066, 0.0, 0.0, 0.8, 508.0, aa );
  citySalesforce( acc, u, e, aa );
  cityPyramid( acc, u, e, aa );
  cityNamed( acc, u, e, -0.123, 0.0036, 0.062, 2.0, 1.0, 1.0, 504.0, aa );

  float mid = cityRow( u, e, 0.013, 90.0, 0.005, 0.036, aa, layer );
  cityOver( acc, layer * 0.9, mid );
  cityNamed( acc, u, e, -0.2, 0.0026, 0.056, 3.0, 1.0, 0.9, 505.0, aa );

  // The bridge comes ashore in front of them, from Yerba Buena Island.
  cityBayBridge( acc, u, e, aa );
  float yerbaBuena = cityBelow( e, 0.05 * cityBump( u, -0.87, 0.085 ), aa );
  cityOver( acc, uCity * 0.8 + citySun( e, 0.14 ), yerbaBuena );

  cityWaterfront( acc, u, e, aa );
  cityOver( acc, cityFogColour( u, e ) * 0.6, cityMist( u, e ) );
  return acc;
}
`;
