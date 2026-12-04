import { RENDER } from './rose-look';

// Watches frame times and says, once, when the scene should be drawn at a
// lower pixel ratio: a device that cannot keep up at the sharp ratio gets the
// light one instead of a slow rose. It never asks to go back up.
export class RenderRelief {
  private seen = 0;
  private windowFrames = 0;
  private slowFrames = 0;
  private spent = false;

  // `frameMs` is the time since the previous drawn frame. Returns true on the
  // one frame where the ratio should drop.
  frame(frameMs: number): boolean {
    const { warmupFrames, windowFrames, slowFrameMs, pauseMs } = RENDER.relief;
    // A frame after a pause (hidden tab, off screen) says nothing about cost.
    if (this.spent || frameMs <= 0 || frameMs > pauseMs) return false;
    // Shaders compile and textures upload in the first frames.
    if (this.seen++ < warmupFrames) return false;
    this.windowFrames++;
    if (frameMs > slowFrameMs) this.slowFrames++;
    if (this.windowFrames < windowFrames) return false;
    const slow = this.slowFrames * 2 >= this.windowFrames;
    this.windowFrames = 0;
    this.slowFrames = 0;
    this.spent = slow;
    return slow;
  }
}
