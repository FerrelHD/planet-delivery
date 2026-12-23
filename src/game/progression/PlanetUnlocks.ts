import type { MissionId, PlaceId, PlanetId } from '../../data/ids';
import { MISSION_LIST, type MissionDefinition } from '../../data/missions';
import { NPCS } from '../../data/npcs';
import { PLANETS, PLANET_NAMES } from '../../data/planets';
import { countFound, TREASURES } from '../../data/treasures';
import type { Progress } from '../../store/playerStore';

export type Stars = Partial<Record<MissionId, number>>;

export const missionsOn = (planet: PlanetId) => MISSION_LIST.filter((mission) => mission.planet === planet);

/** Main deliveries on the planet before this one that still have to be done. */
export function missingFor(planet: PlanetId, stars: Stars): MissionDefinition[] {
  const index = PLANETS.findIndex(({ id }) => id === planet);
  if (index <= 0) return [];
  return missionsOn(PLANETS[index - 1].id).filter((mission) => mission.main && !stars[mission.id]);
}

export function isUnlocked(planet: PlanetId, stars: Stars): boolean {
  const index = PLANETS.findIndex(({ id }) => id === planet);
  return PLANETS.slice(0, index + 1).every(({ id }) => missingFor(id, stars).length === 0);
}

export interface Goal {
  title: string;
  text: string;
  place: PlaceId;
}

/** The scene The Sorter is waiting to start: the ending, and after that the letters once all of them are found. */
export function pendingScene({ stars, story, found }: Pick<Progress, 'stars' | 'story' | 'found'>): 'ending' | 'letters' | null {
  if (!stars.E3) return null;
  if (!story.includes('ending')) return 'ending';
  const complete = countFound(found, 'letter') === TREASURES.letter.perPlanet * PLANETS.length;
  return complete && !story.includes('letters') ? 'letters' : null;
}

/** Where to go while no delivery is running: the next main story step first, then optional work. */
export function nextGoal(planet: PlanetId, progress: Pick<Progress, 'stars' | 'story' | 'found'>): Goal | null {
  const { stars } = progress;
  const open = (mission: MissionDefinition) => !stars[mission.id] && mission.requires.every((id) => stars[id]);
  const visit = (mission: MissionDefinition, title: string): Goal => ({
    title,
    text: `Talk to ${NPCS[mission.giver].name}.`,
    place: mission.giver,
  });

  const main = missionsOn(planet).find((mission) => mission.main && open(mission));
  if (main) return visit(main, stars.V1 ? 'Next delivery' : 'Your first day');

  const elsewhere = PLANETS.find(
    ({ id }) => id !== planet && isUnlocked(id, stars) && missionsOn(id).some((mission) => mission.main && open(mission)),
  );
  if (elsewhere) {
    return { title: `${PLANET_NAMES[elsewhere.id]} is waiting`, text: `Board the rocket and fly to ${elsewhere.name}.`, place: 'rocket' };
  }
  const scene = pendingScene(progress);
  if (scene) {
    const title = scene === 'ending' ? 'One more thing' : 'Fifteen lost letters';
    return planet === 'eclipse'
      ? { title, text: scene === 'ending' ? 'Talk to The Sorter.' : 'Bring them to The Sorter.', place: 'sorter' }
      : { title, text: 'Board the rocket and fly to Eclipse.', place: 'rocket' };
  }
  const extra = missionsOn(planet).find(open);
  return extra ? visit(extra, 'Extra delivery') : null;
}
