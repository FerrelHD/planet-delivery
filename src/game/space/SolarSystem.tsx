import { createPortal, useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import {
  BufferAttribute, BufferGeometry, Color, DirectionalLight, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, Points,
  PointsMaterial, Quaternion, Scene, Vector3, type Material,
} from 'three';
import type { PlanetId } from '../../data/ids';
import { PLANETS } from '../../data/planets';
import { SCENES, type Shot } from '../../data/story';
import { inSpace, useGameStore } from '../../store/gameStore';
import { sceneNow, useStoryStore } from '../../store/storyStore';
import { TREASURE_MODELS } from '../collectibles/CollectibleScene';
import { createRng, damping, dirFromLatLon, randomDirection, standUpright, tangent } from '../math';
import { createNpc } from '../npc/npcModels';
import { materialFor } from '../planet/PlanetGenerator';
import { createPip } from '../player/pipModel';
import { PlayerAnimation } from '../player/PlayerAnimation';
import type { PropKind } from '../props/colliders';
import { PROP_MODELS, rocketBody } from '../props/models';
import { propMaterial, signalMaterial } from '../rendering/materials';
import { ModelBuilder } from '../rendering/ModelBuilder';

/** Its own scene and camera, drawn instead of the planet while the main menu or a story scene is open. */
export const space = { scene: new Scene(), camera: new PerspectiveCamera(46, 1, 0.1, 200) };

const HOME_RADIUS = 2.6;
const RUN_SPEED = 3.4;
const UP = new Vector3(0, 1, 0);
/** Pip runs towards the camera and to the side. */
const RUN = new Vector3(-0.62, 0, 0.78).normalize();
const ROLL = new Vector3().crossVectors(RUN, UP);
const LETTERS = 15;

type Decoration = [kind: PropKind, lat: number, lon: number, scale: number];

const NEIGHBOURS: Record<Exclude<PlanetId, 'verdant'>, { at: [number, number, number]; radius: number; props: Decoration[] }> = {
  dusty: { at: [-7.2, 5.4, -11], radius: 1.9, props: [['cactus', 62, 10, 0.55], ['mesa', 35, -60, 0.3], ['cactus', 30, 40, 0.5], ['pillar', 50, 80, 0.35], ['cactus', 5, -20, 0.5]] },
  glacia: { at: [6.4, 7, -14], radius: 2, props: [['snowpine', 70, 0, 0.42], ['igloo', 34, 30, 0.42], ['spikes', 30, -45, 0.5], ['snowpine', 52, -80, 0.4], ['snowpine', 8, -10, 0.4]] },
  vortex: { at: [-1.4, 9.4, -19], radius: 1.8, props: [['frond', 66, 20, 0.45], ['glowcap', 30, -30, 0.7], ['frond', 28, 50, 0.4], ['tower', 60, -90, 0.34]] },
  eclipse: { at: [9.6, 1.6, -12], radius: 2.3, props: [['shard', 40, 75, 0.7], ['monolith', 46, -70, 0.4], ['shard', 22, -35, 0.8], ['shard', 12, 30, 0.6], ['monolith', 20, 115, 0.4]] },
};

const SHOTS: Record<Shot, { at: Vector3; look: Vector3 }> = {
  title: { at: new Vector3(-2.6, 4, 9), look: new Vector3(-1.5, 3.4, 0) },
  network: { at: new Vector3(1, 7, 13), look: new Vector3(0.6, 4.6, -8) },
  stopped: { at: new Vector3(3.5, 5.6, 9), look: new Vector3(0.8, 5, -8) },
  pip: { at: new Vector3(-1.7, 3.5, 4.6), look: new Vector3(0, 2.9, 0) },
  sorter: { at: new Vector3(8.7, 5.2, -4.4), look: new Vector3(9.6, 3.9, -12) },
  letters: { at: new Vector3(7.4, 6, -2.6), look: new Vector3(9.6, 3.6, -12) },
};

/** A rock ball in the two colours of a planet. */
function buildBall(radius: number, [main, patch]: [string, string], seed: number): BufferGeometry {
  const geometry = new ModelBuilder().ball(radius, 6, main).build();
  const position = geometry.getAttribute('position');
  const color = geometry.getAttribute('color');
  const rng = createRng(seed);
  const base = new Color(main);
  const other = new Color(patch);
  const mixed = new Color();
  const middle = new Vector3();
  const corner = new Vector3();
  for (let i = 0; i < position.count; i += 3) {
    middle.set(0, 0, 0);
    for (let k = 0; k < 3; k++) middle.add(corner.fromBufferAttribute(position, i + k));
    middle.normalize().multiplyScalar(3);
    const patchy = Math.sin(middle.x * 1.3 + seed) + Math.sin(middle.y * 1.7 + seed * 2.1) + Math.sin(middle.z * 1.5 - seed);
    mixed.copy(patchy > 0.9 ? other : base).multiplyScalar(0.9 + rng() * 0.18);
    for (let k = 0; k < 3; k++) mixed.toArray(color.array as Float32Array, (i + k) * 3);
  }
  return geometry;
}

/** Everything in the scene, built once each time it opens. */
class SolarSystem {
  private readonly geometries: BufferGeometry[] = [];
  private readonly materials: Material[] = [];
  private readonly root = new Group();
  private readonly home = new Group();
  private readonly pip = createPip();
  private readonly animation = new PlayerAnimation(this.pip);
  private readonly sorter = createNpc('sorter');
  private readonly light = new DirectionalLight('#fff0cf', 2.4);
  private readonly rockets: { group: Group; flame: Mesh; from: Vector3; to: Vector3; top: Vector3; at: number; pace: number }[] = [];
  private readonly letters: InstancedMesh;
  private readonly look = new Vector3();
  private traffic = 1;
  private shot: Shot | null = null;
  private height = 0;
  private climb = 0;
  private nextJump = 3;
  private landing = 0;

  private readonly point = new Vector3();
  private readonly ahead = new Vector3();
  private readonly matrix = new Matrix4();
  private readonly turn = new Quaternion();
  private readonly size = new Vector3();

  constructor(scene: Scene) {
    scene.background = new Color('#1b1530');
    this.light.position.set(-4, 7, 8);
    this.root.add(new HemisphereLight('#cfc6ff', '#5a4478', 1.5), this.light, this.home, this.buildStars());
    this.buildHome();

    const spots: Vector3[] = [new Vector3(0, HOME_RADIUS, 0)];
    for (const [id, { at, radius, props }] of Object.entries(NEIGHBOURS) as [PlanetId, (typeof NEIGHBOURS)['dusty']][]) {
      const planet = new Group();
      planet.position.set(...at);
      planet.add(this.mesh(buildBall(radius, PLANETS.find((entry) => entry.id === id)!.colors, at[1]), propMaterial));
      for (const [kind, lat, lon, scale] of props) planet.add(this.prop(kind, dirFromLatLon(lat, lon), radius, scale));
      this.root.add(planet);
      spots.push(planet.position.clone().addScaledVector(UP, radius));
      if (id === 'eclipse') {
        this.sorter.root.position.set(0, radius - 0.1, 0);
        this.sorter.root.scale.setScalar(0.5);
        planet.add(this.sorter.root);
      }
    }
    this.buildRockets(spots);

    const letter = TREASURE_MODELS.letter();
    this.geometries.push(letter);
    this.letters = new InstancedMesh(letter, propMaterial, LETTERS);
    this.letters.frustumCulled = false;
    this.root.add(this.letters);

    this.pip.root.position.set(0, HOME_RADIUS, 0);
    standUpright(UP, RUN, this.pip.root.quaternion);
    this.root.add(this.pip.root);
    scene.add(this.root);
  }

  update(dt: number, time: number, shot: Shot, camera: PerspectiveCamera, calm: boolean): void {
    this.moveCamera(dt, time, shot, camera, calm);
    if (!calm) this.run(dt, shot);

    // On that Tuesday everything slows down and the light goes with it.
    const stopped = shot === 'stopped';
    this.traffic += ((stopped ? 0 : 1) - this.traffic) * damping(1.1, dt);
    this.light.intensity += ((stopped ? 1.1 : 2.4) - this.light.intensity) * damping(1.4, dt);
    this.flyRockets(calm ? 0 : dt, time);

    this.sorter.body.scale.y = 1 + Math.sin(time * 2) * 0.015;
    this.sorter.head.rotation.set(Math.sin(time * 1.3) * 0.05, Math.sin(time * 0.6) * 0.2, 0);
    this.letters.visible = shot === 'letters' || shot === 'sorter' && sceneNow() === 'letters';
    if (this.letters.visible) this.circleLetters(calm ? 0 : time);
  }

  dispose(): void {
    this.root.removeFromParent();
    this.geometries.forEach((geometry) => geometry.dispose());
    this.materials.forEach((material) => material.dispose());
    this.letters.dispose();
    this.pip.dispose();
    this.sorter.dispose();
  }

  private moveCamera(dt: number, time: number, shot: Shot, camera: PerspectiveCamera, calm: boolean): void {
    const { at, look } = SHOTS[shot];
    // Narrow windows step back, so nothing important is cut off.
    const distance = Math.max(1, 1.25 / camera.aspect);
    this.point.copy(at).sub(look).multiplyScalar(distance).add(look);
    if (!calm) this.point.addScaledVector(UP, Math.sin(time * 0.4) * 0.12);
    const blend = this.shot === null || calm ? 1 : damping(1.5, dt);
    this.shot = shot;
    camera.position.lerp(this.point, blend);
    this.look.lerp(look, blend);
    camera.lookAt(this.look);
  }

  /** The planet turns under Pip, who jumps now and then. */
  private run(dt: number, shot: Shot): void {
    const speed = shot === 'stopped' ? 0 : RUN_SPEED;
    this.home.rotateOnWorldAxis(ROLL, (speed / HOME_RADIUS) * dt);
    this.landing = 0;
    this.nextJump -= dt;
    if (this.nextJump < 0 && speed > 0) {
      this.climb = 4.6;
      this.nextJump = 3 + Math.random() * 4;
    }
    if (this.climb !== 0 || this.height > 0) {
      this.height += this.climb * dt;
      this.climb -= 13 * dt;
      if (this.height <= 0) {
        this.landing = -this.climb;
        this.height = this.climb = 0;
      }
    }
    this.pip.root.position.y = HOME_RADIUS + this.height;
    this.animation.update(dt, { speed, grounded: this.height === 0, climbRate: this.climb }, this.landing, false);
  }

  private flyRockets(dt: number, time: number): void {
    this.rockets.forEach((rocket, i) => {
      const { group, flame, from, to, top } = rocket;
      rocket.at = (rocket.at + dt * rocket.pace * this.traffic) % 1;
      this.along(rocket.at, from, top, to, group.position);
      this.along(Math.min(1, rocket.at + 0.01), from, top, to, this.ahead).sub(group.position);
      if (this.ahead.lengthSq() > 1e-8) group.quaternion.setFromUnitVectors(UP, this.ahead.normalize());
      // Without mail they drift and tip over.
      group.rotateZ((1 - this.traffic) * Math.sin(time * 0.7 + i) * 0.7);
      // Small while leaving and arriving, as if they come from the ground.
      group.scale.setScalar(0.17 * Math.min(1, Math.sin(rocket.at * Math.PI) * 4));
      flame.scale.set(1, Math.max(0.01, this.traffic * (0.8 + Math.sin(time * 40 + i) * 0.3)), 1);
    });
  }

  private along(t: number, from: Vector3, top: Vector3, to: Vector3, out: Vector3): Vector3 {
    return out.set(0, 0, 0).addScaledVector(from, (1 - t) ** 2).addScaledVector(top, 2 * t * (1 - t)).addScaledVector(to, t * t);
  }

  private circleLetters(time: number): void {
    const [x, y, z] = NEIGHBOURS.eclipse.at;
    for (let i = 0; i < LETTERS; i++) {
      const angle = time * 0.35 + (i / LETTERS) * Math.PI * 2;
      const distance = 3 + (i % 3) * 0.35;
      this.point.set(x + Math.cos(angle) * distance, y + 2 + Math.sin(time * 0.9 + i * 1.9) * 0.4 + (i % 3) * 0.6, z + Math.sin(angle) * distance);
      this.turn.setFromAxisAngle(UP, -angle + Math.PI / 2 + Math.sin(time + i) * 0.4);
      this.letters.setMatrixAt(i, this.matrix.compose(this.point, this.turn, this.size.setScalar(0.85)));
    }
    this.letters.instanceMatrix.needsUpdate = true;
  }

  private buildHome(): void {
    this.home.add(this.mesh(buildBall(HOME_RADIUS, ['#6f9a45', '#b9995f'], 4), propMaterial));
    const kinds: [PropKind, number][] = [
      ['tree', 0.36], ['house', 0.36], ['pine', 0.38], ['mailbox', 0.55], ['rock', 0.4], ['tree', 0.32], ['fence', 0.42], ['pine', 0.34],
      ['flower', 0.7], ['signpost', 0.45], ['tree', 0.38], ['house', 0.32], ['pine', 0.36], ['crate', 0.45], ['flower', 0.7], ['tree', 0.34],
    ];
    // Along both sides of the track that Pip runs on.
    kinds.forEach(([kind, scale], i) => {
      const around = (i / kinds.length) * Math.PI * 2;
      const beside = (i % 2 ? 1 : -1) * (0.5 + (i % 3) * 0.16);
      const dir = UP.clone().multiplyScalar(Math.cos(around)).addScaledVector(RUN, Math.sin(around)).multiplyScalar(Math.cos(beside)).addScaledVector(ROLL, Math.sin(beside));
      this.home.add(this.prop(kind, dir, HOME_RADIUS, scale, ROLL.clone().multiplyScalar(-Math.sign(beside))));
    });
  }

  private buildRockets(spots: Vector3[]): void {
    const body = rocketBody().build(0.6);
    const flame = new ModelBuilder().cone(0.55, 2.2, 6, '#ff8a35', { at: [0, -0.5, 0], rotate: [Math.PI, 0, 0] }).build();
    this.geometries.push(body, flame);
    const routes = [[0, 1], [1, 3], [3, 2], [2, 4], [4, 0], [0, 3], [4, 1]];
    routes.forEach(([a, b], i) => {
      const group = new Group();
      const fire = new Mesh(flame, signalMaterial);
      group.add(new Mesh(body, propMaterial), fire);
      this.root.add(group);
      const top = spots[a].clone().add(spots[b]).multiplyScalar(0.5).addScaledVector(UP, 3.5);
      this.rockets.push({ group, flame: fire, from: spots[a], to: spots[b], top, at: (i * 0.37) % 1, pace: 0.09 + (i % 3) * 0.02 });
    });
  }

  private buildStars(): Points {
    const rng = createRng(12);
    const position = new Float32Array(420 * 3);
    for (let i = 0; i < position.length; i += 3) randomDirection(rng).multiplyScalar(90).toArray(position, i);
    const geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(position, 3));
    const material = new PointsMaterial({ color: '#efe3c8', size: 1.6, sizeAttenuation: false });
    this.geometries.push(geometry);
    this.materials.push(material);
    return new Points(geometry, material);
  }

  private mesh(geometry: BufferGeometry, material: Material): Mesh {
    this.geometries.push(geometry);
    return new Mesh(geometry, material);
  }

  private prop(kind: PropKind, dir: Vector3, radius: number, scale: number, facing = new Vector3(0, 0, 1)): Mesh {
    const mesh = this.mesh(PROP_MODELS[kind](), materialFor(kind));
    mesh.position.copy(dir).multiplyScalar(radius * 0.985);
    standUpright(dir, tangent(facing.clone(), dir), mesh.quaternion);
    mesh.scale.setScalar(scale);
    return mesh;
  }
}

const currentShot = (): Shot => {
  const scene = sceneNow();
  return scene ? SCENES[scene].pages[useStoryStore.getState().page].shot : 'title';
};

export function SpaceStage() {
  const open = useGameStore(inSpace);
  return open ? createPortal(<Show />, space.scene) : null;
}

function Show() {
  const system = useMemo(() => ({ current: null as SolarSystem | null }), []);
  useEffect(() => {
    const built = new SolarSystem(space.scene);
    system.current = built;
    return () => {
      system.current = null;
      built.dispose();
    };
  }, [system]);
  const calm = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  useFrame(({ clock, size }, dt) => {
    space.camera.aspect = size.width / size.height;
    space.camera.updateProjectionMatrix();
    system.current?.update(Math.min(dt, 0.05), clock.elapsedTime, currentShot(), space.camera, calm);
  });
  return null;
}
