import { Quaternion, Vector3, type PerspectiveCamera } from 'three';
import { CameraRig } from './camera/CameraRig';
import { MAX_STEPS_PER_FRAME, PLAYER, STEP } from './config/tuning';
import { standUpright } from './math';
import { initPhysics, PhysicsWorld } from './physics/PhysicsWorld';
import { PlanetGravity } from './planet/PlanetGravity';
import { PlanetSurface } from './planet/PlanetSurface';
import { PlayerController, type MoveIntent } from './player/PlayerController';
import { PROP_COLLIDERS } from './props/colliders';
import type { PropInstance, WorldDefinition } from './worlds/types';

/** Where a prop stands once the ground under it is known. */
export function placeProp(prop: PropInstance, surface: PlanetSurface, position: Vector3, rotation: Quaternion): void {
  position.copy(prop.dir).multiplyScalar(surface.radiusAt(prop.dir));
  standUpright(prop.dir, prop.facing, rotation);
}

/** One loaded planet and everything simulated on it. Only one exists at a time. */
export class GameManager {
  readonly surface: PlanetSurface;
  readonly gravity: PlanetGravity;
  readonly physics = new PhysicsWorld();
  readonly player: PlayerController;
  readonly camera: CameraRig;

  /** Player position blended between fixed steps, for smooth motion at any refresh rate. */
  readonly renderPosition = new Vector3();
  readonly renderUp = new Vector3();

  private accumulator = 0;
  private disposed = false;

  static async load(world: WorldDefinition): Promise<GameManager> {
    await initPhysics();
    return new GameManager(world);
  }

  private constructor(readonly world: WorldDefinition) {
    this.surface = new PlanetSurface(world.radius, world.segments, world.height);
    this.gravity = new PlanetGravity(world.gravity);

    const position = new Vector3();
    const rotation = new Quaternion();
    for (const prop of world.props) {
      const colliders = PROP_COLLIDERS[prop.kind];
      if (colliders.length === 0) continue;
      placeProp(prop, this.surface, position, rotation);
      this.physics.addStatic(colliders, position, rotation, prop.scale);
    }
    this.physics.step();

    this.player = new PlayerController(this.surface, this.gravity, this.physics);
    this.player.spawn(world.spawn.dir, world.spawn.facing);
    this.camera = new CameraRig(this.surface, this.physics);
    this.camera.reset(this.player.position, this.player.up, this.player.facing);
    this.blend(1);
  }

  /** Advances the simulation by one rendered frame. */
  update(dt: number, intent: MoveIntent): void {
    if (this.disposed) return;
    this.accumulator = Math.min(this.accumulator + dt, STEP * MAX_STEPS_PER_FRAME);
    while (this.accumulator >= STEP) {
      this.physics.step();
      this.player.step(STEP, intent, this.camera.heading);
      intent.jumpPressed = false;
      this.accumulator -= STEP;
    }
    this.blend(this.accumulator / STEP);
  }

  updateCamera(dt: number, camera: PerspectiveCamera): void {
    const extra = (this.player.speed - PLAYER.walkSpeed) / (PLAYER.sprintSpeed - PLAYER.walkSpeed);
    this.camera.update(dt, this.renderPosition, this.renderUp, Math.min(Math.max(extra, 0), 1), camera);
  }

  dispose(): void {
    this.disposed = true;
    this.physics.dispose();
  }

  private blend(alpha: number): void {
    this.renderPosition.lerpVectors(this.player.previousPosition, this.player.position, alpha);
    this.gravity.upAt(this.renderPosition, this.renderUp);
  }
}
