import { BufferAttribute, BufferGeometry, Color, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { placeProp } from '../GameManager';
import { PROP_COLLIDERS, type PropKind } from '../props/colliders';
import { PROP_MODELS } from '../props/models';
import { glowMaterial, propMaterial, swayMaterial } from '../rendering/materials';
import type { PropInstance, WorldDefinition } from '../worlds/types';
import type { PlanetSurface } from './PlanetSurface';

/** One ground texture repeat covers this many metres. */
const TEXTURE_SIZE = 4;

/** Turns the physics surface of the planet, or of one of its floating rocks, into a coloured, textured mesh. */
export function buildGroundGeometry(world: WorldDefinition, bodies: readonly PlanetSurface[], index: number): BufferGeometry {
  const surface = bodies[index];
  const triangles = 20 * surface.segments ** 2;
  const position = new Float32Array(triangles * 9);
  const normal = new Float32Array(triangles * 9);
  const color = new Float32Array(triangles * 9);
  const uv = new Float32Array(triangles * 6);

  const smooth = smoothNormals(surface);
  const vertexColors = paintVertices(world, surface, index, smooth);

  const corner = new Vector3();
  const middle = new Vector3();
  let t = 0;
  surface.forEachTriangle((...indices) => {
    middle.set(0, 0, 0);
    for (const index of indices) middle.add(corner.fromArray(surface.positions, index * 3));
    // Project the texture along the axis this triangle faces most.
    const [x, y, z] = [Math.abs(middle.x), Math.abs(middle.y), Math.abs(middle.z)];
    const [u, v] = x > y && x > z ? [1, 2] : y > z ? [0, 2] : [0, 1];

    indices.forEach((index, i) => {
      const at = t * 9 + i * 3;
      for (let k = 0; k < 3; k++) {
        position[at + k] = surface.positions[index * 3 + k];
        normal[at + k] = smooth[index * 3 + k];
        color[at + k] = vertexColors[index * 3 + k];
      }
      uv[t * 6 + i * 2] = position[at + u] / TEXTURE_SIZE;
      uv[t * 6 + i * 2 + 1] = position[at + v] / TEXTURE_SIZE;
    });
    t++;
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('normal', new BufferAttribute(normal, 3));
  geometry.setAttribute('color', new BufferAttribute(color, 3));
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  return geometry;
}

/** Normals sampled from the height function, so there are no seams between icosahedron faces. */
function smoothNormals(surface: PlanetSurface): Float32Array {
  const result = new Float32Array(surface.positions.length);
  const dir = new Vector3();
  const side = new Vector3();
  const other = new Vector3();
  const points = [new Vector3(), new Vector3(), new Vector3()];
  const step = 0.6 / surface.baseRadius;
  for (let i = 0; i < result.length; i += 3) {
    dir.fromArray(surface.positions, i).normalize();
    side.set(Math.abs(dir.y) < 0.9 ? 0 : 1, Math.abs(dir.y) < 0.9 ? 1 : 0, 0).cross(dir).normalize();
    other.crossVectors(dir, side);
    points.forEach((point, k) => {
      const angle = (k * Math.PI * 2) / 3;
      point.copy(dir).addScaledVector(side, Math.cos(angle) * step).addScaledVector(other, Math.sin(angle) * step);
      point.normalize();
      point.multiplyScalar(surface.radiusAt(point));
    });
    points[1].sub(points[0]);
    points[2].sub(points[0]);
    points[1].cross(points[2]).normalize().toArray(result, i);
  }
  return result;
}

function paintVertices(world: WorldDefinition, surface: PlanetSurface, index: number, normals: Float32Array): Float32Array {
  const result = new Float32Array(surface.positions.length);
  const shadows = world.props
    .filter((prop) => PROP_COLLIDERS[prop.kind].length > 0 && (prop.on ?? 0) === index)
    .map((prop) => ({ dir: prop.dir, reach: (SHADE_REACH[prop.kind] ?? 0.9) * prop.scale }));
  const dir = new Vector3();
  const normal = new Vector3();
  const color = new Color();
  for (let i = 0; i < result.length; i += 3) {
    dir.fromArray(surface.positions, i).normalize();
    world.paint(dir, 1 - normal.fromArray(normals, i).dot(dir), color);

    // Baked ambient occlusion: the ground is darker around the foot of each prop.
    let light = 1;
    for (const { dir: at, reach } of shadows) {
      const distance = Math.sqrt(Math.max(0, 2 - 2 * at.dot(dir))) * surface.baseRadius;
      if (distance < reach * 1.6) light = Math.min(light, 0.6 + 0.4 * Math.max(0, distance / reach - 0.6));
    }
    color.multiplyScalar(light).toArray(result, i);
  }
  return result;
}

const SHADE_REACH: Partial<Record<PropKind, number>> = {
  tree: 1.4, pine: 1.3, elder: 3.4, rock: 1.2, house: 2.4, station: 3.6, rocket: 2.2, fence: 0.7,
  mesa: 3.4, pillar: 1.6, depot: 2.6, igloo: 2.2, tower: 1.8, tent: 2, wall: 1.6, spikes: 1.1,
};

/** These shine by themselves, which is what makes the dark planets readable. */
const GLOWING = new Set<PropKind>(['shard', 'glowcap', 'lamp']);

const SWAYING = new Set<PropKind>(['tree', 'pine', 'elder', 'snowpine', 'frond', 'tuft', 'drytuft', 'flower', 'flag']);

export const materialFor = (kind: PropKind) =>
  GLOWING.has(kind) ? glowMaterial : SWAYING.has(kind) ? swayMaterial : propMaterial;

/** One instanced mesh per kind of prop. */
export function buildPropMeshes(world: WorldDefinition, bodies: readonly PlanetSurface[]): InstancedMesh[] {
  const byKind = new Map<PropKind, PropInstance[]>();
  for (const prop of world.props) byKind.set(prop.kind, [...(byKind.get(prop.kind) ?? []), prop]);

  const matrix = new Matrix4();
  const position = new Vector3();
  const rotation = new Quaternion();
  const scale = new Vector3();
  const white = new Color(1, 1, 1);
  return [...byKind].map(([kind, props]) => {
    const mesh = new InstancedMesh(PROP_MODELS[kind](), materialFor(kind), props.length);
    mesh.name = kind;
    props.forEach((prop, i) => {
      placeProp(prop, bodies, position, rotation);
      mesh.setMatrixAt(i, matrix.compose(position, rotation, scale.setScalar(prop.scale)));
      mesh.setColorAt(i, prop.tint ?? white);
    });
    mesh.computeBoundingSphere();
    return mesh;
  });
}
