import { MeshBasicMaterial, MeshLambertMaterial, Vector2, type Material } from 'three';
import { createAtlas, createGroundTexture } from './textures';

/** Shared by every material below and set once per frame. */
export const retroUniforms = {
  /** 1 with the retro effects on, 0 without. */
  uRetro: { value: 1 },
  /** Half the number of grid positions across and down the screen. */
  uGrid: { value: new Vector2(320, 180) },
  uTime: { value: 0 },
};

interface RetroOptions {
  /** Textures bend like on a console without depth in its textures. Only for small things, it is dizzying on the ground. */
  bend?: boolean;
  /** Leaves and flags move in the wind. */
  sway?: boolean;
}

/** Makes corners snap to a coarse grid, which gives the slight wobble of old 3D. */
export function retro<T extends Material>(material: T, { bend = false, sway = false }: RetroOptions = {}): T {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, retroUniforms);
    shader.vertexShader = `uniform float uRetro;\nuniform vec2 uGrid;\nuniform float uTime;\nvarying vec3 vBentUv;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${sway ? `#ifdef USE_INSTANCING
          float gust = uTime * 1.5 + dot(instanceMatrix[3].xyz, vec3(0.7));
          transformed.xz += max(0.0, position.y) * vec2(sin(gust) * 0.022, cos(gust * 0.8) * 0.014);
        #endif` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        if (uRetro > 0.5 && gl_Position.w > 0.0) {
          gl_Position.xy = floor(gl_Position.xy / gl_Position.w * uGrid + 0.5) / uGrid * gl_Position.w;
        }
        ${bend ? 'vBentUv = vec3(vMapUv * gl_Position.w, gl_Position.w);' : 'vBentUv = vec3(0.0);'}`);
    if (!bend) return;
    shader.fragmentShader = `uniform float uRetro;\nvarying vec3 vBentUv;\n${shader.fragmentShader}`
      .replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, mix(vMapUv, vBentUv.xy / vBentUv.z, uRetro * 0.7));');
  };
  material.customProgramCacheKey = () => `retro-${bend}-${sway}`;
  return material;
}

const atlas = createAtlas();
/** Shared by the whole game and kept for its lifetime, so switching planets never recompiles them. */
export const propMaterial = retro(new MeshLambertMaterial({ map: atlas, vertexColors: true }), { bend: true });
/** For props that move in the wind. */
export const swayMaterial = retro(new MeshLambertMaterial({ map: atlas, vertexColors: true }), { bend: true, sway: true });
/** Clouds are seen from below, so they glow a little instead of showing a dark underside. */
export const cloudMaterial = retro(new MeshLambertMaterial({ map: atlas, vertexColors: true, emissive: '#8f8a72' }), { bend: true });
/** Crystals, lamps and mushrooms that shine by themselves. */
export const glowMaterial = retro(new MeshBasicMaterial({ map: atlas, vertexColors: true }), { bend: true });
/** Arrows and markers. Ignores light, so it is never lost in the shade. */
export const signalMaterial = retro(new MeshBasicMaterial({ vertexColors: true, fog: false }));
export const groundMaterial = retro(new MeshLambertMaterial({ map: createGroundTexture(), vertexColors: true }));
