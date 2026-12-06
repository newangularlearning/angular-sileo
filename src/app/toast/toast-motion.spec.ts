import { SpringValue } from './toast-motion';
import { COLLAPSE_SPRING, EXPAND_SPRING } from './toast.tokens';

function run(spring: SpringValue, seconds: number): number[] {
  const samples: number[] = [];
  for (let t = 0; t < seconds; t += 1 / 60) {
    spring.step(1 / 60);
    samples.push(spring.value);
  }
  return samples;
}

describe('SpringValue', () => {
  it('overshoots a little with bounce 0.25 and then settles on target', () => {
    const spring = new SpringValue(0, EXPAND_SPRING);
    spring.moveTo(100, EXPAND_SPRING);
    const samples = run(spring, 1.5);
    expect(Math.max(...samples)).toBeGreaterThan(100);
    expect(Math.max(...samples)).toBeLessThan(110);
    expect(spring.value).toBe(100);
  });

  it('never overshoots with bounce 0', () => {
    const spring = new SpringValue(100, COLLAPSE_SPRING);
    spring.moveTo(0, COLLAPSE_SPRING);
    expect(Math.min(...run(spring, 1.5))).toBeGreaterThanOrEqual(0);
  });
});
