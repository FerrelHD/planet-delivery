import { Color, Vector3 } from 'three';
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js';
import type { PlaceId } from '../../data/ids';
import type { TreasureKind } from '../../data/treasures';
import type { TreasureSpot } from '../collectibles/Collectibles';
import { createRng, dirFromLatLon, randomDirection, tangent, type Rng } from '../math';
import type { CritterSpot } from '../missions/Critters';
import type { Place } from '../npc/Places';
import type { PropKind } from '../props/colliders';
import { angleToArc, flattenAreas, Site, type FlatArea, type PropInstance } from './types';

type PropOptions = Partial<Pick<PropInstance, 'scale' | 'tint' | 'lift' | 'on'>>;

interface ScatterOptions {
  /** How much brightness and hue may vary. */
  variety?: number;
  /** Multiplied into the colours of the model. */
  tint?: string;
  where?: (dir: Vector3) => boolean;
}

/** Collects everything that stands on a planet while its world file describes it from top to bottom. */
export class WorldLayout {
  readonly rng: Rng;
  readonly flats: FlatArea[] = [];
  readonly paths: [Vector3, Vector3][] = [];
  readonly props: PropInstance[] = [];
  readonly places: Place[] = [];
  readonly critters: CritterSpot[] = [];
  readonly treasures: TreasureSpot[] = [];
  private readonly simplex: SimplexNoise;

  constructor(
    readonly radius: number,
    seed: number,
  ) {
    this.rng = createRng(seed);
    this.simplex = new SimplexNoise({ random: this.rng });
  }

  /** A spot whose front looks at `towards`. With `flat`, the ground around it is levelled. */
  site(dir: Vector3, towards: Vector3, flat?: Omit<FlatArea, 'dir'>): Site {
    if (flat) this.flats.push({ dir, ...flat });
    return new Site(dir, towards, this.radius);
  }

  noise(dir: Vector3, frequency: number, offset = 0): number {
    return this.simplex.noise3d(dir.x * frequency + offset, dir.y * frequency, dir.z * frequency);
  }

  metres(a: Vector3, b: Vector3): number {
    return a.angleTo(b) * this.radius;
  }

  pathDistance(dir: Vector3): number {
    let nearest = Infinity;
    for (const [from, to] of this.paths) nearest = Math.min(nearest, angleToArc(dir, from, to));
    return nearest * this.radius;
  }

  flatten(dir: Vector3, height: number): number {
    return flattenAreas(dir, height, this.flats, this.radius);
  }

  place(kind: PropKind, dir: Vector3, facing: Vector3, { scale = 1, ...options }: PropOptions = {}): void {
    this.props.push({ kind, dir, facing, scale, ...options });
  }

  spot(id: PlaceId, dir: Vector3, facing: Vector3, reach = 2.3, options: Partial<Pick<Place, 'lift' | 'on'>> = {}): void {
    this.places.push({ id, dir, facing, reach, ...options });
  }

  /** Pip's rocket, with the spot to board it right in front. */
  rocket(site: Site, x: number, z: number, turn: number): void {
    const dir = site.at(x, z);
    const facing = site.heading(turn);
    this.place('rocket', dir, facing);
    const front = dir.clone().multiplyScalar(this.radius).addScaledVector(tangent(facing.clone(), dir), 2.3).normalize();
    this.spot('rocket', front, facing, 2.2);
  }

  /** Their numbers follow the order in which they are placed, and saves refer to them by number. */
  treasure(kind: TreasureKind, dir: Vector3, height = 0.9, on = 0): void {
    this.treasures.push({ kind, dir, height, on });
  }

  /** Coins in a row from one spot to another, both ends included. */
  coins(from: Vector3, to: Vector3, count: number, height = 0.8): void {
    for (let i = 0; i < count; i++) this.treasure('coin', from.clone().lerp(to, count > 1 ? i / (count - 1) : 0).normalize(), height);
  }

  /** Coins in a circle around a spot. */
  coinRing(site: Site, radius: number, count: number, height = 0.8, on = 0): void {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      this.treasure('coin', site.at(Math.sin(angle) * radius, Math.cos(angle) * radius), height, on);
    }
  }

  /** Props standing in a circle with gaps to walk through. A sign that something is in the middle. */
  circle(kind: PropKind, site: Site, radius: number, count: number, options: PropOptions = {}): void {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      this.place(kind, site.at(Math.sin(angle) * radius, Math.cos(angle) * radius), site.heading((i / count) * 360), options);
    }
  }

  fence(site: Site, spots: [number, number][], turn: number): void {
    for (const [x, z] of spots) this.place('fence', site.at(x, z), site.heading(turn));
  }

  /** Solid things keep clear of sites, paths, collectibles and each other. */
  scatter(kind: PropKind, count: number, gap: number, [min, max]: [number, number], options: ScatterOptions = {}): void {
    const isClear = (dir: Vector3) =>
      this.flats.every((area) => this.metres(dir, area.dir) > area.inner + gap) &&
      this.pathDistance(dir) > 1.2 + gap &&
      this.critters.every((critter) => this.metres(dir, critter.dir) > gap + 1.6) &&
      this.treasures.every((treasure) => treasure.on || this.metres(dir, treasure.dir) > gap + 1.2) &&
      this.props.every((prop) => prop.on || this.metres(dir, prop.dir) > gap * 2);
    this.spread(kind, count, count * 60, min, max, { variety: 0.16, ...options }, isClear);
  }

  /** Small things without collision only avoid paths and the first site. */
  cover(kind: PropKind, count: number, [min, max]: [number, number], options: ScatterOptions = {}): void {
    const isClear = (dir: Vector3) => this.pathDistance(dir) >= 1.4 && this.metres(dir, this.flats[0].dir) >= 7;
    this.spread(kind, count, count * 20, min, max, { variety: 0.2, ...options }, isClear);
  }

  private spread(
    kind: PropKind, count: number, tries: number, min: number, max: number,
    { variety = 0, tint, where }: ScatterOptions, isClear: (dir: Vector3) => boolean,
  ): void {
    for (let placed = 0; placed < count && tries > 0; tries--) {
      const dir = randomDirection(this.rng);
      if (!isClear(dir) || (where && !where(dir))) continue;
      const facing = tangent(randomDirection(this.rng), dir);
      const scale = min + (max - min) * this.rng();
      const color = this.randomTint(variety);
      if (tint) color.multiply(new Color(tint));
      this.place(kind, dir, facing, { scale, tint: color });
      placed++;
    }
  }

  private randomTint(amount: number): Color {
    const shade = 1 - amount * this.rng();
    return new Color(shade * (1 + (this.rng() - 0.5) * amount), shade, shade * (1 - this.rng() * amount));
  }
}

export const at = dirFromLatLon;
