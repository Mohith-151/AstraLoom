import React from 'react';
import {
  X,
  Compass,
  Sparkles,
  GitBranch,
  ArrowLeftRight,
  AlertTriangle,
  Heart,
} from 'lucide-react';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  const rules = [
    {
      icon: Sparkles,
      title: '1. Three Star Tiers',
      body: 'Every word starts at a Word Starting Star (largest). Each letter connects two Endpoint Stars (medium). The smallest in-between stars stay locked to each letter segment to identify the letter.',
    },
    {
      icon: ArrowLeftRight,
      title: '2. Fixed Orientation (Left or Right)',
      body: 'Whether a letter travels left-to-right or right-to-left, top always stays on top, bottom stays on bottom, left stays left, and right stays right. For example, B always points up, C always points down, and E always keeps its small star on top.',
    },
    {
      icon: AlertTriangle,
      title: '3. Avoid Strictly Vertical Lines',
      body: 'Never draw a letter straight up-and-down (90°), because "above" and "below" become impossible to tell apart. Tilt vertical-looking lines slightly left or right.',
    },
    {
      icon: Compass,
      title: '4. Clockwise Branching Rule',
      body: 'A single star node can branch out into multiple letter lines. When reading a constellation, multiple branches coming out of the same star are read in clockwise order.',
    },
    {
      icon: GitBranch,
      title: '5. Multiple Words & Repeated Letters',
      body: 'Each word in a full name gets its own large Starting Star, connected from the ending star of the previous word by a dashed line. Repeated letters (like LL) simply repeat the letter symbol sequentially.',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-indigo-400/25 bg-[#0B1021]/95 p-6 text-slate-100 shadow-[0_0_60px_rgba(99,102,241,0.22)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-amber-300/80">
              Celestial Codex
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold tracking-wide text-white">
              Astronymic Constellation Rules
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
            aria-label="Close rules"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-3.5">
          {rules.map((rule) => {
            const Icon = rule.icon;
            return (
              <div
                key={rule.title}
                className="flex gap-3.5 rounded-xl border border-white/10 bg-white/[0.03] p-4"
              >
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-300/25 bg-amber-300/10 text-amber-200">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{rule.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-300">{rule.body}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 rounded-xl border border-cyan-400/20 bg-cyan-400/5 px-4 py-3 text-xs text-cyan-200/90">
          <strong>Distinct I vs J:</strong> To keep all 26 symbols unique, <strong>I</strong> places its small star at bottom-center while <strong>J</strong> shifts its small star to bottom-left.
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-400/20 bg-indigo-500/[0.06] px-4 py-3 text-xs text-slate-300">
          <span className="flex items-center gap-1.5 font-medium text-amber-200">
            <Heart className="h-3.5 w-3.5 text-amber-300" />
            Credits
          </span>
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
            <a
              href="https://www.instagram.com/the_alchemy_book/"
              target="_blank"
              rel="noreferrer"
              className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-cyan-200 transition hover:border-cyan-300/40 hover:text-white"
            >
              IG: @the_alchemy_book
            </a>
            <a
              href="https://www.instagram.com/_mohith_151_/"
              target="_blank"
              rel="noreferrer"
              className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-amber-200 transition hover:border-amber-300/40 hover:text-white"
            >
              IG: @_mohith_151_
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
