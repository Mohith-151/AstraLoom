import React from 'react';
import { X } from 'lucide-react';
import { ASTRONYMIC_ALPHABET, CONSONANT_CHARS, VOWEL_CHARS } from '../data/alphabet';
import { computeGlyphGeometry } from '../engine/constellation';
import { StarShape } from './StarShape';

interface AlphabetModalProps {
  open: boolean;
  onClose: () => void;
  onPickLetter?: (char: string) => void;
}

const GlyphPreview: React.FC<{ char: string }> = ({ char }) => {
  const spec = ASTRONYMIC_ALPHABET[char];
  const p1 = { x: 22, y: 38 };
  const p2 = { x: 118, y: 38 };
  const geom = computeGlyphGeometry(p1, p2, spec, 9, 9);

  return (
    <svg viewBox="0 0 140 76" className="h-14 w-full">
      {geom.baselines.map((line, i) => (
        <line
          key={`b-${i}`}
          x1={line.x1}
          y1={line.y1}
          x2={line.x2}
          y2={line.y2}
          stroke="#CBD5E1"
          strokeWidth={1.7}
          strokeLinecap="round"
        />
      ))}
      {geom.extraLines.map((line, i) => (
        <line
          key={`e-${i}`}
          x1={line.x1}
          y1={line.y1}
          x2={line.x2}
          y2={line.y2}
          stroke="#CBD5E1"
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      ))}
      {geom.slashLines.map((line, i) => (
        <line
          key={`s-${i}`}
          x1={line.x1}
          y1={line.y1}
          x2={line.x2}
          y2={line.y2}
          stroke="#FDE68A"
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      ))}
      <StarShape x={p1.x} y={p1.y} tier="endpoint" theme="sky" />
      <StarShape x={p2.x} y={p2.y} tier="endpoint" theme="sky" />
      {geom.smallStars.map((st, i) => (
        <StarShape key={i} x={st.x} y={st.y} tier="small" theme="sky" />
      ))}
    </svg>
  );
};

export const AlphabetModal: React.FC<AlphabetModalProps> = ({
  open,
  onClose,
  onPickLetter,
}) => {
  if (!open) return null;

  const renderCard = (char: string) => {
    const spec = ASTRONYMIC_ALPHABET[char];
    return (
      <button
        key={char}
        type="button"
        onClick={() => onPickLetter?.(char)}
        className="group flex flex-col items-center rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-left transition hover:border-amber-300/40 hover:bg-white/[0.07]"
        title={`Click to add ${char}`}
      >
        <div className="flex w-full items-center justify-between px-1">
          <span className="font-display text-base font-bold text-amber-200">{char}</span>
          <span className="text-[10px] text-slate-400 group-hover:text-slate-200">
            {spec.isVowel ? 'Vowel' : ''}
          </span>
        </div>
        <GlyphPreview char={char} />
        <span className="mt-0.5 text-center text-[11px] leading-tight text-slate-400">
          {spec.description}
        </span>
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-indigo-400/25 bg-[#0B1021]/95 p-6 text-slate-100 shadow-[0_0_70px_rgba(99,102,241,0.25)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-cyan-300/80">
              Star Glyph Reference
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold tracking-wide text-white">
              Astronymic Alphabet Key (A–Z)
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
            aria-label="Close alphabet key"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Framed Vowels box matching the reference sheet */}
        <div className="mt-5 rounded-xl border border-amber-300/35 bg-amber-300/[0.04] p-4">
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-amber-200/90">
            Vowels
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {VOWEL_CHARS.map(renderCard)}
          </div>
        </div>

        {/* Consonants */}
        <div className="mt-5">
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-slate-300/80">
            Consonants
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
            {CONSONANT_CHARS.map(renderCard)}
          </div>
        </div>
      </div>
    </div>
  );
};
