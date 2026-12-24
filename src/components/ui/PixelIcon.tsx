/** Every letter is one pixel. A dot is empty. */
const INKS: Record<string, string> = { k: 'var(--ink)', o: 'var(--orange)', y: '#f7c65a', b: '#b37a3e', d: '#8a5a2b', c: 'var(--cream)', g: '#6d6392' };

const ART = {
  parcel: ['kkkkkkkkkkkk', 'kbbbooobbbbk', 'kbbbooobbbbk', 'kbbbooobbbbk', 'kkkkkkkkkkkk', 'kbbbooobbbbk', 'kbbbbbbbbbbk', 'kbbbbbbcccck', 'kddddddcccck', 'kkkkkkkkkkkk'],
  /** The same box after a hard landing. */
  broken: ['kkkk...kkkkk', 'k..k..k....k', 'k...kk.....k', 'k....k.....k', 'kkkk.k.kkkkk', 'k...k......k', 'k....kk....k', 'k.....k....k', 'k....k.....k', 'kkkkk..kkkkk'],
  coin: ['...kkkk...', '.kkyyyykk.', '.kyyooyyk.', 'kyyoooooyk', 'kyyoyyooyk', 'kyyoyyooyk', 'kyyoooooyk', '.kyyooyyk.', '.kkooookk.', '...kkkk...'],
  star: ['.....k.....', '....kok....', '....kok....', 'kkkkoookkkk', 'koooooooook', '.koooooook.', '..koooook..', '.koookoook.', '.kookkkook.', '.kkk...kkk.'],
  letter: ['kkkkkkkkkkkk', 'kkcccccccckk', 'kckcccccckck', 'kcckcccckcck', 'kccckkkkccck', 'kcccckkcccck', 'kcccccccccck', 'kkkkkkkkkkkk'],
  clock: ['...kkkkk...', '.kkccccckk.', '.kccckccck.', 'kcccckcccck', 'kcccckcccck', 'kcccckkkcck', 'kccccccccck', 'kccccccccck', '.kccccccck.', '.kkccccckk.', '...kkkkk...'],
  lock: ['..ggggg..', '.gg...gg.', '.g.....g.', '.g.....g.', 'ggggggggg', 'ggggggggg', 'gggg.gggg', 'gggg.gggg', 'ggggggggg'],
};

export type IconName = keyof typeof ART;

/** A small drawing made of real pixels, like the world outside. Decorative: the text next to it says the same. */
export function PixelIcon({ name, size = 2 }: { name: IconName; size?: number }) {
  const rows = ART[name];
  const [width, height] = [rows[0].length, rows.length];
  const paths: Record<string, string> = {};
  rows.forEach((row, y) => {
    for (const { 0: run, index: x } of row.matchAll(/([a-z])\1*/g)) paths[run[0]] = `${paths[run[0]] ?? ''}M${x} ${y}h${run.length}v1h-${run.length}z`;
  });
  return (
    <svg width={width * size} height={height * size} viewBox={`0 0 ${width} ${height}`} shapeRendering="crispEdges" aria-hidden="true">
      {Object.entries(paths).map(([ink, d]) => <path key={ink} d={d} fill={INKS[ink]} />)}
    </svg>
  );
}
