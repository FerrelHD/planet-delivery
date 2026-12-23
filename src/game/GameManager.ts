import { Quaternion, Vector3, type PerspectiveCamera } from 'three';
import type { NpcId, PlaceId } from '../data/ids';
import { NPCS } from '../data/npcs';
import { useGameStore } from '../store/gameStore';
import { useMissionStore } from '../store/missionStore';
import { CameraRig } from './camera/CameraRig';
import { MAX_STEPS_PER_FRAME, PLAYER, STEP } from './config/tuning';
import { standUpright, tangent } from './math';
import { Critters } from './missions/Critters';
import { MissionManager } from './missions/MissionManager';
import { Places } from './npc/Places';
import { initPhysics, PhysicsWorld } from './physics/PhysicsWorld';
import { PlanetGravity } from './planet/PlanetGravity';
import { PlanetSurface } from './planet/PlanetSurface';
import { PlayerController, type MoveIntent } from './player/PlayerController';
import { PROP_COLLIDERS, type ColliderSpec } from './props/colliders';
import type { PropInstance, WorldDefinition } from './worlds/types';

const NPC_COLLIDER: ColliderSpec[] = [{ shape: 'cylinder', radius: 0.45, halfHeight: 0.8, at: [0, 0.6, 0] }];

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
  readonly places: Places;
  readonly critters: Critters;
  readonly missions: MissionManager;

  /** Simulated seconds since the planet was loaded. */
  time = 0;
  /** Hardest landing since the last drawn frame. Whoever animates it sets it back to 0. */
  landing = 0;
  /** Player position blended between fixed steps, for smooth motion at any refresh rate. */
  readonly renderPosition = new Vector3();
  readonly renderUp = new Vector3();
  /** Everything the current objective points at, and which of those is closest. */
  readonly targets: Vector3[] = [];
  nearestTarget: Vector3 | null = null;

  private accumulator = 0;
  private disposed = false;
  private nearby: PlaceId | null = null;

  static async load(world: WorldDefinition): Promise<GameManager> {
    await initPhysics();
    return new GameManager(world);
  }

  private constructor(readonly world: WorldDefinition) {
    this.surface = new PlanetSurface(world.radius, world.segments, world.height);
    this.gravity = new PlanetGravity(world.gravity);
    this.places = new Places(this.surface, world.places);
    this.critters = new Critters(this.surface, world.critters);

    const position = new Vector3();
    const rotation = new Quaternion();
    for (const prop of world.props) {
      const colliders = PROP_COLLIDERS[prop.kind];
      if (colliders.length === 0) continue;
      placeProp(prop, this.surface, position, rotation);
      this.physics.addStatic(colliders, position, rotation, prop.scale);
    }
    for (const place of world.places) {
      if (!(place.id in NPCS)) continue;
      standUpright(place.dir, place.facing, rotation);
      this.physics.addStatic(NPC_COLLIDER, this.places.position(place.id), rotation, 1);
    }
    this.physics.step();

    this.player = new PlayerController(this.surface, this.gravity, this.physics);
    this.player.spawn(world.spawn.dir, world.spawn.facing);
    this.missions = new MissionManager(this.player, this.places, this.critters);
    this.camera = new CameraRig(this.surface, this.physics);
    this.camera.reset(this.player.position, this.player.up, this.player.facing);
    this.blend(1);
  }

  /** Advances the simulation by one rendered frame. While talking, the world moves but the delivery clock stops. */
  update(dt: number, intent: MoveIntent, missionClock = true): void {
    if (this.disposed) return;
    this.accumulator = Math.min(this.accumulator + dt, STEP * MAX_STEPS_PER_FRAME);
    while (this.accumulator >= STEP) {
      this.physics.step();
      this.player.step(STEP, intent, this.camera.heading);
      intent.jumpPressed = false;
      this.time += STEP;
      this.landing = Math.max(this.landing, this.player.landingImpact);
      if (missionClock) this.missions.update(STEP, this.time, this.player.landingImpact);
      this.accumulator -= STEP;
    }
    this.blend(this.accumulator / STEP);
    this.findNearby();
    this.findTargets();
  }

  /** The E key. */
  interact(): void {
    if (!this.nearby) return;
    const place = this.nearby;
    const position = this.places.position(place);
    tangent(this.player.facing.copy(position).sub(this.player.position), this.player.up);
    this.missions.interact(place);
    const talking = useGameStore.getState().phase === 'dialogue' && place in NPCS;
    this.camera.converse(talking ? position : null);
  }

  /** Whom Pip is close enough to talk to, for NPCs that look up when someone approaches. */
  distanceTo(npc: NpcId): number {
    return this.places.position(npc).distanceTo(this.renderPosition);
  }

  updateCamera(dt: number, camera: PerspectiveCamera): void {
    if (useGameStore.getState().phase === 'playing') this.camera.converse(null);
    const extra = (this.player.speed - PLAYER.walkSpeed) / (PLAYER.sprintSpeed - PLAYER.walkSpeed);
    this.camera.update(dt, this.renderPosition, this.renderUp, Math.min(Math.max(extra, 0), 1), camera);
  }

  dispose(): void {
    this.disposed = true;
    this.physics.dispose();
  }

  private findNearby(): void {
    // The delivery comes before small talk when both are in reach.
    this.nearby =
      this.places.nearest(this.player.position, (id) => this.missions.needs(id)) ??
      this.places.nearest(this.player.position, (id) => this.missions.promptFor(id) !== null);
    const prompt = this.nearby && this.missions.promptFor(this.nearby);
    if (useGameStore.getState().prompt !== prompt) useGameStore.setState({ prompt });
  }

  private findTargets(): void {
    this.missions.targets(this.time, this.targets);
    this.nearestTarget = null;
    let best = Infinity;
    for (const target of this.targets) {
      const distance = target.angleTo(this.renderPosition) * this.surface.baseRadius;
      if (distance < best) {
        best = distance;
        this.nearestTarget = target;
      }
    }
    const distance = this.nearestTarget ? Math.round(best) : null;
    if (useMissionStore.getState().distance !== distance) useMissionStore.setState({ distance });
  }

  private blend(alpha: number): void {
    this.renderPosition.lerpVectors(this.player.previousPosition, this.player.position, alpha);
    this.gravity.upAt(this.renderPosition, this.renderUp);
  }
}
