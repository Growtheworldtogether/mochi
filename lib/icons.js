// One icon per task. Each: [background, colour, svg paths]. Used by the Today list and the task editor.
export const ICONS = {
  bowl: ['#FFE7D1', '#C2560C', '<path d="M3 12h18a9 9 0 0 1-18 0z"/><path d="M7.5 12c.5-2 2.2-3.2 4.5-3.2s4 1.2 4.5 3.2"/><circle cx="10" cy="6" r=".9"/><circle cx="13.5" cy="5" r=".9"/>'],
  bin: ['#F1EFEA', '#5E5F63', '<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v5.5M14 11v5.5"/>'],
  scoop: ['#F1E7D6', '#7A5C2E', '<path d="M3.5 20.5l6-6"/><path d="M9.5 14.5l-1.5-5 5.5-5.5 7 7-5.5 5.5z"/><path d="M11.5 9.5l3 3M13.5 7.5l3 3"/>'],
  water: ['#DCEBFB', '#2563A8', '<path d="M3 15h18a6.5 6.5 0 0 1-6.5 5.5h-5A6.5 6.5 0 0 1 3 15z"/><path d="M12 3s3 3.4 3 5.6a3 3 0 0 1-6 0C9 6.4 12 3 12 3z"/>'],
  heart: ['#FBE1EA', '#B83A6B', '<path d="M12 20.5s-7.5-4.6-7.5-10.4A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 2.5c0 5.8-7.5 10.4-7.5 10.4z"/>'],
  sofa: ['#ECE5FB', '#6B46C1', '<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"/><path d="M3 12.5a2 2 0 0 1 4 0V15h10v-2.5a2 2 0 0 1 4 0V18H3z"/><path d="M5 18v2M19 18v2"/>'],
  scale: ['#DDF0EC', '#0F6E6A', '<path d="M5 9h14l1.5 11h-17z"/><path d="M7 9a5 5 0 0 1 10 0"/><path d="M12 9l2-2.5"/><path d="M9 4.5h6"/>'],
  wash: ['#DCF3F7', '#147A8C', '<path d="M3 14h18a8 8 0 0 1-8 7h-2a8 8 0 0 1-8-7z"/><circle cx="9" cy="8.5" r="2"/><circle cx="14" cy="6" r="1.6"/><circle cx="16.5" cy="10" r="1.2"/>'],
  sparkle: ['#F1E7D6', '#7A5C2E', '<path d="M3 12h18l-2 8.5H5z"/><path d="M12 2.5l1 2.6 2.6 1-2.6 1L12 9.7l-1-2.6-2.6-1 2.6-1z"/><path d="M18 4l.5 1.2 1.2.5-1.2.5L18 7.4l-.5-1.2-1.2-.5 1.2-.5z"/>'],
  paw: ['#FBE1EA', '#B83A6B', '<circle cx="6.5" cy="10" r="1.8"/><circle cx="10" cy="6.2" r="1.8"/><circle cx="14" cy="6.2" r="1.8"/><circle cx="17.5" cy="10" r="1.8"/><path d="M12 11.5c3 0 5.5 3.7 5.5 6 0 2-2 2.5-5.5 1.8-3.5.7-5.5.2-5.5-1.8 0-2.3 2.5-6 5.5-6z"/>'],
  comb: ['#FBE1EA', '#B83A6B', '<rect x="3" y="5" width="18" height="5" rx="1.5"/><path d="M5.5 10v8M9 10v8M12.5 10v8M16 10v8M19 10v6"/>'],
  wand: ['#ECE5FB', '#6B46C1', '<path d="M3 21L14 10"/><path d="M14 10c1.5-4 4.5-6 7-6-.4 2.6-2.5 5.6-7 6z"/><path d="M14 10c1.2 1.8 1.3 3.8.3 5.6"/>'],
  bag: ['#FFE7D1', '#C2560C', '<path d="M6 4h12l1.5 3v13a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1V7z"/><path d="M4.5 7h15"/><circle cx="10" cy="13" r="1"/><circle cx="14" cy="13" r="1"/><circle cx="12" cy="16.5" r="1"/>'],
  carrier: ['#ECE5FB', '#6B46C1', '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M8 7V5a4 4 0 0 1 8 0v2"/><path d="M8 11v5M12 11v5M16 11v5"/>'],
  tooth: ['#DCEBFB', '#2563A8', '<path d="M7 3c-2.5 0-4 2-4 4.5 0 3 1.5 4.5 2 7.5.4 2.6 1 6 2.5 6s1.8-4 2.5-6c.3-1 .7-1.5 2-1.5s1.7.5 2 1.5c.7 2 1 6 2.5 6s2.1-3.4 2.5-6c.5-3 2-4.5 2-7.5C21 5 19.5 3 17 3c-2 0-3 1-5 1S9 3 7 3z"/>'],
  pill: ['#DDF0EC', '#0F6E6A', '<rect x="3" y="8" width="18" height="8" rx="4" transform="rotate(-35 12 12)"/><path d="M9.5 8.5l5 7"/>'],
  star: ['#FFF1C9', '#A06A00', '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'],
};

/** Picks an icon from the task's name and kind when none was chosen. */
export function iconFor(task, name = '') {
  if (task.icon && ICONS[task.icon]) return task.icon;
  const n = `${name} ${task.title}`.toLowerCase();
  const rules = [
    [/kibble|top up/, 'bag'], [/clear|leftover|throw/, 'bin'], [/deep clean/, 'sparkle'], [/scoop|litter/, 'scoop'],
    [/wash/, 'wash'], [/water|fountain/, 'water'], [/weigh/, 'scale'], [/nail|claw|paw/, 'paw'], [/brush|comb|groom|eye/, 'comb'],
    [/sit quietly|cuddle|calm/, 'heart'], [/sitting-room|room|explore/, 'sofa'], [/play|toy|wand/, 'wand'], [/carrier/, 'carrier'],
    [/teeth|tooth/, 'tooth'], [/medic|deworm|flea|pill/, 'pill'], [/meal|breakfast|lunch|dinner|food|feed/, 'bowl'],
  ];
  for (const [re, icon] of rules) if (re.test(n)) return icon;
  return { meal: 'bowl', litter: 'scoop', water: 'water', grooming: 'comb', play: 'wand', health: 'scale' }[task.category] || 'star';
}
