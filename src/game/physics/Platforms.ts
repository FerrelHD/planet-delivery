import { Quaternion, Vector3 } from 'three';
import { smoothstep, standUpright } from '../math';
import type { PlanetSurface } from '../planet/PlanetSurface';
import type { PhysicsWorld } from './PhysicsWorld';

export interface PlatformSpot {
  style: 'plank' | 'ice';
  /** Travels between these two, height being the top of the platform above the ground there. */
  from: { dir: Vector3; height: number };
  to: { dir: Vector3; height: number };
  half: [number, number, number];
  /** Seconds for one round trip. */
  seconds: number;
}

/** Platforms that shuttle back and forth along the curve of the planet and take Pip with them. */
export class Platforms {
  private readonly tracks: { a: Vector3; b: Vector3; facing: Vector3; move: (centre: Vector3, rotation: Quaternion) => void }[];
  private readonly oldPosition = new Vector3();
  private readonly newPosition = new Vector3();
  private readonly oldRotation = new Quaternion();
  private readonly newRotation = new Quaternion();
  private readonly dir = new Vector3();
  private time = 0;
  private lastTime = 0;

  constructor(
    surface: PlanetSurface,
    physics: PhysicsWorld,
    readonly spots: readonly PlatformSpot[],
  ) {
    this.tracks = spots.map((spot, i) => {
      const a = spot.from.dir.clone().multiplyScalar(surface.radiusAt(spot.from.dir) + spot.from.height);
      const b = spot.to.dir.clone().multiplyScalar(surface.radiusAt(spot.to.dir) + spot.to.height);
      return { a, b, facing: b.clone().sub(a), move: physics.addPlatform(spot.half, i) };
    });
    this.advance(0);
  }

  /** Centre of the top face at a moment in time. It waits a little at both ends. */
  poseAt(index: number, time: number, position: Vector3, rotation: Quaternion): void {
    const { a, b, facing } = this.tracks[index];
    const phase = (time / this.spots[index].seconds) % 1;
    const t = smoothstep(0.12, 0.88, phase < 0.5 ? phase * 2 : 2 - phase * 2);
    const radius = a.length() + (b.length() - a.length()) * t;
    position.lerpVectors(a, b, t).setLength(radius);
    standUpright(this.dir.copy(position).normalize(), facing, rotation);
  }

  /** Moves every collider to where it belongs at `time`. */
  advance(time: number): void {
    this.lastTime = this.time;
    this.time = time;
    this.tracks.forEach((track, i) => {
      this.poseAt(i, time, this.newPosition, this.newRotation);
      this.dir.copy(this.newPosition).normalize();
      track.move(this.newPosition.addScaledVector(this.dir, -this.spots[i].half[1]), this.newRotation);
    });
  }

  /** Moves a point standing on a platform by as much as the platform moved during the last `advance`. */
  carry(index: number, point: Vector3): void {
    this.poseAt(index, this.lastTime, this.oldPosition, this.oldRotation);
    this.poseAt(index, this.time, this.newPosition, this.newRotation);
    point.sub(this.oldPosition).applyQuaternion(this.oldRotation.invert()).applyQuaternion(this.newRotation).add(this.newPosition);
  }
}
