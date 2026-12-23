import { Raycaster, BufferAttribute, BufferGeometry, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createRng, randomDirection } from '../src/game/math';
import { PlanetSurface } from '../src/game/planet/PlanetSurface';
import { PLANETS } from '../src/data/planets';
import { WORLDS } from '../src/game/worlds';

const planets = await Promise.all(PLANETS.map(async ({ id }) => ({ id, world: await WORLDS[id]() })));

describe.each(planets)('surface of $id', ({ world }) => {
  const surface = new PlanetSurface(world.radius, world.segments, world.height);

  it('matches the rendered triangles exactly', () => {
    const indices: number[] = [];
    surface.forEachTriangle((a, b, c) => indices.push(a, b, c));
    expect(indices.length / 3).toBe(20 * world.segments ** 2);

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(surface.positions, 3));
    geometry.setIndex(indices);
    const mesh = new Mesh(geometry, new MeshBasicMaterial());
    const rng = createRng(5);
    let compared = 0;
    for (let i = 0; i < 300; i++) {
      const dir = randomDirection(rng);
      const hits = new Raycaster(dir.clone().multiplyScalar(world.radius * 2), dir.clone().negate()).intersectObject(mesh);
      if (hits.length === 0) continue; // The ray slipped exactly between two triangles.
      expect(Math.abs(hits[0].point.length() - surface.radiusAt(dir))).toBeLessThan(1e-3);
      compared++;
    }
    expect(compared).toBeGreaterThan(295);
  });

  it('has outward normals and stays walkable everywhere', () => {
    const rng = createRng(6);
    const sample = { radius: 0, normal: new Vector3() };
    let steepest = 0;
    let where = '';
    for (let i = 0; i < 40000; i++) {
      const dir = randomDirection(rng);
      surface.sample(dir, sample);
      const slope = (sample.normal.angleTo(dir) * 180) / Math.PI;
      if (slope <= steepest) continue;
      steepest = slope;
      const distance = (place: { dir: Vector3 }) => place.dir.angleTo(dir) * world.radius;
      const closest = [...world.places].sort((a, b) => distance(a) - distance(b))[0];
      where = `${distance(closest).toFixed(1)} m from ${closest.id}`;
    }
    expect(steepest, where).toBeLessThan(42);
  });
});
