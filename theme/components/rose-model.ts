// The rose's model, in one place: the scene loads it and the home page
// preloads it. It is cached for a year (docs/public/_headers), so a changed
// model needs a new file name.
//
// Made from the Blender export with glTF-Transform: textures resized and
// set as WebP, geometry quantized and meshopt-compressed (`meshopt --level
// high`). The loader therefore needs the meshopt decoder, and the scene turns
// the quantized attributes back into plain floats before it reshapes them.
export const ROSE_MODEL_URL = '/models/rose_separated.v3.glb';
