import { COLORS, EMOJI_ICONS, ICONS, type IconName } from './pixel/icons';

export function PixelIcon({ name }: { name: IconName }) {
  return (
    <svg class="pixel-icon" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
      {ICONS[name].flatMap((row, y) =>
        [...row].map((c, x) => (COLORS[c.toLowerCase()] ? <rect key={`${x}.${y}`} x={x} y={y} width="1" height="1" fill={COLORS[c.toLowerCase()]} /> : null)),
      )}
    </svg>
  );
}

/** Pixel karşılığı olan emoji simgeye döner, diğerleri olduğu gibi kalır. */
export function EmojiIcon({ emoji }: { emoji: string }) {
  const name = EMOJI_ICONS[emoji];
  return name ? <PixelIcon name={name} /> : <>{emoji}</>;
}
