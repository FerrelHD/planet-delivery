import { Vector3, type Color } from 'three';
import type { MissionId, PlanetId } from '../../data/ids';
import type { TreasureSpot } from '../collectibles/Collectibles';
import { smoothstep, tangent } from '../math';
import type { Footing } from '../events';
import type { CritterSpot, CritterStyle } from '../missions/Critters';
import type { Place } from '../npc/Places';
import type { PlatformSpot } from '../physics/Platforms';
import type { HeightFunction } from '../planet/PlanetSurface';
import type { PropKind } from '../props/colliders';

export interface PropInstance {
  kind: PropKind;
  dir: Vector3;
  /** The prop's front points this way along the surface. */
  facing: Vector3;
  scale: number;
  /** Metres above the ground, or below it when negative. */
  lift?: number;
  /** 0 or nothing is the planet itself, 1 and up are its floating rocks. */
  on?: number;
  /** Optional colour multiplier, so repeated props do not look identical. */
  tint?: Color;
}

/** A floating rock with its own gravity. Pip can walk all the way around it. */
export interface Islet {
  dir: Vector3;
  /** Metres between the ground and the bottom of the rock. */
  gap: number;
  radius: number;
  height: HeightFunction;
}

/** A bubble of odd gravity. */
export interface ZoneSpot {
  dir: Vector3;
  /** Height of its middle above the ground. */
  altitude: number;
  radius: number;
  pull: number;
  control: number;
}

export interface Weather {
  color: string;
  count: number;
  size: number;
  /** Metres per second towards the ground. Negative rises. */
  fall: number;
  /** Metres per second sideways. */
  drift: number;
}

export interface SkyDefinition {
  zenith: string;
  horizon: string;
  fogNear: number;
  fogFar: number;
  /** 0 for a clear day, 1 for a sky full of stars. */
  stars: number;
  clouds: string | null;
  sun: { color: string; strength: number };
  ambient: { above: string; below: string; strength: number };
  /** Colour of the light Pip carries on dark planets. */
  lantern?: string;
}

export interface WorldDefinition {
  id: PlanetId;
  name: string;
  radius: number;
  /** Triangles along each icosahedron edge. */
  segments: number;
  gravity: number;
  sky: SkyDefinition;
  weather?: Weather;
  height: HeightFunction;
  /** Ground colour at a direction. `steepness` is 0 on flat ground and 1 on a wall. */
  paint: (dir: Vector3, steepness: number, out: Color) => Color;
  props: PropInstance[];
  places: Place[];
  critters: CritterSpot[];
  treasures: TreasureSpot[];
  critterStyle?: CritterStyle;
  /** Grip of the ground, from 1 (firm) down to 0 (frictionless). Firm everywhere when left out. */
  grip?: (dir: Vector3) => number;
  /** What the ground sounds like, and what it sounds like where it is slippery. */
  footing: Footing;
  slipperyFooting?: Footing;
  islets?: Islet[];
  zones?: ZoneSpot[];
  platforms?: PlatformSpot[];
  /** A closed gate that opens once a mission is done. */
  gate?: { dir: Vector3; facing: Vector3; opensAfter: MissionId };
  spawn: { dir: Vector3; facing: Vector3 };
}

/** A spot on the planet with its own flat, metre-based coordinates for laying things out. */
export class Site {
  readonly forward: Vector3;
  private readonly side: Vector3;

  constructor(
    readonly dir: Vector3,
    towards: Vector3,
    private readonly planetRadius: number,
  ) {
    this.forward = tangent(towards.clone().sub(dir), dir);
    this.side = new Vector3().crossVectors(dir, this.forward);
  }

  /** Direction of the point `x` metres to the side and `z` metres to the front. */
  at(x: number, z: number): Vector3 {
    return this.dir
      .clone()
      .multiplyScalar(this.planetRadius)
      .addScaledVector(this.side, x)
      .addScaledVector(this.forward, z)
      .normalize();
  }

  /** Surface direction at an angle from the front, in degrees. */
  heading(degrees: number): Vector3 {
    return this.forward.clone().applyAxisAngle(this.dir, (degrees * Math.PI) / 180);
  }
}

export interface FlatArea {
  dir: Vector3;
  /** Completely flat inside `inner` metres, blending back to the hills by `outer`. */
  inner: number;
  outer: number;
  height: number;
}

export function flattenAreas(dir: Vector3, height: number, areas: readonly FlatArea[], radius: number): number {
  for (const area of areas) {
    const weight = 1 - smoothstep(area.inner, area.outer, dir.angleTo(area.dir) * radius);
    height += (area.height - height) * weight;
  }
  return height;
}

const pathNormal = new Vector3();
const onPath = new Vector3();

/** Distance in radians from `dir` to the shortest arc between two surface points. */
export function angleToArc(dir: Vector3, from: Vector3, to: Vector3): number {
  pathNormal.crossVectors(from, to).normalize();
  tangent(onPath.copy(dir), pathNormal);
  const length = from.angleTo(to);
  if (onPath.angleTo(from) <= length && onPath.angleTo(to) <= length) return dir.angleTo(onPath);
  return Math.min(dir.angleTo(from), dir.angleTo(to));
}
