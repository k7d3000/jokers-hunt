'use client';

type RuneToken = {
 key: string;
 kind: 'word' | 'digit';
 id: string;
};

const WORD_SIGILS = new Set(['STAFF', 'PARKING', 'NUMBER', 'SECURITY', 'OFFICE', 'UNDER', 'PLANT']);
const DIGITS = new Set(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);

export function parseElderglyph(question: string | null | undefined): {
 prompt: string;
 tokens: RuneToken[];
} | null {
 if (!question) return null;
 const match = question.match(/\[ELDERGLYPH:([^\]]+)\]/i);
 if (!match) return null;
 const raw = match[1].trim().toUpperCase();
 const parts = raw.split(/[\s,]+/).filter(Boolean);
 const tokens: RuneToken[] = [];
 let idx = 0;
 for (const part of parts) {
  if (WORD_SIGILS.has(part)) {
   tokens.push({ key: `${part}-${idx++}`, kind: 'word', id: part });
  } else if (/^\d+$/.test(part)) {
   for (const ch of part) {
    if (DIGITS.has(ch)) {
     tokens.push({ key: `${ch}-${idx++}`, kind: 'digit', id: ch });
    }
   }
  }
 }
 if (tokens.length === 0) return null;
 const prompt = question.replace(match[0], '').trim();
 return { prompt, tokens };
}

function WordSigilSvg({ id }: { id: string }) {
 return (
  <svg viewBox="0 0 64 64" className="elderglyph-svg" aria-hidden="true">
   <rect
    x="5.5"
    y="5.5"
    width="53"
    height="53"
    rx="11"
    fill="none"
    stroke="#131d2a"
    strokeWidth="3.2"
   />
   <circle cx="49" cy="15" r="2.8" fill="#cf5a83" />
   <g
    fill="none"
    stroke="#131d2a"
    strokeWidth="3.2"
    strokeLinecap="round"
    strokeLinejoin="round"
   >
    {id === 'STAFF' && (
     <>
      <path d="M32 16 L45 32 L32 48 L19 32 Z" />
      <path d="M19 32 H45" />
      <circle cx="32" cy="25.5" r="2.2" fill="#131d2a" stroke="none" />
     </>
    )}
    {id === 'PARKING' && (
     <>
      <path d="M20 45 V21 H44 V45" />
      <path d="M27 45 V28" />
      <path d="M37 45 V28" />
      <circle cx="32" cy="27.5" r="2.4" fill="#131d2a" stroke="none" />
     </>
    )}
    {id === 'NUMBER' && (
     <>
      <path d="M26 19 V45" />
      <path d="M38 19 V45" />
      <path d="M19 26 H45" />
      <path d="M19 38 H45" />
     </>
    )}
    {id === 'SECURITY' && (
     <>
      <path d="M20 20 H44 V34 L32 47 L20 34 Z" />
      <path d="M32 20 V47" />
      <circle cx="26" cy="29" r="2.2" fill="#131d2a" stroke="none" />
     </>
    )}
    {id === 'OFFICE' && (
     <>
      <rect x="19" y="21" width="26" height="22" />
      <path d="M19 28 H45" />
      <circle cx="26.5" cy="35.5" r="2.2" fill="#131d2a" stroke="none" />
      <circle cx="37.5" cy="35.5" r="2.2" fill="#131d2a" stroke="none" />
     </>
    )}
    {id === 'UNDER' && (
     <>
      <path d="M19 24 H45" />
      <path d="M24 31 L32 40 L40 31" />
      <circle cx="25.5" cy="42" r="2.1" fill="#131d2a" stroke="none" />
      <circle cx="38.5" cy="42" r="2.1" fill="#131d2a" stroke="none" />
     </>
    )}
    {id === 'PLANT' && (
     <>
      <path d="M23 34 H41 L38 46 H26 Z" />
      <path d="M32 34 V23" />
      <path d="M32 34 L22 25.5" />
      <path d="M32 34 L42 25.5" />
      <circle cx="32" cy="18.5" r="2.2" fill="#131d2a" stroke="none" />
     </>
    )}
   </g>
  </svg>
 );
}

function DigitRuneSvg({ id }: { id: string }) {
 return (
  <svg viewBox="0 0 64 64" className="elderglyph-svg" aria-hidden="true">
   <g
    fill="none"
    stroke="#131d2a"
    strokeWidth="3.4"
    strokeLinecap="round"
    strokeLinejoin="round"
   >
    {id === '0' && (
     <>
      <circle cx="32" cy="32" r="14" />
      <path d="M42 22 L22 42" />
     </>
    )}
    {id === '1' && (
     <>
      <path d="M20 46 H44" />
      <path d="M32 46 V24" />
      <circle cx="32" cy="18" r="2.8" fill="#131d2a" stroke="none" />
     </>
    )}
    {id === '2' && (
     <>
      <path d="M19 46 H45" />
      <path d="M24 46 V20" />
      <path d="M40 46 V20" />
      <circle cx="32" cy="31" r="2.8" fill="#131d2a" stroke="none" />
     </>
    )}
    {id === '3' && (
     <>
      <path d="M24 18 V46" />
      <path d="M32 18 V46" />
      <path d="M40 18 V46" />
      <path d="M18 32 H46" />
     </>
    )}
    {id === '4' && (
     <>
      <rect x="15" y="15" width="34" height="34" />
      <path d="M23 34 L32 24 L41 34" />
      <circle cx="32" cy="39.5" r="2.8" fill="#131d2a" stroke="none" />
     </>
    )}
    {id === '5' && <path d="M20 18 H44 L20 46 H44 Z" />}
    {id === '6' && (
     <>
      <path d="M32 17 L47 46 H17 Z" />
      <path d="M22 38 H42" />
      <circle cx="32" cy="31" r="2.5" fill="#131d2a" stroke="none" />
     </>
    )}
    {id === '7' && (
     <>
      <rect x="17" y="17" width="30" height="30" />
      <path d="M17 17 L47 47" />
      <circle cx="38" cy="26" r="2.5" fill="#131d2a" stroke="none" />
     </>
    )}
    {id === '8' && (
     <>
      <path d="M32 13 L43 23.5 L32 34 L21 23.5 Z" />
      <path d="M32 34 L43 44.5 L32 55 L21 44.5 Z" />
     </>
    )}
    {id === '9' && (
     <>
      <rect x="17" y="17" width="30" height="30" />
      <path d="M17 27 H47" />
      <path d="M32 27 V47" />
     </>
    )}
   </g>
  </svg>
 );
}

export function ElderglyphBoard({ tokens }: { tokens: RuneToken[] }) {
 return (
  <div className="elderglyph-board" aria-label="Ancient script symbols to decode">
   <div className="elderglyph-head">
    <span className="elderglyph-pill">✦ ELDERGLYPH SCRIPT</span>
   </div>
   <div className="elderglyph-grid" data-count={tokens.length}>
    {tokens.map((t, i) => (
     <div
      key={t.key}
      className={
       'elderglyph-tile ' +
       (t.kind === 'word'
        ? i % 2 === 0
          ? 'tile-word-gold'
          : 'tile-word-rose'
        : 'tile-digit')
      }
     >
      {t.kind === 'word' ? <WordSigilSvg id={t.id} /> : <DigitRuneSvg id={t.id} />}
     </div>
    ))}
   </div>
  </div>
 );
}
