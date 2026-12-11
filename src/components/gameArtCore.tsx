import type { ReactNode } from 'react';

/** Shared palette + primitives for the hand-drawn SVG game art system. */
export const ART_O = '#1E293B';

export type ArtFill = (name: string) => string;
export type ArtPiece = (fill: ArtFill) => ReactNode;

export function Hi({
  cx,
  cy,
  rx,
  ry,
  rot = -24,
  op = 0.5,
}: {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot?: number;
  op?: number;
}) {
  return (
    <ellipse
      cx={cx}
      cy={cy}
      rx={rx}
      ry={ry}
      transform={`rotate(${rot} ${cx} ${cy})`}
      fill="#FFFFFF"
      opacity={op}
      stroke="none"
    />
  );
}

export function Sh({ d, op = 0.16 }: { d: string; op?: number }) {
  return <path d={d} fill="#0F172A" opacity={op} stroke="none" />;
}

export function Spark({
  x,
  y,
  s = 7,
  color = '#F59E0B',
}: {
  x: number;
  y: number;
  s?: number;
  color?: string;
}) {
  const t = s * 0.22;
  return (
    <path
      d={`M${x} ${y - s} Q${x + t} ${y - t} ${x + s} ${y} Q${x + t} ${y + t} ${x} ${y + s} Q${x - t} ${y + t} ${x - s} ${y} Q${x - t} ${y - t} ${x} ${y - s} Z`}
      fill={color}
      stroke={ART_O}
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  );
}

export function starPoints(cx: number, cy: number, rOuter: number, rInner: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return pts.join(' ');
}

export function gearPoints(cx: number, cy: number, rOut: number, rIn: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? rOut : rIn;
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return pts.join(' ');
}

export function BookClosed({
  cover,
  dark,
  plate = '#FFF7E0',
  ribbon = '#EF4444',
  symbol,
}: {
  cover: string;
  dark: string;
  plate?: string;
  ribbon?: string | null;
  symbol?: ReactNode;
}) {
  return (
    <g>
      <rect x="15" y="9" width="35" height="46" rx="5" fill={cover} />
      <path d="M15 14 a5 5 0 0 1 5-5 h30 v46 H20 a5 5 0 0 1 -5-5 Z" fill="none" />
      <rect x="15" y="9" width="9" height="46" rx="4" fill={dark} opacity="0.55" stroke="none" />
      <rect x="44" y="12" width="4" height="40" fill="#FFF7E0" opacity="0.9" stroke="none" />
      <rect x="27" y="19" width="17" height="20" rx="3" fill={plate} strokeWidth="1.8" />
      {symbol ?? (
        <g strokeWidth="1.7" stroke="#92400E">
          <line x1="30" y1="25" x2="41" y2="25" />
          <line x1="30" y1="30" x2="41" y2="30" />
          <line x1="30" y1="35" x2="38" y2="35" />
        </g>
      )}
      {ribbon && (
        <path d="M40 39 L44 39 L44 56 L42 52 L40 56 Z" fill={ribbon} strokeWidth="1.6" />
      )}
      <Hi cx={30} cy={17} rx={8} ry={3} op={0.35} />
    </g>
  );
}

export function OpenBook({ cover, page = '#FFFDF4', lines = '#94A3B8' }: { cover: string; page?: string; lines?: string }) {
  return (
    <g>
      <path d="M32 18 C24 11, 13 11, 7 15 L7 48 C13 44, 24 44, 32 51 C40 44, 51 44, 57 48 L57 15 C51 11, 40 11, 32 18 Z" fill={cover} />
      <path d="M32 21 C25 15, 15 15, 10 18 L10 45 C15 42, 25 42, 32 47 C39 42, 49 42, 54 45 L54 18 C49 15, 39 15, 32 21 Z" fill={page} strokeWidth="1.8" />
      <line x1="32" y1="21" x2="32" y2="47" strokeWidth="1.8" />
      <g stroke={lines} strokeWidth="1.6" opacity="0.85">
        <path d="M13 24 Q20 21 28 24 M13 30 Q20 27 28 30 M13 36 Q20 33 28 36" fill="none" />
        <path d="M36 24 Q44 21 51 24 M36 30 Q44 27 51 30 M36 36 Q43 33 51 36" fill="none" />
      </g>
    </g>
  );
}

export function Pencil({
  x = 32,
  y = 32,
  rot = -30,
  body = '#F59E0B',
  len = 34,
}: {
  x?: number;
  y?: number;
  rot?: number;
  body?: string;
  len?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-len / 2} y="-4" width={len - 8} height="8" fill={body} />
      <rect x={len / 2 - 13} y="-4" width="5" height="8" fill="#CBD5E1" strokeWidth="1.4" />
      <rect x={len / 2 - 8} y="-4" width="5" height="8" fill="#F9A8D4" strokeWidth="1.4" />
      <polygon points={`${len / 2 - 3},-4 ${len / 2 + 7},0 ${len / 2 - 3},4`} fill="#FDE68A" />
      <polygon points={`${len / 2 + 2.5},-1.6 ${len / 2 + 7},0 ${len / 2 + 2.5},1.6`} fill={ART_O} stroke="none" />
      <line x1={-len / 2 + 3} y1="-1.5" x2={len / 2 - 14} y2="-1.5" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.7" />
    </g>
  );
}

export function Flask({ liquid, x = 32, y = 32, s = 1 }: { liquid: string; x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-6 -20 L6 -20 L6 -6 L16 14 a6 6 0 0 1 -5 9 H-22 a6 6 0 0 1 -5-9 L-6 -6 Z" fill="#E0F2FE" opacity="0.92" />
      <path d="M-11 4 L11 4 L16 14 a6 6 0 0 1 -5 9 H-22 a6 6 0 0 1 -5-9 Z" fill={liquid} stroke="none" opacity="0.95" />
      <rect x="-9" y="-24" width="18" height="6" rx="3" fill={liquid} />
      <circle cx="-8" cy="12" r="2.6" fill="#FFFFFF" opacity="0.8" stroke="none" />
      <circle cx="3" cy="16" r="1.9" fill="#FFFFFF" opacity="0.8" stroke="none" />
      <circle cx="-2" cy="8" r="1.5" fill="#FFFFFF" opacity="0.8" stroke="none" />
      <Hi cx={-8} cy={-2} rx={3} ry={9} rot={12} op={0.55} />
    </g>
  );
}

export function Can({
  body,
  band,
  symbol,
}: {
  body: string;
  band: string;
  symbol?: ReactNode;
}) {
  return (
    <g>
      <rect x="19" y="10" width="26" height="44" rx="6" fill={body} />
      <rect x="19" y="19" width="26" height="24" fill={band} stroke="none" opacity="0.95" />
      <ellipse cx="32" cy="12" rx="12" ry="3.5" fill="#CBD5E1" strokeWidth="1.6" />
      <path d="M28 12 L36 12" stroke="#64748B" strokeWidth="1.6" />
      {symbol ?? <circle cx="32" cy="31" r="6" fill="#FFFFFF" opacity="0.85" strokeWidth="1.6" />}
      <Hi cx={25} cy={24} rx={3} ry={13} rot={0} op={0.5} />
      <Sh d="M19 40 L45 40 L45 48 a6 6 0 0 1 -6 6 H25 a6 6 0 0 1 -6-6 Z" op={0.14} />
    </g>
  );
}

export function Bolt({ x = 32, y = 32, s = 1, color = '#FACC15' }: { x?: number; y?: number; s?: number; color?: string }) {
  return (
    <polygon
      points={`${x - 3 * s},${y - 12 * s} ${x + 8 * s},${y - 12 * s} ${x + 2 * s},${y - 1 * s} ${x + 9 * s},${y - 1 * s} ${x - 5 * s},${y + 13 * s} ${x - 1 * s},${y + 2 * s} ${x - 8 * s},${y + 2 * s}`}
      fill={color}
      strokeWidth={2 * s}
      strokeLinejoin="round"
    />
  );
}
