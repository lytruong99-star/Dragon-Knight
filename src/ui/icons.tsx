import { useId, useSyncExternalStore, type ReactNode } from 'react';
import { DB } from '../data';
import { QUALITY_INFO } from '../data/config';
import { onThumbnail, thumbnail } from '../rendering/thumbnails';

/**
 * Bộ icon vector vẽ riêng cho dự án (không lấy từ game gốc).
 * `svg:<tên>` trong dữ liệu vật phẩm → ItemGlyph; menu/HUD dùng UiIcon.
 */
type Draw = (g: (name: string) => string) => ReactNode;

const metal = (id: string, a: string, b: string, c = a) => (
  <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset=".55" stopColor={b} /><stop offset="1" stopColor={c} /></linearGradient>
);

const ITEM_GLYPHS: Record<string, { defs: (g: (n: string) => string) => ReactNode; draw: Draw }> = {
  helm: {
    defs: (g) => metal(g('m'), '#f4f6fb', '#8d97a8', '#4d5566'),
    draw: (g) => <>
      <path d="M12 38c0-14 9-25 20-25s20 11 20 25v8H40v-8h-16v8H12z" fill={`url(#${g('m')})`} stroke="#2a2f3a" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M32 13v25M22 30h20" stroke="#2a2f3a" strokeWidth="2.5" />
      <path d="M32 6c6 2 9 6 9 9" stroke="#d24a3a" strokeWidth="4" fill="none" strokeLinecap="round" />
    </>,
  },
  armor: {
    defs: (g) => metal(g('m'), '#e9eef7', '#8e99ab', '#4a5263'),
    draw: (g) => <>
      <path d="M18 12l8-3 6 5 6-5 8 3 8 10-6 6v26H16V28l-6-6z" fill={`url(#${g('m')})`} stroke="#2a2f3a" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M32 14v40M22 32h20M24 42h16" stroke="#2a2f3a" strokeWidth="2" />
      <circle cx="32" cy="24" r="4" fill="#e8c170" stroke="#6b4a1e" strokeWidth="1.5" />
    </>,
  },
  gloves: {
    defs: (g) => metal(g('m'), '#c99a62', '#8a5a2e', '#5a3818'),
    draw: (g) => <>
      <path d="M20 54V30l-4-10c-1-3 3-5 5-2l4 8V12c0-3 4-3 4 0v12-14c0-3 4-3 4 0v14-12c0-3 4-3 4 0v14-9c0-3 4-3 4 0v21c0 8-3 12-5 14v4z" fill={`url(#${g('m')})`} stroke="#3a240e" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M20 48h20" stroke="#e8c170" strokeWidth="3" />
    </>,
  },
  boots: {
    defs: (g) => metal(g('m'), '#b98a58', '#7a4e26', '#4a2e14'),
    draw: (g) => <>
      <path d="M20 8h18v30l14 6c3 1 4 4 4 7v5H14l2-10z" fill={`url(#${g('m')})`} stroke="#3a240e" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M20 16h18M14 50h42" stroke="#e8c170" strokeWidth="2.5" />
    </>,
  },
  legs: {
    defs: (g) => metal(g('m'), '#dfe5ef', '#8a94a6', '#4b5364'),
    draw: (g) => <>
      <path d="M16 10h32l2 12-6 34h-9l-3-30-3 30h-9l-6-34z" fill={`url(#${g('m')})`} stroke="#2a2f3a" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M16 18h32" stroke="#8a6526" strokeWidth="4" />
    </>,
  },
  necklace: {
    defs: (g) => <radialGradient id={g('j')}><stop offset="0" stopColor="#c8f6ff" /><stop offset="1" stopColor="#2a7fc0" /></radialGradient>,
    draw: (g) => <>
      <path d="M14 10c0 18 8 28 18 30 10-2 18-12 18-30" fill="none" stroke="#e8c170" strokeWidth="3" strokeDasharray="2 3" />
      <path d="M32 36l8 8-8 12-8-12z" fill={`url(#${g('j')})`} stroke="#6b4a1e" strokeWidth="2" />
    </>,
  },
  ring: {
    defs: (g) => <>{metal(g('m'), '#fff0b8', '#d9a83c', '#7a5418')}<radialGradient id={g('j')}><stop offset="0" stopColor="#ffd0d0" /><stop offset="1" stopColor="#c0202a" /></radialGradient></>,
    draw: (g) => <>
      <ellipse cx="32" cy="38" rx="16" ry="16" fill="none" stroke={`url(#${g('m')})`} strokeWidth="6" />
      <path d="M32 10l8 8-8 8-8-8z" fill={`url(#${g('j')})`} stroke="#6b1a12" strokeWidth="2" />
    </>,
  },
  charm: {
    defs: (g) => metal(g('m'), '#ffe7a8', '#c48a2c', '#6b4a1e'),
    draw: (g) => <>
      <path d="M32 6v8" stroke="#8a6526" strokeWidth="3" />
      <circle cx="32" cy="34" r="20" fill={`url(#${g('m')})`} stroke="#4a2e10" strokeWidth="2.5" />
      <path d="M32 20l4 9 10 1-8 6 3 10-9-6-9 6 3-10-8-6 10-1z" fill="#fff6d0" stroke="#8a5a1e" strokeWidth="1.5" />
    </>,
  },
  cloak: {
    defs: (g) => metal(g('m'), '#d0485a', '#8e1e30', '#4a0e18'),
    draw: (g) => <>
      <path d="M22 8h20l4 8 8 38c-8 4-14 0-22 2-8-2-14 2-22-2l8-38z" fill={`url(#${g('m')})`} stroke="#3a0a10" strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="32" cy="14" r="4" fill="#e8c170" stroke="#6b4a1e" strokeWidth="1.5" />
    </>,
  },
  costume: {
    defs: (g) => <>{metal(g('m'), '#fff4c0', '#e8b23c', '#8a5a10')}<radialGradient id={g('a')}><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset="1" stopColor="#ffd060" stopOpacity="0" /></radialGradient></>,
    draw: (g) => <>
      <circle cx="32" cy="32" r="28" fill={`url(#${g('a')})`} />
      <path d="M20 12l6-2 6 4 6-4 6 2 8 12-6 4v26H18V28l-6-4z" fill={`url(#${g('m')})`} stroke="#5a3a08" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M32 18l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#fff" />
    </>,
  },
  sigil: {
    defs: (g) => <radialGradient id={g('j')} cx=".4" cy=".35"><stop offset="0" stopColor="#ffe9b0" /><stop offset=".6" stopColor="#d08a30" /><stop offset="1" stopColor="#5a3008" /></radialGradient>,
    draw: (g) => <>
      <path d="M32 4l24 14v28L32 60 8 46V18z" fill={`url(#${g('j')})`} stroke="#3a1e06" strokeWidth="2.5" />
      <path d="M22 26c4-6 6-2 10-8 4 6 6 2 10 8-2 10-6 14-10 18-4-4-8-8-10-18z" fill="#3a1e06" opacity=".85" />
      <circle cx="28" cy="28" r="2" fill="#ffe08a" /><circle cx="36" cy="28" r="2" fill="#ffe08a" />
    </>,
  },
  stone: {
    defs: (g) => <linearGradient id={g('j')} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#d6ffe0" /><stop offset=".5" stopColor="#4ec46a" /><stop offset="1" stopColor="#1a5a2a" /></linearGradient>,
    draw: (g) => <>
      <path d="M14 26l12-14h14l10 14-6 24H20z" fill={`url(#${g('j')})`} stroke="#123a1c" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M26 12l-4 14 10 24 10-24-2-14M14 26h36" stroke="#e8fff0" strokeWidth="1.5" fill="none" opacity=".7" />
    </>,
  },
  scroll: {
    defs: (g) => metal(g('m'), '#fff3d0', '#e0c48a', '#a8844a'),
    draw: (g) => <>
      <rect x="14" y="12" width="36" height="40" rx="3" fill={`url(#${g('m')})`} stroke="#5a3a10" strokeWidth="2.2" />
      <rect x="10" y="8" width="44" height="8" rx="4" fill="#a86a2a" stroke="#4a2a08" strokeWidth="2" />
      <rect x="10" y="48" width="44" height="8" rx="4" fill="#a86a2a" stroke="#4a2a08" strokeWidth="2" />
      <path d="M32 22l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="#6a4ac0" />
    </>,
  },
  ore: {
    defs: (g) => metal(g('m'), '#a0a4ac', '#5a5e68', '#2a2c32'),
    draw: (g) => <>
      <path d="M10 40l8-18 14-8 16 6 8 16-8 14H18z" fill={`url(#${g('m')})`} stroke="#1a1c20" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M22 30l6-4 4 6-6 4zM38 36l6-2 2 6-6 2zM30 44l4-2 2 4-4 2z" fill="#e88a4a" stroke="#5a2a0a" strokeWidth="1" />
    </>,
  },
  meat: {
    defs: (g) => metal(g('m'), '#f0a070', '#b8582a', '#6a2a10'),
    draw: (g) => <>
      <path d="M40 10c10 0 16 8 14 18-2 12-14 18-24 16l-8 8-6-6 8-8c-2-10 4-28 16-28z" fill={`url(#${g('m')})`} stroke="#3a1606" strokeWidth="2.4" />
      <path d="M14 46l-6 2 2 6 6-2 4 4 4-4-6-6z" fill="#f6ead0" stroke="#6a5a40" strokeWidth="2" />
    </>,
  },
  mask: {
    defs: (g) => metal(g('m'), '#9ed46a', '#4e8a2a', '#24440e'),
    draw: (g) => <>
      <path d="M8 18c8-6 40-6 48 0-2 22-12 38-24 38S10 40 8 18z" fill={`url(#${g('m')})`} stroke="#132608" strokeWidth="2.5" />
      <path d="M16 26l10 4-2 6-8-2zM48 26l-10 4 2 6 8-2z" fill="#1a1a1a" />
      <path d="M24 46h16l-8 4z" fill="#f6f0d8" />
      <path d="M4 14l8 6M60 14l-8 6" stroke="#4e8a2a" strokeWidth="4" strokeLinecap="round" />
    </>,
  },
  horn: {
    defs: (g) => metal(g('m'), '#fff6e0', '#d8c098', '#6a5030'),
    draw: (g) => <>
      <path d="M14 54c-4-20 6-40 36-46-14 10-18 22-16 38z" fill={`url(#${g('m')})`} stroke="#3a2a14" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M18 46l14-4M20 36l14-6M26 26l12-8" stroke="#6a5030" strokeWidth="2" />
    </>,
  },
  gel: {
    defs: (g) => <radialGradient id={g('j')} cx=".35" cy=".3"><stop offset="0" stopColor="#eaffd0" /><stop offset=".5" stopColor="#7ed048" /><stop offset="1" stopColor="#2a6a14" /></radialGradient>,
    draw: (g) => <>
      <path d="M32 8c10 14 20 22 20 32a20 20 0 0 1-40 0c0-10 10-18 20-32z" fill={`url(#${g('j')})`} stroke="#1a4a0a" strokeWidth="2.4" />
      <ellipse cx="25" cy="36" rx="4" ry="6" fill="#fff" opacity=".7" />
    </>,
  },
  feather: {
    defs: (g) => metal(g('m'), '#ffe0a0', '#ff8a30', '#a03008'),
    draw: (g) => <>
      <path d="M50 8C28 12 14 30 14 50l6-4c4-10 10-14 18-18-6 0-10 2-14 6 4-12 14-18 26-26z" fill={`url(#${g('m')})`} stroke="#5a1a04" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M12 56l14-20" stroke="#5a1a04" strokeWidth="2.5" strokeLinecap="round" />
    </>,
  },
  fang: {
    defs: (g) => metal(g('m'), '#ffffff', '#e8e0cc', '#9a8e74'),
    draw: (g) => <>
      <path d="M18 10h28c0 18-6 36-14 46-8-10-14-28-14-46z" fill={`url(#${g('m')})`} stroke="#4a4030" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M18 10h28v6H18z" fill="#c87a7a" stroke="#4a4030" strokeWidth="2" />
    </>,
  },
  crystal: {
    defs: (g) => <linearGradient id={g('j')} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe6ff" /><stop offset=".5" stopColor="#b060ff" /><stop offset="1" stopColor="#3a0a7a" /></linearGradient>,
    draw: (g) => <>
      <path d="M32 4l12 16-4 34-8 6-8-6-4-34z" fill={`url(#${g('j')})`} stroke="#22064a" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M32 4v56M20 20h24" stroke="#f0d8ff" strokeWidth="1.5" opacity=".7" />
      <path d="M14 40l6-10 4 14-4 6zM50 40l-6-10-4 14 4 6z" fill={`url(#${g('j')})`} stroke="#22064a" strokeWidth="2" />
    </>,
  },
  coins: {
    defs: (g) => metal(g('m'), '#fff2b0', '#e8b030', '#8a5a08'),
    draw: (g) => <>
      <ellipse cx="26" cy="44" rx="16" ry="7" fill={`url(#${g('m')})`} stroke="#5a3a04" strokeWidth="2.2" />
      <ellipse cx="26" cy="38" rx="16" ry="7" fill={`url(#${g('m')})`} stroke="#5a3a04" strokeWidth="2.2" />
      <ellipse cx="38" cy="28" rx="16" ry="7" fill={`url(#${g('m')})`} stroke="#5a3a04" strokeWidth="2.2" />
      <ellipse cx="38" cy="22" rx="16" ry="7" fill={`url(#${g('m')})`} stroke="#5a3a04" strokeWidth="2.2" />
      <path d="M33 22h10" stroke="#5a3a04" strokeWidth="2" />
    </>,
  },
  book: {
    defs: (g) => metal(g('m'), '#6aa0ff', '#2a4aa8', '#101a4a'),
    draw: (g) => <>
      <path d="M12 12h30a8 8 0 0 1 8 8v34H20a8 8 0 0 1-8-8z" fill={`url(#${g('m')})`} stroke="#0a1030" strokeWidth="2.4" />
      <path d="M20 46h30v8H20a4 4 0 0 1 0-8z" fill="#f6ecd0" stroke="#0a1030" strokeWidth="2" />
      <path d="M31 20l3 6 7 1-5 4 1 7-6-3-6 3 1-7-5-4 7-1z" fill="#ffd860" />
    </>,
  },
  spore_dust: {
    defs: (g) => <>
      <radialGradient id={g('a')} cx=".5" cy=".5"><stop offset="0" stopColor="#b8ffea" stopOpacity=".85" /><stop offset="1" stopColor="#2ad49c" stopOpacity="0" /></radialGradient>
      <linearGradient id={g('c')} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8cffdf" /><stop offset=".55" stopColor="#26b888" /><stop offset="1" stopColor="#0f5c4a" /></linearGradient>
      <linearGradient id={g('s')} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#eef7e8" /><stop offset="1" stopColor="#a9c7a8" /></linearGradient>
    </>,
    draw: (g) => <>
      <circle cx="32" cy="30" r="24" fill={`url(#${g('a')})`} />
      <path d="M26 36h12l2 17c-4 3-12 3-16 0z" fill={`url(#${g('s')})`} stroke="#143a2e" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M12 36c0-13 9-22 20-22s20 9 20 22c-6 4-34 4-40 0z" fill={`url(#${g('c')})`} stroke="#0e362c" strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="24" cy="24" r="3" fill="#e6fff7" /><circle cx="37" cy="21" r="2.5" fill="#e6fff7" /><circle cx="42" cy="30" r="2.2" fill="#c8fff0" />
      <circle cx="14" cy="18" r="2.2" fill="#b4ffea" /><circle cx="50" cy="16" r="2.6" fill="#d8fff6" /><circle cx="52" cy="44" r="2" fill="#8cffdf" /><circle cx="13" cy="45" r="1.8" fill="#a8ffe6" />
    </>,
  },
  bee_stinger: {
    defs: (g) => <>
      <linearGradient id={g('b')} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff09c" /><stop offset=".5" stopColor="#e59b24" /><stop offset="1" stopColor="#5a2e08" /></linearGradient>
      <linearGradient id={g('t')} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f3d8ff" /><stop offset=".55" stopColor="#9b54e8" /><stop offset="1" stopColor="#3c146e" /></linearGradient>
    </>,
    draw: (g) => <>
      <path d="M48 10c6 6 4 16-4 24L20 52c-2 2-6 4-10 4 0-4 2-8 4-10L32 22c8-8 10-18 16-12z" fill={`url(#${g('b')})`} stroke="#2d1706" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M35 19l9 9M29 25l9 9M23 32l7 7" stroke="#2d1706" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M22 41l-12 15 15-12z" fill={`url(#${g('t')})`} stroke="#2b0c4d" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 40l4-4 1-5M24 52l4-1 4-4" stroke="#e4b8ff" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="16" cy="24" r="2.2" fill="#ffe680" /><circle cx="46" cy="44" r="2" fill="#d89eff" />
    </>,
  },
  thorn_vine: {
    defs: (g) => <>
      <linearGradient id={g('v')} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8ce868" /><stop offset=".55" stopColor="#2f8a3c" /><stop offset="1" stopColor="#123d1b" /></linearGradient>
      <linearGradient id={g('l')} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#d8ff9e" /><stop offset="1" stopColor="#3ca84a" /></linearGradient>
    </>,
    draw: (g) => <>
      <path d="M16 48c-8-10-6-26 6-33 11-6 25-2 28 9 3 10-4 21-15 23-8 1-15-4-15-11 0-6 5-10 11-10 5 0 8 3 8 7" fill="none" stroke="#102e15" strokeWidth="10" strokeLinecap="round" />
      <path d="M16 48c-8-10-6-26 6-33 11-6 25-2 28 9 3 10-4 21-15 23-8 1-15-4-15-11 0-6 5-10 11-10 5 0 8 3 8 7" fill="none" stroke={`url(#${g('v')})`} strokeWidth="5.5" strokeLinecap="round" />
      <path d="M14 23l-7-3 5 8zM33 11l3-7 4 7zM52 24l7-2-5 7zM42 46l5 6-8-2zM20 49l-6 5 2-8z" fill="#c94a5a" stroke="#3b0e16" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M40 31c4-5 10-6 13-3-1 5-6 9-12 8z" fill={`url(#${g('l')})`} stroke="#143a1a" strokeWidth="1.8" strokeLinejoin="round" />
    </>,
  },
  fairy_petal: {
    defs: (g) => <>
      <radialGradient id={g('a')} cx=".5" cy=".45"><stop offset="0" stopColor="#ffd6f4" stopOpacity=".85" /><stop offset="1" stopColor="#e86ad0" stopOpacity="0" /></radialGradient>
      <linearGradient id={g('p')} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff0fb" /><stop offset=".45" stopColor="#ff94dc" /><stop offset="1" stopColor="#9e3cc4" /></linearGradient>
    </>,
    draw: (g) => <>
      <circle cx="32" cy="32" r="25" fill={`url(#${g('a')})`} />
      <path d="M32 8c14 6 22 20 18 34-3 10-10 14-18 14s-15-4-18-14C10 28 18 14 32 8z" fill={`url(#${g('p')})`} stroke="#57196e" strokeWidth="2.3" strokeLinejoin="round" />
      <path d="M32 14v40M32 28c-6-4-10-4-13-2M32 28c6-4 10-4 13-2M32 39c-5-3-8-2-11 0M32 39c5-3 8-2 11 0" stroke="#ffe79e" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity=".9" />
      <path d="M15 16l2 4 4 2-4 2-2 4-2-4-4-2 4-2zM50 42l1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5 3-1.5z" fill="#fff4b8" />
    </>,
  },
};

const GEM_COLORS: Record<string, [string, string, string]> = {
  gem_red: ['#ffd0d0', '#e8283a', '#5a0610'],
  gem_green: ['#d8ffe0', '#28c050', '#064a18'],
  gem_blue: ['#d0e8ff', '#2878e8', '#06205a'],
  gem_yellow: ['#fff8d0', '#f0c020', '#6a4a04'],
};

/** Tập tên biểu tượng SVG hợp lệ cho `icon: "svg:<tên>"` trong dữ liệu vật phẩm. */
export const ITEM_GLYPH_NAMES = new Set([...Object.keys(ITEM_GLYPHS), ...Object.keys(GEM_COLORS)]);

export function ItemGlyph({ name, size = 48 }: { name: string; size?: number }) {
  const uid = useId().replace(/:/g, '');
  const g = (n: string) => `${uid}${n}`;
  if (GEM_COLORS[name]) {
    const [a, b, c] = GEM_COLORS[name];
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden>
        <defs><linearGradient id={g('j')} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset=".5" stopColor={b} /><stop offset="1" stopColor={c} /></linearGradient></defs>
        <path d="M18 10h28l12 16-26 32L6 26z" fill={`url(#${g('j')})`} stroke={c} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M6 26h52M18 10l6 16 8 32 8-32 6-16M24 26l8-16 8 16" stroke="#fff" strokeWidth="1.3" fill="none" opacity=".6" />
      </svg>
    );
  }
  const glyph = ITEM_GLYPHS[name];
  if (!glyph) return <svg viewBox="0 0 64 64" width={size} height={size}><circle cx="32" cy="32" r="20" fill="#555" /><text x="32" y="40" textAnchor="middle" fontSize="22" fill="#fff">?</text></svg>;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden>
      <defs>{glyph.defs(g)}</defs>
      {glyph.draw(g)}
    </svg>
  );
}

/** Ảnh thu nhỏ 3D (asset:/species:/hero:) — tự cập nhật khi render xong. */
export function useThumb(key: string) {
  return useSyncExternalStore(onThumbnail, () => (key ? thumbnail(key) : null));
}

export function ItemIcon({ itemId, size = 48 }: { itemId: string; size?: number }) {
  const def = DB.items.find(itemId);
  const icon = def?.icon ?? 'svg:?';
  const [kind, name] = icon.split(':');
  const thumb = useThumb(kind === 'asset' ? `asset:${name}` : '');
  if (kind === 'asset') return thumb ? <img src={thumb} width={size} height={size} alt="" draggable={false} /> : <span className="icon-wait" style={{ width: size, height: size }} />;
  return <ItemGlyph name={name} size={size} />;
}

export function qualityColor(itemOrQuality: string) {
  const q = (DB.items.find(itemOrQuality)?.quality ?? itemOrQuality) as keyof typeof QUALITY_INFO;
  return QUALITY_INFO[q]?.color ?? '#ccc';
}

// ------------------------------------------------------------------ Icon giao diện
const UI: Record<string, ReactNode> = {
  character: <><circle cx="32" cy="20" r="10" /><path d="M14 56c0-12 8-20 18-20s18 8 18 20z" /><path d="M24 16l8-8 8 8" fill="none" strokeWidth="3" /></>,
  bag: <><path d="M14 24h36l-4 32H18z" /><path d="M24 24v-6a8 8 0 0 1 16 0v6" fill="none" strokeWidth="4" /><path d="M26 36h12" strokeWidth="3" /></>,
  pets: <><ellipse cx="32" cy="42" rx="12" ry="10" /><circle cx="18" cy="28" r="5" /><circle cx="46" cy="28" r="5" /><circle cx="26" cy="18" r="5" /><circle cx="38" cy="18" r="5" /></>,
  album: <><path d="M12 10h34l6 6v38H12z" /><path d="M22 30c4-8 8-2 10-8 2 6 6 0 10 8-2 8-6 12-10 14-4-2-8-6-10-14z" fill="#1a1020" stroke="none" /></>,
  formation: <><rect x="10" y="10" width="12" height="12" rx="2" /><rect x="26" y="10" width="12" height="12" rx="2" opacity=".5" /><rect x="42" y="10" width="12" height="12" rx="2" /><rect x="10" y="26" width="12" height="12" rx="2" opacity=".5" /><rect x="26" y="26" width="12" height="12" rx="2" /><rect x="42" y="26" width="12" height="12" rx="2" opacity=".5" /><rect x="10" y="42" width="12" height="12" rx="2" /><rect x="26" y="42" width="12" height="12" rx="2" opacity=".5" /><rect x="42" y="42" width="12" height="12" rx="2" /></>,
  skills: <><path d="M12 12h18a4 4 0 0 1 4 4v38a4 4 0 0 0-4-4H12z" /><path d="M52 12H38a4 4 0 0 0-4 4v38a4 4 0 0 1 4-4h14z" /><path d="M20 22l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" fill="#1a1020" stroke="none" /></>,
  emblem: <><path d="M32 4l24 14v28L32 60 8 46V18z" /><path d="M20 38c6-2 8-10 12-18 4 8 6 16 12 18-6 0-8 4-12 8-4-4-6-8-12-8z" fill="#1a1020" stroke="none" /></>,
  mount: <><path d="M16 50V30a16 16 0 0 1 32 0v20h-8V30a8 8 0 0 0-16 0v20z" /><circle cx="20" cy="42" r="2" fill="#1a1020" stroke="none" /><circle cx="44" cy="42" r="2" fill="#1a1020" stroke="none" /></>,
  map: <><path d="M8 14l14-6 20 6 14-6v42l-14 6-20-6-14 6z" /><path d="M22 8v42M42 14v42" stroke="#1a1020" strokeWidth="2" /><path d="M28 28l4 4 6-8" fill="none" stroke="#c0302a" strokeWidth="3" /></>,
  quests: <><rect x="14" y="10" width="36" height="44" rx="4" /><path d="M32 20v14" stroke="#1a1020" strokeWidth="5" strokeLinecap="round" /><circle cx="32" cy="43" r="3" fill="#1a1020" stroke="none" /></>,
  settings: <><path d="M28 6h8l2 8 6 3 7-4 6 6-4 7 3 6 8 2v8l-8 2-3 6 4 7-6 6-7-4-6 3-2 8h-8l-2-8-6-3-7 4-6-6 4-7-3-6-8-2v-8l8-2 3-6-4-7 6-6 7 4 6-3z" /><circle cx="32" cy="32" r="8" fill="#1a1020" stroke="none" /></>,
  achievements: <><path d="M18 8h28v14a14 14 0 0 1-28 0z" /><path d="M18 12H8c0 10 6 14 12 14M46 12h10c0 10-6 14-12 14" fill="none" strokeWidth="3" /><path d="M28 36h8v10h-8zM20 48h24v8H20z" /></>,
  shop: <><path d="M10 24l4-12h36l4 12z" /><path d="M14 24h36v30H14z" /><rect x="26" y="34" width="12" height="20" fill="#1a1020" stroke="none" /></>,
  forge: <><path d="M10 22h34c4 0 10 2 12 8H44v6c0 4-4 6-8 6h-4l4 12H18l4-12h-2c-4 0-6-4-6-8v-4h-4z" /></>,
  storage: <><path d="M10 26a22 14 0 0 1 44 0v26H10z" /><path d="M10 30h44" stroke="#1a1020" strokeWidth="3" /><rect x="28" y="28" width="8" height="10" rx="2" fill="#1a1020" stroke="none" /></>,
  farm: <><path d="M8 30L32 10l24 20v26H8z" /><path d="M24 56V38h16v18" fill="#1a1020" stroke="none" /></>,
  fashion: <><path d="M32 10a6 6 0 1 1 6 6l-6 6-24 16v6h48v-6L32 22" fill="none" strokeWidth="4" /></>,
  guild: <><path d="M16 6v52" strokeWidth="4" /><path d="M18 8h34l-8 12 8 12H18z" /></>,
  arena: <><path d="M12 8l26 26-4 4L8 12V8zM52 8L26 34l4 4 26-26V8z" /><path d="M16 44l8 8-4 4-8-8zM48 44l-8 8 4 4 8-8z" /></>,
  interact: <><path d="M24 30V12a4 4 0 0 1 8 0v14-4a4 4 0 0 1 8 0v4a4 4 0 0 1 8 0v14c0 10-6 16-14 16h-4c-6 0-10-4-14-10l-6-10a4 4 0 0 1 6-4l8 8z" /></>,
  camera: <><path d="M8 20h12l4-6h16l4 6h12v32H8z" /><circle cx="32" cy="35" r="10" fill="#1a1020" stroke="none" /><path d="M32 29v6l4 3" stroke="currentColor" strokeWidth="2" fill="none" /></>,
  auto: <><path d="M32 8a24 24 0 1 0 22 14" fill="none" strokeWidth="6" /><path d="M56 8v16H40z" /></>,
  skip: <><path d="M10 12l20 20-20 20zM32 12l20 20-20 20z" /></>,
  home: <><path d="M6 30L32 8l26 22h-8v26H38V40H26v16H14V30z" /></>,
  close: <><path d="M14 14l36 36M50 14L14 50" strokeWidth="7" strokeLinecap="round" /></>,
  path: <><circle cx="14" cy="50" r="6" /><path d="M14 44c0-14 36-8 36-26" fill="none" strokeWidth="4" strokeDasharray="5 5" /><path d="M42 6l16 10-16 10z" /></>,
  gold: <><circle cx="32" cy="32" r="22" /><circle cx="32" cy="32" r="15" fill="none" stroke="#8a5a08" strokeWidth="3" /></>,
  dev: <><path d="M22 16L8 32l14 16M42 16l14 16-14 16" fill="none" strokeWidth="6" strokeLinecap="round" /><path d="M36 10L28 54" strokeWidth="5" /></>,
};

export function UiIcon({ name, size = 28, color = 'currentColor' }: { name: string; size?: number; color?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} fill={color} stroke={color} strokeWidth="0" strokeLinejoin="round" aria-hidden>
      {UI[name] ?? UI.quests}
    </svg>
  );
}
