// The rose's model, in one place: the scene loads it and the home page
// preloads it. It is cached for a year (docs/public/_headers), so a changed
// model needs a new file name.
//
// Made from the Blender export with glTF-Transform: textures resized and
// set as WebP, geometry quantized and meshopt-compressed (`meshopt --level
// high`). The loader therefore needs the meshopt decoder, and the scene turns
// the quantized attributes back into plain floats before it reshapes them.
export const ROSE_MODEL_URL = '/models/rose_separated.v3.glb';

// The model's size in bytes, measured from the file when the site is built
// (rspress.config.ts). The browser's own total is the compressed size whenever
// the host compresses the response, while the bytes it reports are decoded
// ones, so only this number makes an honest percentage.
declare const __ROSE_MODEL_BYTES__: number;

/** Whole percent of the model downloaded so far, never past 100. */
export function roseModelPercent(loadedBytes: number): number {
  if (__ROSE_MODEL_BYTES__ <= 0) return 0;
  return Math.min(100, Math.floor((loadedBytes / __ROSE_MODEL_BYTES__) * 100));
}
