import { useId } from 'react';
import { ART_O } from './gameArtCore';
import type { ArtPiece } from './gameArtCore';
import { MANIFEST_A } from './gameArtManifestA';
import { MANIFEST_B } from './gameArtManifestB';
import { ENDINGS_ART } from './gameArtEndings';
import { EXTRAS_ART } from './gameArtExtras';

const ALL_ART: Record<string, ArtPiece> = {
  ...MANIFEST_A,
  ...MANIFEST_B,
  ...ENDINGS_ART,
  ...EXTRAS_ART,
};

/**
 * AI-generated raster artwork (ComfyUI pipeline) takes priority over the
 * vector pieces when present; the SVG art remains the fallback.
 */
const GENERATED_MODULES = import.meta.glob('../assets/generated/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const GENERATED_BY_ID: Record<string, string> = {};
for (const [path, url] of Object.entries(GENERATED_MODULES)) {
  const match = path.match(/\/([^/]+)\.png$/);
  if (match) GENERATED_BY_ID[match[1]] = url;
}

export function hasGameArt(id: string): boolean {
  return id in ALL_ART || id in GENERATED_BY_ID;
}

export function hasGeneratedArt(id: string): boolean {
  return id in GENERATED_BY_ID;
}

const GRADIENTS: Record<string, [string, string]> = {
  gold: ['#FDE68A', '#D97706'],
  silver: ['#F1F5F9', '#94A3B8'],
  red: ['#FCA5A5', '#DC2626'],
  orange: ['#FDBA74', '#EA580C'],
  yellow: ['#FEF08A', '#EAB308'],
  green: ['#86EFAC', '#16A34A'],
  teal: ['#5EEAD4', '#0D9488'],
  blue: ['#93C5FD', '#2563EB'],
  sky: ['#BAE6FD', '#38BDF8'],
  purple: ['#C4B5FD', '#7C3AED'],
  pink: ['#F9A8D4', '#EC4899'],
  brown: ['#D6A05A', '#92400E'],
  wood: ['#C98A4B', '#92511F'],
  cream: ['#FFFDF4', '#FDE68A'],
  dark: ['#475569', '#0F172A'],
  mint: ['#A7F3D0', '#059669'],
};

interface GameArtIconProps {
  id: string;
  className?: string;
}

/**
 * Artwork for a game asset id: AI-generated PNG when available, otherwise
 * the hand-drawn SVG piece (64x64 viewBox). Falls back to a friendly "?"
 * badge for unknown ids so the UI never breaks.
 */
export function GameArtIcon({ id, className }: GameArtIconProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const piece = ALL_ART[id];
  const fill = (name: string) => `url(#ga${uid}${name})`;

  const generatedUrl = GENERATED_BY_ID[id];
  if (generatedUrl) {
    return (
      <img
        src={generatedUrl}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={className}
        style={{ objectFit: 'contain' }}
      />
    );
  }

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <defs>
        {Object.entries(GRADIENTS).map(([name, [from, to]]) => (
          <linearGradient key={name} id={`ga${uid}${name}`} x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0%" stopColor={from} />
            <stop offset="100%" stopColor={to} />
          </linearGradient>
        ))}
      </defs>
      <g stroke={ART_O} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        {piece ? (
          piece(fill)
        ) : (
          <g>
            <circle cx="32" cy="32" r="20" fill="#E2E8F0" />
            <text x="32" y="41" textAnchor="middle" fontSize="24" fontWeight="900" fill="#475569" stroke="none" fontFamily="inherit">
              ?
            </text>
          </g>
        )}
      </g>
    </svg>
  );
}
