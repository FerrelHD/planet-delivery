import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { Box3, Color, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderTarget, type WebGLRenderer } from 'three';
import { useDialogueStore } from '../../store/dialogueStore';
import { usePortraitStore, type Speaker } from '../../store/portraitStore';
import { createPip } from '../player/pipModel';
import { retroUniforms } from '../rendering/materials';
import { createNpc } from './npcModels';

/** Few enough pixels to look like a stamp that was printed on the planet. */
const PIXELS = 72;
const FOV = 26;

/** Photographs the head of a character with the renderer of the game. */
function takePortrait(gl: WebGLRenderer, who: Speaker): string {
  const rig = who === 'pip' ? createPip() : createNpc(who);
  const scene = new Scene();
  const sun = new DirectionalLight('#fff0cf', 2.6);
  sun.position.set(3, 5, 6);
  scene.add(new HemisphereLight('#fff6e0', '#8a7a6a', 1.7), sun, rig.root);
  // Turned a little towards the text: Pip stands on the right of it, everyone else on the left.
  rig.root.rotation.y = who === 'pip' ? -0.42 : 0.42;
  scene.updateMatrixWorld(true);

  const box = new Box3().setFromObject(rig.head);
  const centre = box.getCenter(new Vector3());
  const size = box.getSize(new Vector3());
  // Wide hats and Pip's antenna may touch the edge, or the face gets too small.
  const span = Math.max(size.x * 0.72, size.y) * (who === 'pip' ? 0.95 : 1.22);
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 100);
  const distance = span / 2 / Math.tan((FOV * Math.PI) / 360) + size.z / 2;
  // Slightly low, so the shoulders are in the picture too.
  centre.y -= span * (who === 'pip' ? 0.12 : 0.07);
  camera.position.set(centre.x, centre.y + span * 0.12, centre.z + distance);
  camera.lookAt(centre);

  const target = new WebGLRenderTarget(PIXELS, PIXELS, { colorSpace: SRGBColorSpace });
  const [color, alpha] = [gl.getClearColor(new Color()), gl.getClearAlpha()];
  const wobble = retroUniforms.uRetro.value;
  retroUniforms.uRetro.value = 0;
  gl.setRenderTarget(target);
  gl.setClearColor(0, 0);
  gl.clear();
  gl.render(scene, camera);
  const pixels = new Uint8ClampedArray(PIXELS * PIXELS * 4);
  gl.readRenderTargetPixels(target, 0, 0, PIXELS, PIXELS, pixels);
  gl.setRenderTarget(null);
  gl.setClearColor(color, alpha);
  retroUniforms.uRetro.value = wobble;
  target.dispose();
  rig.dispose();

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PIXELS;
  const picture = new ImageData(PIXELS, PIXELS);
  // The graphics card counts rows from the bottom.
  for (let y = 0; y < PIXELS; y++) picture.data.set(pixels.subarray(y * PIXELS * 4, (y + 1) * PIXELS * 4), (PIXELS - 1 - y) * PIXELS * 4);
  canvas.getContext('2d')!.putImageData(picture, 0, 0);
  return canvas.toDataURL();
}

/** Has a picture ready of everyone in a conversation when it opens. Each one is taken only once. */
export function PortraitStudio() {
  const gl = useThree((state) => state.gl);
  useEffect(
    () =>
      useDialogueStore.subscribe(({ conversation }, before) => {
        if (!conversation || conversation === before.conversation) return;
        const missing = new Set(conversation.lines.map(({ who }) => who).filter((who) => !usePortraitStore.getState()[who]));
        for (const who of missing) usePortraitStore.setState({ [who]: takePortrait(gl, who) });
      }),
    [gl],
  );
  return null;
}
