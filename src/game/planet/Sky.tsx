import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  BackSide, Color, type DirectionalLight, type Group, type HemisphereLight, InstancedMesh, Matrix4, type Mesh,
  Quaternion, ShaderMaterial, Vector3,
} from 'three';
import type { GameManager } from '../GameManager';
import { createRng, randomDirection } from '../math';
import { ModelBuilder } from '../rendering/ModelBuilder';
import { cloudMaterial } from '../rendering/materials';

const SUN = new Vector3(0.55, 0.35, 0.4);

const vertexShader = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uUp;
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  varying vec3 vDirection;

  float hash(vec3 p) {
    return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
  }

  void main() {
    vec3 dir = normalize(vDirection);
    float height = dot(dir, uUp);
    vec3 color = mix(uHorizon, uZenith, smoothstep(-0.02, 0.5, height));

    // One possible star per cell of a coarse grid, drawn as a hard square.
    vec3 cell = floor(dir * 46.0);
    vec3 inside = abs(fract(dir * 46.0) - 0.5);
    float star = step(0.985, hash(cell)) * step(max(inside.x, max(inside.y, inside.z)), 0.16);
    color += star * smoothstep(0.2, 0.6, height) * vec3(0.75, 0.72, 0.6);

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

/** Sky, fog, light, clouds and the neighbouring planets. */
export function Sky({ game }: { game: GameManager }) {
  const { sky, radius } = game.world;
  const dome = useRef<Mesh>(null);
  const sun = useRef<DirectionalLight>(null);
  const ambient = useRef<HemisphereLight>(null);
  const cloudGroup = useRef<Group>(null);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        side: BackSide,
        depthWrite: false,
        uniforms: {
          uUp: { value: new Vector3(0, 1, 0) },
          uZenith: { value: new Color(sky.zenith) },
          uHorizon: { value: new Color(sky.horizon) },
        },
      }),
    [sky],
  );
  const clouds = useMemo(() => buildClouds(radius), [radius]);

  useEffect(() => () => material.dispose(), [material]);
  useEffect(
    () => () => {
      clouds.geometry.dispose();
      clouds.dispose();
    },
    [clouds],
  );

  useFrame(({ camera }, dt) => {
    const up = game.camera.up;
    dome.current?.position.copy(camera.position);
    material.uniforms.uUp.value.copy(up);
    // Light leans with the player, so no part of the planet is ever left in the dark.
    sun.current?.position.copy(up).add(SUN);
    ambient.current?.position.copy(up);
    cloudGroup.current?.rotateY(dt * 0.012);
  });

  return (
    <>
      <fog attach="fog" args={[sky.horizon, sky.fogNear, sky.fogFar]} />
      <hemisphereLight ref={ambient} args={['#fff4d8', '#7b8450', 1.7]} />
      <directionalLight ref={sun} intensity={2.1} color="#fff0cf" />
      <mesh ref={dome} material={material} renderOrder={-1} frustumCulled={false}>
        <icosahedronGeometry args={[300, 2]} />
      </mesh>
      <group ref={cloudGroup}>
        <primitive object={clouds} />
      </group>
      <Neighbour position={[95, 80, -70]} size={11} color="#c98146" band="#a35c33" />
      <Neighbour position={[-120, 30, 60]} size={8} color="#a9cdd4" band="#e8f1ee" />
      <Neighbour position={[40, -120, 60]} size={12} color="#80618c" band="#5a4470" />
    </>
  );
}

interface NeighbourProps {
  position: [number, number, number];
  size: number;
  color: string;
  band: string;
}

function Neighbour({ position, size, color, band }: NeighbourProps) {
  return (
    <group position={position} rotation={[0.4, 0, 0.3]}>
      <mesh>
        <icosahedronGeometry args={[size, 2]} />
        <meshLambertMaterial color={color} fog={false} flatShading />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[size * 0.97, size * 0.12, 4, 18]} />
        <meshLambertMaterial color={band} fog={false} flatShading />
      </mesh>
    </group>
  );
}

function buildClouds(radius: number): InstancedMesh {
  const geometry = new ModelBuilder()
    .ball(1.3, 1, '#f4ecd2', { stretch: [1.3, 0.55, 1] })
    .ball(0.9, 1, '#f4ecd2', { at: [1.5, -0.1, 0.2], stretch: [1.2, 0.5, 1] })
    .ball(0.85, 1, '#f4ecd2', { at: [-1.4, -0.12, -0.2], stretch: [1.2, 0.5, 1] })
    .build();
  const rng = createRng(31);
  const count = 16;
  const mesh = new InstancedMesh(geometry, cloudMaterial, count);
  const rotation = new Quaternion();
  const spin = new Quaternion();
  const yAxis = new Vector3(0, 1, 0);
  for (let i = 0; i < count; i++) {
    const dir = randomDirection(rng);
    rotation.setFromUnitVectors(yAxis, dir).multiply(spin.setFromAxisAngle(yAxis, rng() * 6.28));
    const scale = 0.8 + rng() * 0.8;
    mesh.setMatrixAt(
      i,
      new Matrix4().compose(dir.multiplyScalar(radius + 11 + rng() * 4), rotation, new Vector3(scale, scale, scale)),
    );
  }
  mesh.computeBoundingSphere();
  return mesh;
}
