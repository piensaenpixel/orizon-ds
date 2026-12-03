/**
 * A timeout that can wait: `pause()` keeps the time left, `resume()` runs it again (never less than `min`). The one
 * timer behind every timed thing that a person can hold still (a toast while the pointer is over it or focus is
 * inside). Not tied to an injector: call `clear()` on destroy.
 */
export class OporPausableTimer {
  private handle: ReturnType<typeof setTimeout> | undefined;
  private left = 0;
  private startedAt = 0;
  private paused = false;

  constructor(private readonly done: () => void) {}

  /** Runs for `ms` from now, replacing any running time. */
  start(ms: number): void {
    this.clear();
    this.left = ms;
    this.startedAt = Date.now();
    this.handle = setTimeout(() => {
      this.handle = undefined;
      this.left = 0;
      this.done();
    }, ms);
  }

  /** Stops the clock and keeps the time left. Does nothing when it is not running. */
  pause(): void {
    if (this.handle === undefined) return;
    clearTimeout(this.handle);
    this.handle = undefined;
    this.left = Math.max(1, this.left - (Date.now() - this.startedAt));
    this.paused = true;
  }

  /** Runs the time left again, at least `min` ms (so a toast does not vanish the moment the pointer leaves it). */
  resume(min = 0): void {
    if (!this.paused) return;
    this.paused = false;
    this.start(Math.max(this.left, min));
  }

  /** Stops it for good. */
  clear(): void {
    clearTimeout(this.handle);
    this.handle = undefined;
    this.paused = false;
    this.left = 0;
  }

  /** Running or paused with time left. */
  get isPending(): boolean {
    return this.handle !== undefined || this.paused;
  }
}
