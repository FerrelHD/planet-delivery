import { describe, expect, it } from 'vitest';
import { CAMERA } from '../src/game/config/tuning';
import { followThumb, readStick, STICK_RADIUS } from '../src/game/input/touch';
import { fitFov } from '../src/game/math';

describe('touch stick', () => {
  it('ignores a resting thumb', () => {
    expect(readStick(3, -4, false)).toEqual({ x: 0, y: 0, sprint: false });
  });

  it('walks towards where the thumb points, slower for small pushes', () => {
    const slow = readStick(0, -STICK_RADIUS * 0.35, false);
    expect(slow.x).toBeCloseTo(0);
    expect(slow.y).toBeCloseTo(0.5);
    const right = readStick(STICK_RADIUS * 0.75, 0, false);
    expect(right).toMatchObject({ x: 1, sprint: false });
  });

  it('sprints at the rim and keeps sprinting until the thumb is clearly further in', () => {
    expect(readStick(0, STICK_RADIUS * 3, false)).toMatchObject({ y: -1, sprint: true });
    expect(readStick(0, STICK_RADIUS * 0.85, true).sprint).toBe(true);
    expect(readStick(0, STICK_RADIUS * 0.85, false).sprint).toBe(false);
    expect(readStick(0, STICK_RADIUS * 0.7, true).sprint).toBe(false);
  });

  it('stays under a thumb that slides past the rim, so a small move back or sideways still counts', () => {
    let centre = { x: 100, y: 300 };
    expect(followThumb(centre, { x: 100, y: 300 - STICK_RADIUS })).toBe(centre);
    // Far up while sprinting, then the thumb goes sideways by a normal stick movement.
    centre = followThumb(centre, { x: 100, y: 100 });
    expect(centre).toEqual({ x: 100, y: 100 + STICK_RADIUS });
    for (let x = 100; x <= 100 + STICK_RADIUS * 1.5; x += 2) centre = followThumb(centre, { x, y: 100 });
    const side = readStick(100 + STICK_RADIUS * 1.5 - centre.x, 100 - centre.y, true);
    expect(side.x).toBeGreaterThan(Math.abs(side.y));
    // Pulling back by a little more than the radius turns Pip around.
    centre = followThumb({ x: 100, y: 300 }, { x: 100, y: 100 });
    expect(readStick(0, 100 + STICK_RADIUS * 1.5 - centre.y, true).y).toBeLessThan(0);
  });
});

describe('narrow screens', () => {
  it('widens the view on an upright phone and leaves wide screens alone', () => {
    expect(fitFov(CAMERA.fov, CAMERA.minWidthFov, 16 / 9)).toBe(CAMERA.fov);
    const upright = fitFov(CAMERA.fov, CAMERA.minWidthFov, 9 / 19.5);
    expect(upright).toBeGreaterThan(70);
    expect(upright).toBeLessThan(85);
  });
});
