import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { BufferAttribute, BufferGeometry, Points, PointsMaterial, Vector3 } from 'three';
import type { GameManager } from '../GameManager';
import { tangent } from '../math';
import type { Weather as WeatherDefinition } from '../worlds/types';

/** Snow, sand and spores exist only in a box around the camera, and wrap around at its sides. */
const BOX = 26;

export function Weather({ game }: { game: GameManager }) {
  return game.world.weather ? <Flakes game={game} weather={game.world.weather} /> : null;
}

function Flakes({ game, weather }: { game: GameManager; weather: WeatherDefinition }) {
  const points = useMemo(() => {
    const geometry = new BufferGeometry();
    const position = Float32Array.from({ length: weather.count * 3 }, () => (Math.random() - 0.5) * BOX);
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    const mesh = new Points(geometry, new PointsMaterial({ color: weather.color, size: weather.size }));
    mesh.frustumCulled = false;
    return mesh;
  }, [weather]);
  useEffect(
    () => () => {
      points.geometry.dispose();
      (points.material as PointsMaterial).dispose();
    },
    [points],
  );
  const step = useMemo(() => ({ move: new Vector3(), wind: new Vector3(), last: new Vector3() }), []);

  useFrame(({ camera }, frameTime) => {
    const dt = Math.min(frameTime, 0.05);
    const { up } = game.camera;
    tangent(step.wind.set(0.7, 0.2, 0.6), up);
    // Relative to the camera, so what the camera moves is subtracted.
    step.move.copy(step.wind).multiplyScalar(weather.drift * dt).addScaledVector(up, -weather.fall * dt);
    step.move.add(step.last).sub(camera.position);
    step.last.copy(camera.position);
    points.position.copy(camera.position);

    const attribute = points.geometry.getAttribute('position') as BufferAttribute;
    const array = attribute.array as Float32Array;
    const move = [step.move.x, step.move.y, step.move.z];
    for (let i = 0; i < array.length; i++) {
      const value = array[i] + move[i % 3] + BOX / 2;
      array[i] = value - Math.floor(value / BOX) * BOX - BOX / 2;
    }
    attribute.needsUpdate = true;
  });

  return <primitive object={points} />;
}
