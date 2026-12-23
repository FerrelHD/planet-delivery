import { Vector3 } from 'three';

/** Height above the planet's base radius for a unit direction. */
export type HeightFunction = (dir: Vector3) => number;

export interface GroundSample {
  /** Distance from the planet centre to the ground. */
  radius: number;
  normal: Vector3;
}

const PHI = (1 + Math.sqrt(5)) / 2;

const CORNERS = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
].map(([x, y, z]) => new Vector3(x, y, z).normalize());

const FACES = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
];

interface Face {
  corners: [Vector3, Vector3, Vector3];
  centre: Vector3;
  /** Dotting a direction with these gives its (unscaled) barycentric coordinates. */
  weights: [Vector3, Vector3, Vector3];
}

/**
 * The planet's ground: a subdivided icosahedron pushed in and out by a height function.
 *
 * Rendering and physics read the same triangles. `sample` finds the exact triangle under a
 * direction, so feet always meet the visible ground and there is no gap to fall through.
 * Floating rocks are small versions of the same thing with their own centre.
 */
export class PlanetSurface {
  readonly faceCount = FACES.length;
  readonly verticesPerFace: number;
  /** Vertex positions relative to the centre, face by face. */
  readonly positions: Float32Array;

  private readonly faces: Face[];
  private readonly a = new Vector3();
  private readonly b = new Vector3();
  private readonly c = new Vector3();

  constructor(
    readonly baseRadius: number,
    readonly segments: number,
    height: HeightFunction,
    readonly centre: Vector3 = new Vector3(),
  ) {
    this.verticesPerFace = ((segments + 1) * (segments + 2)) / 2;
    this.positions = new Float32Array(this.faceCount * this.verticesPerFace * 3);
    this.faces = FACES.map(([ia, ib, ic]) => {
      const corners: Face['corners'] = [CORNERS[ia], CORNERS[ib], CORNERS[ic]];
      const [a, b, c] = corners;
      return {
        corners,
        centre: new Vector3().add(a).add(b).add(c).normalize(),
        weights: [
          new Vector3().crossVectors(b, c),
          new Vector3().crossVectors(c, a),
          new Vector3().crossVectors(a, b),
        ],
      };
    });

    const dir = new Vector3();
    this.faces.forEach((face, faceIndex) => {
      for (let row = 0; row <= segments; row++) {
        for (let w = 0; w <= row; w++) {
          dir
            .set(0, 0, 0)
            .addScaledVector(face.corners[0], segments - row)
            .addScaledVector(face.corners[1], row - w)
            .addScaledVector(face.corners[2], w)
            .normalize();
          dir.multiplyScalar(baseRadius + height(dir)).toArray(this.positions, this.vertexIndex(faceIndex, row, w) * 3);
        }
      }
    });
  }

  /** Vertices of a face are stored in rows, from corner A towards the edge BC. */
  vertexIndex(face: number, row: number, w: number): number {
    return face * this.verticesPerFace + (row * (row + 1)) / 2 + w;
  }

  /** Calls back with the three vertex indices of every triangle, wound counter-clockwise from outside. */
  forEachTriangle(callback: (a: number, b: number, c: number) => void): void {
    for (let face = 0; face < this.faceCount; face++) {
      for (let row = 0; row < this.segments; row++) {
        for (let w = 0; w <= row; w++) {
          const top = this.vertexIndex(face, row, w);
          const left = this.vertexIndex(face, row + 1, w);
          callback(top, left, left + 1);
          if (w < row) callback(top, left + 1, top + 1);
        }
      }
    }
  }

  /** Ground directly below (or above) a point, given its unit direction from the centre. */
  sample(dir: Vector3, out: GroundSample): GroundSample {
    let faceIndex = 0;
    let best = -Infinity;
    for (let i = 0; i < this.faces.length; i++) {
      const d = this.faces[i].centre.dot(dir);
      if (d > best) {
        best = d;
        faceIndex = i;
      }
    }

    const { weights } = this.faces[faceIndex];
    const wa = Math.max(0, weights[0].dot(dir));
    const wb = Math.max(0, weights[1].dot(dir));
    const wc = Math.max(0, weights[2].dot(dir));
    const scale = this.segments / (wa + wb + wc);

    // Grid coordinates inside the face: how far down the rows, and how far along the row.
    const down = (wb + wc) * scale;
    const along = wc * scale;
    const row = Math.min(Math.floor(down), this.segments - 1);
    const w = Math.min(Math.floor(along), row);
    const top = this.vertexIndex(faceIndex, row, w);
    const left = this.vertexIndex(faceIndex, row + 1, w);
    // Each grid cell holds two triangles, split along the line from `top` to `left + 1`.
    const upright = w >= row || along - w <= down - row;

    const a = this.a.fromArray(this.positions, top * 3);
    const b = this.b.fromArray(this.positions, (upright ? left : left + 1) * 3);
    const c = this.c.fromArray(this.positions, (upright ? left + 1 : top + 1) * 3);

    out.normal.crossVectors(b.sub(a), c.sub(a)).normalize();
    out.radius = out.normal.dot(a) / out.normal.dot(dir);
    return out;
  }

  private readonly toPoint = new Vector3();
  private readonly scratch: GroundSample = { radius: 0, normal: new Vector3() };

  radiusAt(dir: Vector3): number {
    return this.sample(dir, this.scratch).radius;
  }

  /** How far a point in the world is above this ground. */
  altitude(point: Vector3): number {
    const distance = this.toPoint.copy(point).sub(this.centre).length();
    return distance - this.radiusAt(this.toPoint.divideScalar(distance || 1));
  }

  /** The point in the world `lift` metres above the ground in a direction. */
  pointAt(dir: Vector3, lift: number, out: Vector3): Vector3 {
    const radius = this.radiusAt(dir) + lift;
    return out.copy(dir).multiplyScalar(radius).add(this.centre);
  }
}
