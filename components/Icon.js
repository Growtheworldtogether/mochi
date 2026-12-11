import { ICONS } from '@/lib/icons';

/** A task icon in its soft coloured square. */
export default function Icon({ name, size = 38 }) {
  const [bg, color, paths] = ICONS[name] || ICONS.star;
  return (
    <span className="ticon" style={{ width: size, height: size, background: bg }} aria-hidden="true">
      <svg width={Math.round(size * 0.53)} height={Math.round(size * 0.53)} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: paths }} />
    </span>
  );
}
