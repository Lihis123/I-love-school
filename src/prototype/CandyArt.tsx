interface CandyProps {
  variant: number;
  className?: string;
}

const OUTLINE = '#1E293B';

export function Candy({ variant, className }: CandyProps) {
  const v = ((variant % 6) + 6) % 6;

  if (v === 0) {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
        <g stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 32 4 22v20z" fill="#F9A8D4" />
          <path d="M50 32 60 22v20z" fill="#F9A8D4" />
          <circle cx="32" cy="32" r="17" fill="#F472B6" />
          <path d="M18 38a17 17 0 0 0 28 4a20 20 0 0 1 -28 -4Z" fill="#DB2777" opacity="0.45" stroke="none" />
          <path d="M25 25q7-6 14 0" fill="none" stroke="#FBCFE8" strokeWidth="3.5" />
          <ellipse cx="25" cy="24" rx="5" ry="3" fill="#FFFFFF" opacity="0.55" stroke="none" transform="rotate(-24 25 24)" />
          <path d="M18 28l-3 4M46 28l3 4" fill="none" stroke="#FBCFE8" strokeWidth="2.5" />
        </g>
      </svg>
    );
  }

  if (v === 1) {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
        <g stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="32" cy="32" r="18" fill="#FBBF24" />
          <path
            d="M20 27q10-9 20-1 7 7 0 13-9 6-16 0"
            fill="none"
            stroke="#FEF3C7"
            strokeWidth="4"
          />
          <circle cx="26" cy="23" r="2.6" fill="#FEF3C7" stroke="none" />
          <path d="M16 38a18 18 0 0 0 30 6a21 21 0 0 1 -30 -6Z" fill="#D97706" opacity="0.35" stroke="none" />
          <ellipse cx="24" cy="22" rx="6" ry="3.4" fill="#FFFFFF" opacity="0.5" stroke="none" transform="rotate(-22 24 22)" />
          <path d="M20 32q12 5 24 0M24 42q8 4 16 0" fill="none" stroke="#F59E0B" strokeWidth="2.4" opacity="0.8" />
        </g>
      </svg>
    );
  }

  if (v === 2) {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
        <g stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="32" cy="32" r="18" fill="#60A5FA" />
          <path
            d="M17 25q15 6 30 0M15 33q17 7 34 0M18 41q14 6 28 0"
            fill="none"
            stroke="#DBEAFE"
            strokeWidth="4"
          />
          <path d="M16 40a18 18 0 0 0 30 5a21 21 0 0 1 -30 -5Z" fill="#1D4ED8" opacity="0.4" stroke="none" />
          <ellipse cx="24" cy="22" rx="6" ry="3.2" fill="#FFFFFF" opacity="0.5" stroke="none" transform="rotate(-22 24 22)" />
        </g>
      </svg>
    );
  }

  if (v === 3) {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
        <g stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 35v24" strokeWidth="7" />
          <path d="M32 35v24" stroke="#FDE68A" strokeWidth="3" />
          <circle cx="32" cy="25" r="17" fill="#4ADE80" />
          <path
            d="M23 27a9 9 0 1 0 9-10 6 6 0 1 1-6 7"
            fill="none"
            stroke="#DCFCE7"
            strokeWidth="4"
          />
          <path d="M17 34a17 17 0 0 0 28 6a20 20 0 0 1 -28 -6Z" fill="#15803D" opacity="0.4" stroke="none" />
          <ellipse cx="25" cy="19" rx="5.4" ry="3" fill="#FFFFFF" opacity="0.55" stroke="none" transform="rotate(-22 25 19)" />
          <path d="M30 38 L31 56" stroke="#FFFFFF" strokeWidth="1.6" opacity="0.6" fill="none" />
        </g>
      </svg>
    );
  }

  if (v === 4) {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
        <g stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M32 49C15 37 14 21 24 18c5-1.5 8 4 8 4s3-5.5 8-4c10 3 9 19-8 31z"
            fill="#F87171"
          />
          <path d="M22 24q2-4 6-3" fill="none" stroke="#FECACA" strokeWidth="3.5" />
          <path d="M20 38c4 5 9 8 12 11c3-3 8-6 12-11c-6 2-18 2-24 0Z" fill="#DC2626" opacity="0.35" stroke="none" />
          <ellipse cx="25" cy="23" rx="4.6" ry="2.8" fill="#FFFFFF" opacity="0.55" stroke="none" transform="rotate(-20 25 23)" />
          <circle cx="38" cy="28" r="1.8" fill="#FFFFFF" opacity="0.75" stroke="none" />
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <g stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M32 10 38 24 52 26 41 36 44 50 32 43 20 50 23 36 12 26 26 24z"
          fill="#FB923C"
        />
        <path d="M28 22q4-3 8 0" fill="none" stroke="#FFEDD5" strokeWidth="3" />
        <path d="M32 26 L32 43 M24 30 L32 43 M40 30 L32 43" stroke="#EA580C" strokeWidth="1.8" opacity="0.55" fill="none" />
        <ellipse cx="27" cy="21" rx="4.4" ry="2.6" fill="#FFFFFF" opacity="0.55" stroke="none" transform="rotate(-20 27 21)" />
      </g>
    </svg>
  );
}

export type MonsterMood = 'idle' | 'happy' | 'sad';

export function MonsterFace({ mood }: { mood: MonsterMood }) {
  const eyeLeft = mood === 'happy' ? 'M58 32q14-14 28 0' : null;
  const eyeRight = mood === 'happy' ? 'M114 32q14-14 28 0' : null;

  return (
    <svg viewBox="0 0 200 76" className="monster-face" aria-hidden="true" focusable="false">
      <g stroke={OUTLINE} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M48 20 40 4M152 20l8-16" fill="none" />
        <circle cx="40" cy="4" r="5" fill="#FDE68A" />
        <circle cx="160" cy="4" r="5" fill="#FDE68A" />

        {mood === 'happy' ? (
          <>
            <path d={eyeLeft ?? ''} fill="none" strokeWidth="5" />
            <path d={eyeRight ?? ''} fill="none" strokeWidth="5" />
          </>
        ) : (
          <>
            <ellipse cx="70" cy="31" rx="15" ry="17" fill="#FFFFFF" />
            <ellipse cx="130" cy="31" rx="15" ry="17" fill="#FFFFFF" />
            <circle cx={mood === 'sad' ? 66 : 70} cy="33" r="6" fill={OUTLINE} stroke="none" />
            <circle cx={mood === 'sad' ? 126 : 130} cy="33" r="6" fill={OUTLINE} stroke="none" />
            {mood === 'sad' && (
              <path d="M54 12q14-8 28-2M118 10q14-6 28 2" fill="none" strokeWidth="4" />
            )}
          </>
        )}

        {mood === 'happy' ? (
          <>
            <path d="M78 46q22 24 44 0z" fill="#6D28D9" />
            <path d="M94 58q6-7 12 0" fill="#F472B6" stroke="none" />
          </>
        ) : mood === 'sad' ? (
          <path d="M82 58q18-13 36 0" fill="none" strokeWidth="4.5" />
        ) : (
          <path d="M82 48q18 14 36 0" fill="none" strokeWidth="4.5" />
        )}

        {mood === 'sad' && (
          <path d="M170 40q-7 10 0 14 7-4 0-14z" fill="#60A5FA" />
        )}
        {/* Cheek blush + horn shine */}
        <ellipse cx="52" cy="44" rx="9" ry="5" fill="#F9A8D4" opacity="0.55" stroke="none" />
        <ellipse cx="148" cy="44" rx="9" ry="5" fill="#F9A8D4" opacity="0.55" stroke="none" />
        <path d="M38 2 l2 3 M158 0 l2 3" stroke="#FEF3C7" strokeWidth="2" opacity="0.8" fill="none" />
      </g>
    </svg>
  );
}

export function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path
        d="M32 7 40 24 59 27 45 40 48 59 32 50 16 59 19 40 5 27 24 24z"
        fill={filled ? '#FBBF24' : '#F1F5F9'}
        stroke={OUTLINE}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {filled && (
        <path d="M32 17 36 27 47 29 39 37 41 48 32 43 23 48 25 37 17 29 28 27z" fill="#FDE68A" />
      )}
      {filled && (
        <g>
          <path d="M32 17 L32 43 M17 29 L47 29" stroke="#D97706" strokeWidth="1.8" opacity="0.55" fill="none" />
          <ellipse cx="26" cy="22" rx="5" ry="2.8" fill="#FFFFFF" opacity="0.6" stroke="none" transform="rotate(-22 26 22)" />
        </g>
      )}
      {!filled && (
        <path d="M32 17 36 27 47 29 39 37 41 48 32 43 23 48 25 37 17 29 28 27z" fill="none" stroke="#CBD5E1" strokeWidth="2" strokeDasharray="4 3" strokeLinejoin="round" />
      )}
    </svg>
  );
}
