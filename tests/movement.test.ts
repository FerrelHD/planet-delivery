import { Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { PLAYER } from '../src/game/config/tuning';
import type { GameManager } from '../src/game/GameManager';
import { dirFromLatLon, tangent } from '../src/game/math';
import { clearance, intent, loadVerdant, run } from './helpers';

let game: GameManager;
beforeAll(async () => {
  game = await loadVerdant(false);
});

function start(dir: Vector3, towards: Vector3) {
  game.player.spawn(dir, tangent(towards.clone(), dir));
  game.camera.reset(game.player.position, game.player.up, game.player.facing);
}

describe('movement on a sphere', () => {
  it('circles the planet in every direction, over both poles, without sinking or flipping the camera', () => {
    const origin = dirFromLatLon(0, 0);
    for (let degrees = 0; degrees < 360; degrees += 30) {
      const towards = new Vector3(0, 1, 0).applyAxisAngle(origin, (degrees * Math.PI) / 180);
      start(origin, towards);
      const lastHeading = game.camera.heading.clone();
      let farthest = 0;
      let returned = false;
      run(game, 24, () => intent({ y: 1, sprint: true }), (_, camera) => {
        const { player } = game;
        expect(clearance(game)).toBeGreaterThan(-1e-4);
        expect(player.up.angleTo(player.position)).toBeLessThan(1e-6);
        expect(Math.abs(player.facing.dot(player.up))).toBeLessThan(1e-6);

        // The view may only tilt with the ground: no sudden spin anywhere, poles included.
        expect(game.camera.heading.angleTo(lastHeading)).toBeLessThan(0.02);
        lastHeading.copy(game.camera.heading);
        const screenUp = new Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
        expect(screenUp.dot(player.up)).toBeGreaterThan(0.5);

        const angle = player.position.angleTo(origin);
        farthest = Math.max(farthest, angle);
        if (farthest > 3 && angle < 0.15) returned = true;
      });
      expect(farthest, `reached the far side at ${degrees} degrees`).toBeGreaterThan(3);
      expect(returned, `came back round at ${degrees} degrees`).toBe(true);
    }
  });

  it('jumps to the tuned height and lands again', () => {
    start(dirFromLatLon(24, 0), new Vector3(1, 0, 0));
    run(game, 0.2, () => intent());
    const base = game.player.position.length();
    let peak = 0;
    game.landing = 0;
    run(game, 1.5, (i) => intent({ jumpPressed: i === 0, jumpHeld: true }), () => {
      peak = Math.max(peak, game.player.position.length() - base);
    });
    expect(peak).toBeGreaterThan(PLAYER.jumpHeight * 0.9);
    expect(peak).toBeLessThan(PLAYER.jumpHeight * 1.1);
    expect(game.player.grounded).toBe(true);
    expect(game.landing).toBeGreaterThan(5);
    expect(clearance(game)).toBeCloseTo(0, 4);

    let hop = 0;
    run(game, 1.5, (i) => intent({ jumpPressed: i === 0 }), () => {
      hop = Math.max(hop, game.player.position.length() - base);
    });
    expect(hop).toBeLessThan(peak * 0.65);
  });

  it('speeds up and slows down gradually, and reaches the tuned speeds', () => {
    start(dirFromLatLon(24, 0), new Vector3(1, 0, 0));
    run(game, 1 / 60, () => intent({ y: 1 }));
    expect(game.player.speed).toBeLessThan(1);
    run(game, 1, () => intent({ y: 1 }));
    expect(game.player.speed).toBeCloseTo(PLAYER.walkSpeed, 1);
    run(game, 1, () => intent({ y: 1, sprint: true }));
    expect(game.player.speed).toBeCloseTo(PLAYER.sprintSpeed, 1);
    run(game, 0.05, () => intent());
    expect(game.player.speed).toBeGreaterThan(1);
    run(game, 0.5, () => intent());
    expect(game.player.speed).toBeLessThan(0.01);
  });

  it('moves relative to the camera', () => {
    start(dirFromLatLon(24, 0), new Vector3(1, 0, 0));
    const right = game.camera.heading.clone().cross(game.player.up);
    const from = game.player.position.clone();
    run(game, 0.5, () => intent({ x: 1 }));
    expect(game.player.position.clone().sub(from).normalize().dot(right)).toBeGreaterThan(0.9);
  });

  it('does not slide while standing still on a slope', () => {
    start(dirFromLatLon(-46, 175), new Vector3(1, 0, 0));
    const from = game.player.position.clone();
    run(game, 3, () => intent());
    expect(game.player.position.distanceTo(from)).toBeLessThan(0.01);
  });
});
