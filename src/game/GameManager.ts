import { Quaternion, Vector3, type PerspectiveCamera } from 'three';
import type { NpcId, PlaceId } from '../data/ids';
import { NPCS } from '../data/npcs';
import { upgradeValue, type UpgradeLevels } from '../data/upgrades';
import { useGameStore } from '../store/gameStore';
import { useMissionStore } from '../store/missionStore';
import { Collectibles } from './collectibles/Collectibles';
import { CameraRig } from './camera/CameraRig';
import { MAX_STEPS_PER_FRAME, PLAYER, STEP } from './config/tuning';
import { standUpright, tangent, turnUp } from './math';
import { Critters } from './missions/Critters';
import { MissionManager } from './missions/MissionManager';
import { Puzzle } from './missions/Puzzle';
import { Places } from './npc/Places';
import { initPhysics, PhysicsWorld } from './physics/PhysicsWorld';
import { Platforms } from './physics/Platforms';
import { PlanetGravity } from './planet/PlanetGravity';
import { PlanetSurface } from './planet/PlanetSurface';
import { PlayerController, type MoveIntent } from './player/PlayerController';
import { nextGoal } from './progression/PlanetUnlocks';
import { GATE_COLLIDER, PROP_COLLIDERS, type ColliderSpec } from './props/colliders';
import { events, type Footing } from './events';
import { usePlayerStore } from '../store/playerStore';
import type { PropInstance, WorldDefinition } from './worlds/types';

const NPC_COLLIDER: ColliderSpec[] = [{ shape: 'cylinder', radius: 0.45, halfHeight: 0.8, at: [0, 0.6, 0] }];
const SORTER_COLLIDER: ColliderSpec[] = [{ shape: 'box', half: [1.7, 2, 1.1], at: [0, 1.6, -0.6], blocksCamera: true }];
/** Radians per second at which Pip rolls over when gravity flips. */
const FLIP_RATE = 9;
/** Metres between two footsteps. Matches the swing of the legs. */
const FOOTSTEP = 0.85;
/** Softer landings than this, like walking down a step, make no sound. */
const SOFT_LANDING = 2.5;
const SLIPPERY = 0.6;
/** Nothing moves this many metres in one frame by itself. */
const RESPAWN_DISTANCE = 4;

/** Where a prop stands once the ground under it is known. */
export function placeProp(prop: PropInstance, bodies: readonly PlanetSurface[], position: Vector3, rotation: Quaternion): void {
  bodies[prop.on ?? 0].pointAt(prop.dir, prop.lift ?? 0, position);
  standUpright(prop.dir, prop.facing, rotation);
}

/** One loaded planet and everything simulated on it. Only one exists at a time. */
export class GameManager {
  private static loaded = 0;
  /** Different for every loaded planet, also when it is the same one again. */
  readonly serial = ++GameManager.loaded;
  readonly surface: PlanetSurface;
  /** The planet, followed by its floating rocks. */
  readonly bodies: PlanetSurface[];
  readonly gravity: PlanetGravity;
  readonly physics = new PhysicsWorld();
  readonly platforms: Platforms;
  readonly puzzle: Puzzle;
  readonly player: PlayerController;
  readonly camera: CameraRig;
  readonly places: Places;
  readonly critters: Critters;
  readonly collectibles: Collectibles;
  readonly missions: MissionManager;

  /** Simulated seconds since the planet was loaded. */
  time = 0;
  /** The moment being drawn, slightly behind `time`. */
  renderTime = 0;
  gateOpen = false;
  /** Hardest landing since the last drawn frame. Whoever animates it sets it back to 0. */
  landing = 0;
  /** Player position blended between fixed steps, for smooth motion at any refresh rate. */
  readonly renderPosition = new Vector3();
  readonly renderUp = new Vector3();
  /** Everything the current objective points at, and which of those is closest. */
  readonly targets: Vector3[] = [];
  nearestTarget: Vector3 | null = null;

  private openGate: (() => void) | null = null;
  private readonly wantedUp = new Vector3();
  private readonly chest = new Vector3();
  private upgrades: UpgradeLevels | null = null;
  private reach = 0;
  private walked = 0;
  private accumulator = 0;
  private disposed = false;
  private nearby: PlaceId | null = null;

  static async load(world: WorldDefinition): Promise<GameManager> {
    await initPhysics();
    return new GameManager(world);
  }

  private constructor(readonly world: WorldDefinition) {
    this.surface = new PlanetSurface(world.radius, world.segments, world.height);
    this.bodies = [this.surface];
    for (const { dir, gap, radius, height } of world.islets ?? []) {
      const centre = this.surface.pointAt(dir, gap + radius, new Vector3());
      this.bodies.push(new PlanetSurface(radius, 7, height, centre));
    }
    const zones = (world.zones ?? []).map(({ dir, altitude, radius, pull, control }) => ({
      centre: this.surface.pointAt(dir, altitude, new Vector3()), radius, pull, control,
    }));
    this.gravity = new PlanetGravity(world.gravity, this.bodies, zones);
    this.places = new Places(this.bodies, world.places);
    this.critters = new Critters(this.surface, world.critters, world.critterStyle);
    this.collectibles = new Collectibles(world.id, this.bodies, world.treasures);
    this.puzzle = new Puzzle(world.places.map((place) => place.id));
    this.platforms = new Platforms(this.surface, this.physics, world.platforms ?? []);

    const position = new Vector3();
    const rotation = new Quaternion();
    for (const prop of world.props) {
      const colliders = PROP_COLLIDERS[prop.kind];
      if (colliders.length === 0) continue;
      placeProp(prop, this.bodies, position, rotation);
      this.physics.addStatic(colliders, position, rotation, prop.scale);
    }
    for (const place of world.places) {
      if (!(place.id in NPCS)) continue;
      standUpright(place.dir, place.facing, rotation);
      const shape = place.id === 'sorter' ? SORTER_COLLIDER : NPC_COLLIDER;
      this.physics.addStatic(shape, this.places.position(place.id), rotation, 1);
    }
    if (world.gate) {
      const { dir, facing } = world.gate;
      this.openGate = this.physics.addStatic(
        GATE_COLLIDER, this.surface.pointAt(dir, 0, position), standUpright(dir, facing, rotation), 1,
      );
    }
    this.physics.step();

    this.player = new PlayerController(this.gravity, this.physics, this.platforms, world.grip);
    this.player.spawn(world.spawn.dir, world.spawn.facing);
    this.missions = new MissionManager(this.player, this.places, this.critters, this.puzzle);
    this.camera = new CameraRig(this.bodies, this.physics);
    this.camera.reset(this.player.position, this.player.up, this.player.facing);
    this.blend(1, Infinity);
    this.checkGate();
  }

  /** Advances the simulation by one rendered frame. While talking, the world moves but the delivery clock stops. */
  update(dt: number, intent: MoveIntent, missionClock = true): void {
    if (this.disposed) return;
    this.applyUpgrades();
    this.accumulator = Math.min(this.accumulator + dt, STEP * MAX_STEPS_PER_FRAME);
    while (this.accumulator >= STEP) {
      this.platforms.advance(this.time + STEP);
      this.physics.step();
      this.player.step(STEP, intent, this.camera.heading);
      intent.jumpPressed = false;
      this.time += STEP;
      this.chest.copy(this.player.position).addScaledVector(this.player.up, PLAYER.height / 2);
      this.collectibles.update(STEP, this.chest, this.reach);
      this.feelGround();
      this.landing = Math.max(this.landing, this.player.landingImpact);
      if (missionClock) this.missions.update(STEP, this.time, this.player.landingImpact);
      this.accumulator -= STEP;
    }
    this.blend(this.accumulator / STEP, dt);
    this.checkGate();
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

  private applyUpgrades(): void {
    const { upgrades } = usePlayerStore.getState();
    if (upgrades === this.upgrades) return;
    this.upgrades = upgrades;
    this.player.jumpHeight = upgradeValue('boots', upgrades);
    this.player.pace = upgradeValue('speed', upgrades);
    this.player.stabilizer = upgradeValue('stabilizer', upgrades);
    this.reach = upgradeValue('magnet', upgrades);
  }

  /** Tells effects and sound about footsteps, jumps and landings. */
  private feelGround(): void {
    const { player } = this;
    const print = () => ({ position: player.position.clone(), up: player.up.clone(), footing: this.footing() });
    if (player.jumped) events.emit('pip:jump', print());
    if (player.landingImpact > SOFT_LANDING) {
      events.emit('pip:land', { ...print(), speed: player.landingImpact });
      this.walked = 0;
    }
    if (!player.grounded) return;
    const { speed } = player;
    this.walked = speed < 0.6 ? 0 : this.walked + speed * STEP;
    if (this.walked < FOOTSTEP) return;
    this.walked = 0;
    events.emit('pip:step', { ...print(), sprinting: speed > PLAYER.walkSpeed * player.pace + 0.5 });
  }

  private footing(): Footing {
    const { player, world } = this;
    if (player.onProp) return 'wood';
    const slippery = player.body === this.surface && (world.grip?.(player.up) ?? 1) < SLIPPERY;
    return (slippery && world.slipperyFooting) || world.footing;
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
    if (!useMissionStore.getState().active) {
      const goal = nextGoal(this.world.id, usePlayerStore.getState());
      if (goal) this.targets.push(this.places.position(goal.place));
    }
    this.nearestTarget = null;
    let best = Infinity;
    for (const target of this.targets) {
      const distance = Math.max(target.angleTo(this.renderPosition) * this.surface.baseRadius, target.distanceTo(this.renderPosition));
      if (distance < best) {
        best = distance;
        this.nearestTarget = target;
      }
    }
    const distance = this.nearestTarget ? Math.round(best) : null;
    if (useMissionStore.getState().distance !== distance) useMissionStore.setState({ distance });
  }

  /** Blends the middle of Pip and not the feet, because that is the point Pip turns around when gravity flips. */
  private blend(alpha: number, dt: number): void {
    const { player, renderPosition, renderUp, wantedUp } = this;
    const half = PLAYER.height / 2;
    // After a respawn there is nothing to blend from, so Pip simply stands there.
    if (renderPosition.distanceTo(player.position) > RESPAWN_DISTANCE) dt = Infinity;
    renderPosition.copy(player.previousPosition).addScaledVector(player.previousUp, half);
    renderPosition.lerp(wantedUp.copy(player.position).addScaledVector(player.up, half), alpha);
    this.gravity.upAt(renderPosition, wantedUp, player.body);
    turnUp(renderUp, wantedUp, FLIP_RATE * dt, player.facing);
    renderPosition.addScaledVector(renderUp, -half);
    this.renderTime = Math.max(0, this.time - (1 - alpha) * STEP);
  }

  private checkGate(): void {
    const { gate } = this.world;
    if (!gate || this.gateOpen || !usePlayerStore.getState().stars[gate.opensAfter]) return;
    this.gateOpen = true;
    this.openGate?.();
    events.emit('gate:opened', { position: this.surface.pointAt(gate.dir, 0, new Vector3()) });
  }
}
