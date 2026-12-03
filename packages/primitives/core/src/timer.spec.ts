import { OporPausableTimer } from './timer';

describe('OporPausableTimer', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('runs once after its time', () => {
    const done = jest.fn();
    const timer = new OporPausableTimer(done);
    timer.start(1000);
    expect(timer.isPending).toBe(true);
    jest.advanceTimersByTime(999);
    expect(done).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(done).toHaveBeenCalledTimes(1);
    expect(timer.isPending).toBe(false);
  });

  it('pause keeps the time left; resume runs it, never less than min', () => {
    const done = jest.fn();
    const timer = new OporPausableTimer(done);
    timer.start(1000);
    jest.advanceTimersByTime(900);
    timer.pause();
    jest.advanceTimersByTime(5000);
    expect(done).not.toHaveBeenCalled();
    expect(timer.isPending).toBe(true);
    timer.resume(300);
    jest.advanceTimersByTime(299);
    expect(done).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('clear stops it for good; resume without a pause does nothing', () => {
    const done = jest.fn();
    const timer = new OporPausableTimer(done);
    timer.resume();
    timer.start(100);
    timer.clear();
    timer.resume();
    jest.advanceTimersByTime(1000);
    expect(done).not.toHaveBeenCalled();
  });
});
