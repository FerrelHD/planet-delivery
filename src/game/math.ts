import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three';

const DEG = Math.PI / 180;

/** Unit direction from the planet centre. Latitude 90 is the north pole. */
export function dirFromLatLon(lat: number, lon: number): Vector3 {
  const cosLat = Math.cos(lat * DEG);
  return new Vector3(cosLat * Math.sin(lon * DEG), Math.sin(lat * DEG), cosLat * Math.cos(lon * DEG));
}

/** The vertical field of view in degrees that still shows `minWidth` degrees from left to right in a narrow picture. */
export function fitFov(fov: number, minWidth: number, aspect: number): number {
  return Math.max(fov, (2 * Math.atan(Math.tan((minWidth / 2) * DEG) / aspect)) / DEG);
}

/** Removes the part of `v` that points along `normal`. */
export function flatten(v: Vector3, normal: Vector3): Vector3 {
  return v.addScaledVector(normal, -v.dot(normal));
}

const fallback = new Vector3();

/** Like `flatten`, but always returns a unit vector, even when `v` was parallel to `normal`. */
export function tangent(v: Vector3, normal: Vector3): Vector3 {
  flatten(v, normal);
  if (v.lengthSq() > 1e-10) return v.normalize();
  fallback.set(Math.abs(normal.x) < 0.9 ? 1 : 0, Math.abs(normal.x) < 0.9 ? 0 : 1, 0);
  return flatten(v.copy(fallback), normal).normalize();
}

const carryRotation = new Quaternion();

/**
 * Carries a tangent vector from one surface point to another without twisting it.
 * This is what keeps the camera steady when the player walks over a pole.
 */
export function carryTangent(v: Vector3, fromUp: Vector3, toUp: Vector3): Vector3 {
  carryRotation.setFromUnitVectors(fromUp, toUp);
  return tangent(v.applyQuaternion(carryRotation), toUp);
}

const turnAxis = new Vector3();

/**
 * Turns `up` towards `target` by at most `maxStep` radians. When the two are nearly opposite, as when
 * gravity flips, it rolls around `roll`, so whoever is looking that way keeps looking that way.
 */
export function turnUp(up: Vector3, target: Vector3, maxStep: number, roll: Vector3): Vector3 {
  const angle = up.angleTo(target);
  if (angle <= maxStep) return up.copy(target);
  if (angle > 2) tangent(turnAxis.copy(roll), up);
  else turnAxis.crossVectors(up, target).normalize();
  return up.applyAxisAngle(turnAxis, maxStep).normalize();
}

const basisX = new Vector3();
const basisZ = new Vector3();
const basisMatrix = new Matrix4();

/** Rotation that stands a model on the surface (+Y = up) with its front (+Z) facing `forward`. */
export function standUpright(up: Vector3, forward: Vector3, out = new Quaternion()): Quaternion {
  tangent(basisZ.copy(forward), up);
  basisX.crossVectors(up, basisZ);
  return out.setFromRotationMatrix(basisMatrix.makeBasis(basisX, up, basisZ));
}

export function moveTowards(current: Vector3, target: Vector3, maxStep: number): Vector3 {
  const distance = current.distanceTo(target);
  return distance <= maxStep ? current.copy(target) : current.lerp(target, maxStep / distance);
}

/** Frame-rate independent smoothing factor for `lerp`. */
export function damping(rate: number, dt: number): number {
  return 1 - Math.exp(-rate * dt);
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export type Rng = () => number;

/** Mulberry32. The same seed always produces the same planet. */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomDirection(rng: Rng): Vector3 {
  const y = rng() * 2 - 1;
  const angle = rng() * Math.PI * 2;
  const r = Math.sqrt(1 - y * y);
  return new Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
}
