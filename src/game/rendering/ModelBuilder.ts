import {
  BoxGeometry, BufferAttribute, Color, ConeGeometry, CylinderGeometry, Euler, IcosahedronGeometry, Matrix4,
  Quaternion, Vector3, type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { atlasUv, type TileName } from './textures';

type Vec3 = [number, number, number];

export interface PartOptions {
  at?: Vec3;
  rotate?: Vec3;
  stretch?: Vec3;
  tile?: TileName;
}

/**
 * Builds a low-poly model out of simple coloured shapes and merges it into one geometry,
 * so each kind of prop costs a single draw call.
 */
export class ModelBuilder {
  private readonly parts: BufferGeometry[] = [];

  box(size: Vec3, color: string, options: PartOptions = {}): this {
    return this.add(new BoxGeometry(...size), color, options);
  }

  cylinder(top: number, bottom: number, height: number, sides: number, color: string, options: PartOptions = {}): this {
    return this.add(new CylinderGeometry(top, bottom, height, sides), color, options);
  }

  cone(radius: number, height: number, sides: number, color: string, options: PartOptions = {}): this {
    return this.add(new ConeGeometry(radius, height, sides), color, options);
  }

  ball(radius: number, detail: number, color: string, options: PartOptions = {}): this {
    return this.add(new IcosahedronGeometry(radius, detail), color, options);
  }

  add(source: BufferGeometry, color: string, { at, rotate, stretch, tile = 'grain' }: PartOptions = {}): this {
    const geometry = source.index ? source.toNonIndexed() : source;
    geometry.applyMatrix4(
      new Matrix4().compose(
        new Vector3(...(at ?? [0, 0, 0])),
        new Quaternion().setFromEuler(new Euler(...(rotate ?? [0, 0, 0]))),
        new Vector3(...(stretch ?? [1, 1, 1])),
      ),
    );
    geometry.computeVertexNormals();

    const tint = new Color(color);
    const count = geometry.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < count; i++) {
      tint.toArray(colors, i * 3);
      uv.setXY(i, ...atlasUv(tile, uv.getX(i), uv.getY(i)));
    }
    geometry.setAttribute('color', new BufferAttribute(colors, 3));
    this.parts.push(geometry);
    return this;
  }

  /** `groundShade` darkens the bottom of the model up to that height, as baked ambient occlusion. */
  build(groundShade = 0): BufferGeometry {
    const merged = mergeGeometries(this.parts);
    if (!merged) throw new Error('Model parts have different attributes');
    this.parts.forEach((part) => part.dispose());
    if (groundShade > 0) {
      const position = merged.getAttribute('position');
      const color = merged.getAttribute('color');
      for (let i = 0; i < position.count; i++) {
        const light = 0.55 + 0.45 * Math.min(1, Math.max(0, position.getY(i) / groundShade));
        color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light);
      }
    }
    return merged;
  }
}
