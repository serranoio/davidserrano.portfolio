// San Francisco, seen from out on the bay with the sunrise at the viewer's
// back: the skyline stands opposite the sun (toward +z) and is drawn straight
// into the dawn's shader, so the same water mirrors it.
//
// Everything is measured in radians of the view: `u` is the bearing from due
// west (positive to the north, which is screen-right), `e` the height above
// the horizon. Sizes follow the real ones as seen from about 3.5 km off the
// Embarcadero; the far hills and Sutro Tower stand some 9 km back.
//
// `city( d, aa )` returns the light the city gives off toward the eye (rgb)
// and how much of the pixel it covers (a). It reads the sunrise's uniforms
// uDawn, uGlow, uEmber and uGold; `aa` is the width of one pixel in radians.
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

// A line of the given half-thickness following height h.
float cityLine( float e, float h, float halfThickness, float aa ) {
  return cityBox( e - h, halfThickness, aa );
}

// The land behind the towers: Twin Peaks, Telegraph Hill, and Yerba Buena
// Island where the bridge comes ashore.
float cityHills( float u ) {
  float twinPeaks = 0.024 * exp( - pow( ( u + 0.2 ) / 0.22, 2.0 ) );
  float telegraph = 0.026 * exp( - pow( ( u - 0.36 ) / 0.06, 2.0 ) );
  float yerbaBuena = 0.05 * exp( - pow( ( u + 0.85 ) / 0.085, 2.0 ) );
  return twinPeaks + telegraph + yerbaBuena;
}

// One row of ordinary buildings, each a cell of bearing \`width\` wide. They
// crowd and climb toward downtown and thin out along the waterfront.
// Returns coverage; \`id\` names the building under the pixel.
float cityBlocks( float u, float e, float width, float seed, float scale, float aa, out float id ) {
  float cell = floor( u / width );
  id = cell + seed;
  float centre = ( cell + 0.5 ) * width;
  float downtown = exp( - pow( ( centre + 0.02 ) / 0.17, 2.0 ) );
  float extent = smoothstep( -0.3, -0.23, centre ) * ( 1.0 - smoothstep( 0.4, 0.52, centre ) );
  float rise = cityHash( id );
  float top = ( 0.003 + 0.006 * cityHash( id + 4.9 ) + 0.055 * downtown * rise * rise ) * scale * extent;
  float halfWidth = width * ( 0.3 + 0.17 * cityHash( id + 7.3 ) );
  return cityBox( u - centre, halfWidth, aa ) * cityBelow( e, top, aa );
}

// The Bay Bridge's western span: four towers from the city (right) out to
// Yerba Buena Island (left), growing as the bridge comes toward the eye.
float bridgeScale( float u ) {
  return 1.0 + 0.9 * clamp( ( -0.27 - u ) / 0.5, 0.0, 1.0 );
}

float bridgeDeck( float u ) {
  return 0.011 * bridgeScale( u );
}

float bridgeTop( float u ) {
  return 0.034 * bridgeScale( u );
}

// A cable hung from (ua, ha) to (ub, hb), sagging by \`sag\` at mid-span.
float bridgeCable( float u, float e, float ua, float ha, float ub, float hb, float sag, float aa ) {
  float t = ( u - ua ) / ( ub - ua );
  float within = step( 0.0, t ) * step( t, 1.0 );
  float h = mix( ha, hb, t ) - sag * 4.0 * t * ( 1.0 - t );
  return within * cityLine( e, h, 0.0006 * bridgeScale( u ), aa );
}

// A main span between two towers: the cable dips almost to the deck.
float bridgeSpan( float u, float e, float ua, float ub, float aa ) {
  float mid = 0.5 * ( ua + ub );
  float sag = bridgeTop( mid ) - bridgeDeck( mid ) - 0.003 * bridgeScale( mid );
  return bridgeCable( u, e, ua, bridgeTop( ua ), ub, bridgeTop( ub ), sag, aa );
}

// A side span: from a tower's top down to the deck at an anchorage.
float bridgeSide( float u, float e, float tower, float anchor, float aa ) {
  float ua = min( tower, anchor );
  float ub = max( tower, anchor );
  float ha = ua == tower ? bridgeTop( ua ) : bridgeDeck( ua );
  float hb = ub == tower ? bridgeTop( ub ) : bridgeDeck( ub );
  return bridgeCable( u, e, ua, ha, ub, hb, 0.002, aa );
}

float bridgeTower( float u, float e, float at, float aa ) {
  return cityBox( u - at, 0.0015 * bridgeScale( at ), aa ) * cityBelow( e, bridgeTop( at ), aa );
}

float cityBridge( float u, float e, float aa ) {
  float along = step( -0.78, u ) * step( u, -0.26 );
  float deck = along * cityLine( e, bridgeDeck( u ), 0.001 * bridgeScale( u ), aa );
  float towers = max(
    max( bridgeTower( u, e, -0.34, aa ), bridgeTower( u, e, -0.44, aa ) ),
    max( bridgeTower( u, e, -0.58, aa ), bridgeTower( u, e, -0.69, aa ) )
  );
  float cables = max(
    max( bridgeSpan( u, e, -0.44, -0.34, aa ), bridgeSpan( u, e, -0.69, -0.58, aa ) ),
    max(
      max( bridgeSide( u, e, -0.34, -0.27, aa ), bridgeSide( u, e, -0.44, -0.51, aa ) ),
      max( bridgeSide( u, e, -0.58, -0.51, aa ), bridgeSide( u, e, -0.69, -0.77, aa ) )
    )
  );
  return max( deck, max( towers, cables ) );
}

// Sutro Tower on its hill: three legs drawn in to a waist, three decks
// across them, and the masts above.
float citySutro( float u, float e, float aa ) {
  float x = u + 0.25;
  float base = cityHills( -0.25 );
  float n = ( e - base ) / ( 0.057 - base );
  if ( n < 0.0 || n > 1.0 || abs( x ) > 0.006 ) return 0.0;
  float spread = mix( 0.0042, 0.0014, smoothstep( 0.0, 0.62, n ) ) + 0.0012 * smoothstep( 0.62, 0.85, n );
  float stroke = 0.00045;
  float legs = cityBox( abs( x ) - spread, stroke, aa ) * step( n, 0.85 );
  float middle = cityBox( x, stroke, aa ) * step( 0.3, n );
  float masts = cityBox( abs( x ) - 0.0026, stroke, aa ) * step( 0.85, n );
  float decks = max(
    cityBox( n - 0.3, 0.02, aa * 30.0 ),
    max( cityBox( n - 0.62, 0.02, aa * 30.0 ), cityBox( n - 0.85, 0.02, aa * 30.0 ) )
  ) * cityBox( x, spread, aa );
  return max( max( legs, middle ), max( masts, decks ) );
}

// Salesforce Tower: the tallest, drawing in to a rounded crown.
float citySalesforce( float u, float e, float aa ) {
  float n = clamp( e / 0.094, 0.0, 1.0 );
  float halfWidth = 0.0085 * ( 1.0 - 0.45 * pow( n, 2.5 ) );
  return cityBox( u + 0.1, halfWidth, aa ) * cityBelow( e, 0.094, aa );
}

// The Transamerica Pyramid.
float cityPyramid( float u, float e, float aa ) {
  float n = clamp( e / 0.078, 0.0, 1.0 );
  return cityBox( u - 0.09, 0.0105 * ( 1.0 - n ), aa ) * cityBelow( e, 0.078, aa );
}

// Coit Tower on Telegraph Hill.
float cityCoit( float u, float e, float aa ) {
  return cityBox( u - 0.36, 0.0013, aa ) * cityBelow( e, 0.043, aa ) * step( 0.02, e );
}

// Lit windows: a fine grid over a building's face, a few cells of it alight.
float cityWindows( float u, float e, float id ) {
  vec2 grid = vec2( u / 0.0032, e / 0.0036 );
  vec2 cell = floor( grid );
  vec2 within = abs( fract( grid ) - 0.5 );
  float lit = step( mix( 0.72, 0.97, cityHash( id + 3.1 ) ), cityHash2( cell + id * 17.0 ) );
  return lit * ( 1.0 - smoothstep( 0.12, 0.3, within.x ) ) * ( 1.0 - smoothstep( 0.15, 0.32, within.y ) );
}

vec4 city( vec3 d, float aa ) {
  // Nothing of it lies on the sun's side.
  if ( d.z < 0.35 ) return vec4( 0.0 );
  float u = atan( - d.x, d.z );
  float e = d.y / length( d.xz );
  if ( e > 0.11 ) return vec4( 0.0 );

  // Far to near. \`face\` is how much of the dawn a surface gives back,
  // \`windows\` whether it has any to light.
  float cover = cityBelow( e, cityHills( u ), aa );
  float face = 0.1;
  float windows = 0.0;
  float id = 0.0;

  float sutro = citySutro( u, e, aa );
  cover = max( cover, sutro );
  face = mix( face, 0.3, sutro );

  float blockId;
  float back = cityBlocks( u, e, 0.019, 40.0, 1.0, aa, blockId );
  cover = max( cover, back );
  face = mix( face, 0.4 + 0.3 * cityHash( blockId + 1.7 ), back );
  windows = mix( windows, 0.7, back );
  id = mix( id, blockId, step( 0.5, back ) );

  float salesforce = citySalesforce( u, e, aa );
  float pyramid = cityPyramid( u, e, aa );
  float landmark = max( salesforce, pyramid );
  cover = max( cover, landmark );
  face = mix( face, 0.95, landmark );
  windows = mix( windows, 1.0, landmark );
  id = mix( id, salesforce > pyramid ? 501.0 : 502.0, step( 0.5, landmark ) );

  float front = cityBlocks( u, e, 0.011, 90.0, 0.62, aa, blockId );
  cover = max( cover, front );
  face = mix( face, 0.6 + 0.4 * cityHash( blockId + 1.7 ), front );
  windows = mix( windows, 1.0, front );
  id = mix( id, blockId, step( 0.5, front ) );

  // Coit Tower is floodlit through the night.
  float coit = cityCoit( u, e, aa );
  cover = max( cover, coit );
  face = mix( face, 1.0, coit );
  windows = mix( windows, 0.0, coit );

  float bridge = cityBridge( u, e, aa );
  cover = max( cover, bridge );
  face = mix( face, 0.55, bridge );
  windows = mix( windows, 0.0, bridge );

  if ( cover <= 0.0 ) return vec4( 0.0 );

  // The sun's light reaches the tops first and comes down the faces as it
  // climbs: these are the east faces, turned to the sunrise.
  float lightLine = mix( 0.1, -0.03, uDawn );
  float reached = smoothstep( lightLine - 0.015, lightLine + 0.015, e );
  // Ember first and never wholly gold, strongest high up, and broken by
  // the same grid the windows are set in.
  float height = 0.55 + 0.45 * smoothstep( 0.0, 0.08, e );
  vec2 pane = abs( fract( vec2( u / 0.0032, e / 0.0036 ) ) - 0.5 );
  float glazing = 1.0 - 0.22 * windows * smoothstep( 0.3, 0.2, max( pane.x, pane.y ) );
  vec3 warmth = mix( uEmber, uGold, 0.45 * uDawn );
  vec3 light = warmth * reached * face * height * glazing * ( 0.06 + 0.2 * uDawn ) * uGlow;

  // The night's lights go out as the day comes.
  float night = 1.0 - 0.92 * smoothstep( 0.1, 0.85, uDawn );
  light += uGold * cityWindows( u, e, id ) * windows * 0.34 * night;
  light += uGold * ( coit * 0.1 + bridge * 0.07 ) * night;

  return vec4( light, cover );
}
`;
