import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Download,
  Eye,
  EyeOff,
  GitBranch,
  Maximize2,
  RotateCcw,
  Shuffle,
  Sparkles,
  ZoomIn,
  ZoomOut,
  AlertTriangle,
  ArrowUpLeft,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowDownRight,
  X,
} from 'lucide-react';
import { ASTRONYMIC_ALPHABET } from './data/alphabet';
import {
  buildConstellation,
  computeGlyphGeometry,
  ConstellationGraph,
  getConstellationBounds,
  LayoutStyle,
  moveStarInGraph,
  reparentEdgeInGraph,
} from './engine/constellation';
import { ConstellationSvg } from './components/ConstellationSvg';
import { SkyBackdrop } from './components/SkyBackdrop';
import { RulesModal } from './components/RulesModal';
import { AlphabetModal } from './components/AlphabetModal';
import { PrintExportModal } from './components/PrintExportModal';

interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function App() {
  const [text, setText] = useState('HELLO');
  const [layoutStyle, setLayoutStyle] = useState<LayoutStyle>('celestial');
  const [seed, setSeed] = useState(1);

  const [graph, setGraph] = useState<ConstellationGraph>(() =>
    buildConstellation('HELLO', 'celestial', 1)
  );

  const [canvasSize, setCanvasSize] = useState({ width: 1280, height: 720 });
  const [viewBox, setViewBox] = useState<ViewBox>({ x: -80, y: 20, w: 1020, h: 574 });
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [selectedStarId, setSelectedStarId] = useState<string | null>(null);
  const [branchingEdgeId, setBranchingEdgeId] = useState<string | null>(null);
  const [showLetterHints, setShowLetterHints] = useState(false);

  const [rulesOpen, setRulesOpen] = useState(false);
  const [alphabetOpen, setAlphabetOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  const mainRef = useRef<HTMLElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragStateRef = useRef<
    | { type: 'star'; starId: string }
    | { type: 'pan'; startClientX: number; startClientY: number; startVb: ViewBox }
    | null
  >(null);

  /**
   * Computes a viewBox that always matches the full-screen canvas aspect ratio.
   * - Short words stay comfortably sized inside the full sky.
   * - Long words expand the viewBox proportionally so the constellation shrinks
   *   smoothly to fit while the sky remains 100% full-screen.
   */
  const fitToConstellation = useCallback(
    (targetGraph: ConstellationGraph, sizeOverride?: { width: number; height: number }) => {
      const sz = sizeOverride ?? canvasSize;
      const aspect = sz.height > 0 ? sz.width / sz.height : 16 / 9;

      if (targetGraph.nodes.length === 0) {
        const h = 560;
        const w = h * aspect;
        setViewBox({ x: 400 - w / 2, y: 300 - h / 2, w, h });
        return;
      }

      const b = getConstellationBounds(targetGraph);
      const minW = 760;
      const minH = 440;
      const targetW = Math.max(minW, b.width * 1.18);
      const targetH = Math.max(minH, b.height * 1.24);

      let w = targetW;
      let h = targetH;
      if (w / h < aspect) {
        w = h * aspect;
      } else {
        h = w / aspect;
      }

      const cx = (b.minX + b.maxX) / 2;
      const cy = (b.minY + b.maxY) / 2;

      setViewBox({
        x: cx - w / 2,
        y: cy - h / 2,
        w,
        h,
      });
    },
    [canvasSize]
  );

  // Track full-screen canvas size and keep viewBox aspect-matched
  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nextSize = { width: rect.width, height: rect.height };
        setCanvasSize(nextSize);
        setViewBox((prev) => {
          const aspect = nextSize.width / nextSize.height;
          const cx = prev.x + prev.w / 2;
          const nw = prev.h * aspect;
          return { x: cx - nw / 2, y: prev.y, w: nw, h: prev.h };
        });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Initial fit on mount
  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      fitToConstellation(graph, { width: rect.width, height: rect.height });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const regenerateGraph = useCallback(
    (nextText: string, nextStyle: LayoutStyle, nextSeed: number) => {
      const next = buildConstellation(nextText, nextStyle, nextSeed);
      setGraph(next);
      setSelectedEdgeId(null);
      setSelectedStarId(null);
      setBranchingEdgeId(null);
      fitToConstellation(next);
    },
    [fitToConstellation]
  );

  const handleTextChange = (val: string) => {
    setText(val);
    regenerateGraph(val, layoutStyle, seed);
  };

  const handleStyleChange = (style: LayoutStyle) => {
    setLayoutStyle(style);
    regenerateGraph(text, style, seed);
  };

  const handleShuffle = () => {
    const nextSeed = seed + 1;
    setSeed(nextSeed);
    regenerateGraph(text, layoutStyle, nextSeed);
  };

  const handleResetLayout = () => {
    regenerateGraph(text, layoutStyle, seed);
  };

  // Convert client pointer coordinates to SVG world coordinates
  const clientToSvg = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return { x: 0, y: 0 };
      const rect = svg.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };

      const scale = Math.min(rect.width / viewBox.w, rect.height / viewBox.h);
      const renderedW = viewBox.w * scale;
      const renderedH = viewBox.h * scale;
      const offsetX = (rect.width - renderedW) / 2;
      const offsetY = (rect.height - renderedH) / 2;

      return {
        x: viewBox.x + (clientX - rect.left - offsetX) / scale,
        y: viewBox.y + (clientY - rect.top - offsetY) / scale,
      };
    },
    [viewBox]
  );

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const drag = dragStateRef.current;
      if (!drag) return;

      if (drag.type === 'star') {
        const pt = clientToSvg(e.clientX, e.clientY);
        setGraph((prev) => moveStarInGraph(prev, drag.starId, pt.x, pt.y));
      } else if (drag.type === 'pan') {
        const svg = svgRef.current;
        if (!svg) return;
        const rect = svg.getBoundingClientRect();
        const scale = Math.min(
          rect.width / drag.startVb.w,
          rect.height / drag.startVb.h
        );
        if (scale <= 0) return;
        const dx = (e.clientX - drag.startClientX) / scale;
        const dy = (e.clientY - drag.startClientY) / scale;
        setViewBox({
          ...drag.startVb,
          x: drag.startVb.x - dx,
          y: drag.startVb.y - dy,
        });
      }
    };

    const onPointerUp = () => {
      dragStateRef.current = null;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [clientToSvg]);

  const handleStarPointerDown = (
    starId: string,
    e: React.PointerEvent<SVGGElement>
  ) => {
    e.preventDefault();
    if (branchingEdgeId) {
      if (validBranchParentIds.has(starId)) {
        setGraph((prev) => reparentEdgeInGraph(prev, branchingEdgeId, starId));
        setBranchingEdgeId(null);
      }
      return;
    }
    dragStateRef.current = { type: 'star', starId };
    setSelectedStarId(starId);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (branchingEdgeId) {
      setBranchingEdgeId(null);
      return;
    }
    setSelectedEdgeId(null);
    setSelectedStarId(null);
    dragStateRef.current = {
      type: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startVb: viewBox,
    };
  };

  const handleZoom = (factor: number) => {
    setViewBox((vb) => {
      const aspect = canvasSize.height > 0 ? canvasSize.width / canvasSize.height : vb.w / vb.h;
      const nh = Math.max(220, Math.min(2800, vb.h * factor));
      const nw = nh * aspect;
      return {
        x: vb.x + (vb.w - nw) / 2,
        y: vb.y + (vb.h - nh) / 2,
        w: nw,
        h: nh,
      };
    });
  };

  const handleWheel = (e: React.WheelEvent<HTMLElement>) => {
    e.preventDefault();
    handleZoom(e.deltaY > 0 ? 1.1 : 0.9);
  };

  const validBranchParentIds = useMemo(() => {
    if (!branchingEdgeId) return new Set<string>();
    const edge = graph.edges.find((e) => e.id === branchingEdgeId);
    if (!edge) return new Set<string>();

    const sameWordEdges = graph.edges.filter(
      (e) => e.wordIndex === edge.wordIndex && e.id !== edge.id
    );
    const descendants = new Set<string>([edge.toId]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const e of sameWordEdges) {
        if (descendants.has(e.fromId) && !descendants.has(e.toId)) {
          descendants.add(e.toId);
          changed = true;
        }
      }
    }

    return new Set(
      graph.nodes
        .filter(
          (n) =>
            n.wordIndex === edge.wordIndex &&
            !descendants.has(n.id) &&
            n.id !== edge.fromId
        )
        .map((n) => n.id)
    );
  }, [branchingEdgeId, graph]);

  const handleStarClick = (starId: string) => {
    if (!branchingEdgeId) return;
    if (validBranchParentIds.has(starId)) {
      setGraph((prev) => reparentEdgeInGraph(prev, branchingEdgeId, starId));
      setBranchingEdgeId(null);
    }
  };

  const selectedEdge = useMemo(
    () => graph.edges.find((e) => e.id === selectedEdgeId) ?? null,
    [graph.edges, selectedEdgeId]
  );

  const nearVerticalCount = useMemo(() => {
    const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));
    let count = 0;
    for (const edge of graph.edges) {
      const p1 = nodeMap.get(edge.fromId);
      const p2 = nodeMap.get(edge.toId);
      const spec = ASTRONYMIC_ALPHABET[edge.char];
      if (!p1 || !p2 || !spec) continue;
      if (computeGlyphGeometry(p1, p2, spec).isNearVertical) count++;
    }
    return count;
  }, [graph]);

  const swingSelectedEdge = (angleDeg: number) => {
    if (!selectedEdge) return;
    const fromNode = graph.nodes.find((n) => n.id === selectedEdge.fromId);
    const toNode = graph.nodes.find((n) => n.id === selectedEdge.toId);
    if (!fromNode || !toNode) return;
    const currentLen = Math.max(
      95,
      Math.min(170, Math.hypot(toNode.x - fromNode.x, toNode.y - fromNode.y))
    );
    const rad = (angleDeg * Math.PI) / 180;
    setGraph((prev) =>
      moveStarInGraph(
        prev,
        toNode.id,
        Math.round(fromNode.x + Math.cos(rad) * currentLen),
        Math.round(fromNode.y + Math.sin(rad) * currentLen)
      )
    );
  };

  const branchParentCandidates = useMemo(() => {
    if (!selectedEdge) return [];
    const sameWordEdges = graph.edges.filter(
      (e) => e.wordIndex === selectedEdge.wordIndex && e.id !== selectedEdge.id
    );
    const descendants = new Set<string>([selectedEdge.toId]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const e of sameWordEdges) {
        if (descendants.has(e.fromId) && !descendants.has(e.toId)) {
          descendants.add(e.toId);
          changed = true;
        }
      }
    }
    return graph.nodes.filter(
      (n) => n.wordIndex === selectedEdge.wordIndex && !descendants.has(n.id)
    );
  }, [graph.edges, graph.nodes, selectedEdge]);

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#040611] text-slate-100">
      {/* Top Space-Tech Navigation Header */}
      <header className="z-20 shrink-0 flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 bg-[#070B19]/85 px-4 py-2.5 backdrop-blur-xl sm:gap-3 sm:px-6 sm:py-3">
        <div className="flex items-center gap-3">
          <img
            src={`${import.meta.env.BASE_URL}favicon.svg`}
            alt="AstraLoom star logo"
            className="h-10 w-10 rounded-xl shadow-[0_0_24px_rgba(251,191,36,0.22)]"
          />
          <div>
            <h1 className="font-display text-lg font-bold tracking-[0.14em] text-white sm:text-xl">
              ASTRALOOM
            </h1>
            <p className="text-[11px] text-slate-400">
              Weave your name into an Astronymic star constellation
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLetterHints((v) => !v)}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
              showLetterHints
                ? 'border-cyan-400/40 bg-cyan-400/15 text-cyan-200'
                : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08] hover:text-white'
            }`}
            title="Toggle letter badges on the constellation"
          >
            {showLetterHints ? (
              <Eye className="h-3.5 w-3.5" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">Letter Labels</span>
          </button>

          <button
            type="button"
            onClick={() => setAlphabetOpen(true)}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-indigo-400/40 hover:bg-white/[0.08]"
          >
            <BookOpen className="h-3.5 w-3.5 text-cyan-300" />
            Alphabet Key
          </button>

          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-amber-300/40 hover:bg-white/[0.08]"
          >
            <Compass className="h-3.5 w-3.5 text-amber-300" />
            Rules
          </button>

          <button
            type="button"
            onClick={() => setExportModalOpen(true)}
            disabled={graph.words.length === 0}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-300 via-amber-200 to-cyan-200 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.25)] transition hover:brightness-105 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Export PNG / SVG
          </button>
        </div>
      </header>

      {/* Control Bar: Name Input & Star Layout Controls */}
      <div className="z-10 shrink-0 flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 bg-[#090F24]/75 px-4 py-2 backdrop-blur-md sm:gap-3 sm:px-6 sm:py-2.5">
        <div className="flex min-w-[240px] max-w-xl flex-1 items-center gap-2.5">
          <label htmlFor="name-input" className="sr-only">
            Type a name or word
          </label>
          <div className="relative flex-1">
            <input
              id="name-input"
              type="text"
              value={text}
              onChange={(e) => handleTextChange(e.target.value)}
              placeholder="Type a name or words (e.g. ASTRA NOVA)..."
              maxLength={40}
              className="w-full rounded-xl border border-indigo-400/25 bg-[#050816]/90 px-4 py-2 text-sm font-medium tracking-wider text-white placeholder-slate-500 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20"
            />
            {text && (
              <button
                type="button"
                onClick={() => handleTextChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md px-1.5 py-0.5 text-[11px] text-slate-400 hover:bg-white/10 hover:text-white"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-0.5">
            {(
              [
                { id: 'celestial', label: 'Flow' },
                { id: 'constellation', label: 'Branching' },
                { id: 'arc', label: 'Star Arc' },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleStyleChange(preset.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  layoutStyle === preset.id
                    ? 'bg-indigo-500/80 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleShuffle}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-300/40 hover:bg-white/[0.08]"
            title="Generate a fresh star arrangement"
          >
            <Shuffle className="h-3.5 w-3.5 text-cyan-300" />
            Shuffle
          </button>

          <button
            type="button"
            onClick={handleResetLayout}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
            title="Reset stars to default arrangement"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main Full-Screen Interactive Night Sky Canvas */}
      <main
        ref={mainRef}
        className="relative min-h-0 flex-1 overflow-hidden"
        onWheel={handleWheel}
      >
        {/* Dedicated full-bleed night sky backdrop (never shrinks or leaves gaps) */}
        <svg
          viewBox="0 0 1600 900"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="full-sky-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#040611" />
              <stop offset="50%" stopColor="#080D21" />
              <stop offset="100%" stopColor="#050816" />
            </linearGradient>
            <radialGradient id="full-nebula-indigo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(99, 102, 241, 0.16)" />
              <stop offset="60%" stopColor="rgba(79, 70, 229, 0.05)" />
              <stop offset="100%" stopColor="rgba(5, 8, 22, 0)" />
            </radialGradient>
            <radialGradient id="full-nebula-teal" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(56, 189, 248, 0.13)" />
              <stop offset="60%" stopColor="rgba(14, 165, 233, 0.04)" />
              <stop offset="100%" stopColor="rgba(5, 8, 22, 0)" />
            </radialGradient>
          </defs>
          <rect width="1600" height="900" fill="url(#full-sky-grad)" />
          <ellipse cx="440" cy="300" rx="560" ry="290" fill="url(#full-nebula-indigo)" />
          <ellipse cx="1160" cy="610" rx="540" ry="270" fill="url(#full-nebula-teal)" />
          <SkyBackdrop width={1600} height={900} originX={0} originY={0} animate={true} />
        </svg>

        {/* Interactive Constellation Layer */}
        <ConstellationSvg
          svgRef={svgRef}
          graph={graph}
          theme="sky"
          interactive={true}
          includeBackdrop={false}
          viewBox={viewBox}
          selectedEdgeId={selectedEdgeId}
          selectedStarId={selectedStarId}
          branchingEdgeId={branchingEdgeId}
          validBranchParentIds={validBranchParentIds}
          showLetterHints={showLetterHints}
          onStarPointerDown={handleStarPointerDown}
          onStarClick={handleStarClick}
          onEdgeClick={(edgeId) => {
            setSelectedEdgeId(edgeId);
            setBranchingEdgeId(null);
          }}
          onCanvasPointerDown={handleCanvasPointerDown}
          className="relative z-[1] h-full w-full touch-none select-none"
        />

        {/* Empty state overlay */}
        {graph.words.length === 0 && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-6">
            <div className="rounded-2xl border border-indigo-400/20 bg-[#070B19]/80 px-6 py-5 text-center backdrop-blur-md">
              <Sparkles className="mx-auto h-7 w-7 text-amber-200/80" />
              <p className="mt-2 font-display text-lg text-white">
                The Sky Awaits Your Name
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Type any letters A–Z above to weave them into stars.
              </p>
            </div>
          </div>
        )}

        {/* Near-vertical reminder */}
        {nearVerticalCount > 0 && (
          <div className="pointer-events-none absolute right-4 top-4 z-20 flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-950/80 px-3 py-2 text-xs text-amber-200 backdrop-blur-md">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
            <span>
              {nearVerticalCount === 1
                ? '1 line is nearly vertical — tilt slightly left or right'
                : `${nearVerticalCount} lines are nearly vertical — tilt slightly left or right`}
            </span>
          </div>
        )}

        {/* Bottom-left helper legend & zoom controls */}
        <div className="absolute bottom-4 left-4 z-10 hidden items-center gap-3 rounded-xl border border-white/10 bg-[#070B19]/80 px-3.5 py-2 text-[11px] text-slate-300 backdrop-blur-md md:flex">
          <span>Drag stars to reshape</span>
          <span className="text-white/20">•</span>
          <span>Click a line to branch or swing direction</span>
        </div>

        <div className="absolute bottom-4 right-4 z-10 flex items-center gap-1 rounded-xl border border-white/10 bg-[#070B19]/85 p-1 backdrop-blur-md">
          <button
            type="button"
            onClick={() => handleZoom(0.85)}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            title="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(1.18)}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            title="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => fitToConstellation(graph)}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            title="Fit constellation to sky"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </main>

      {/* Bottom Interactive Letter & Branching Inspector Dock */}
      {graph.words.length > 0 && (
        <footer className="z-20 shrink-0 border-t border-white/10 bg-[#070B19]/90 px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl sm:px-6 sm:py-2.5">
          {branchingEdgeId ? (
            <div className="flex items-center justify-between gap-2 py-0.5">
              <div className="flex items-center gap-2 text-xs text-teal-100">
                <GitBranch className="h-4 w-4 shrink-0 text-teal-300" />
                <span>
                  Tap any glowing <strong className="text-teal-300">teal star</strong> in the sky to branch
                </span>
              </div>
              <button
                type="button"
                onClick={() => setBranchingEdgeId(null)}
                className="shrink-0 rounded-lg border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white hover:bg-white/20"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <div
                className={`${
                  selectedEdge ? 'hidden sm:flex' : 'flex'
                } items-center gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0`}
              >
                {graph.words.map((word, wIdx) => {
                  const wordEdges = graph.edges.filter((e) => e.wordIndex === wIdx);
                  return (
                    <div
                      key={`${wIdx}-${word}`}
                      className="flex shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] px-2 py-1"
                    >
                      <span className="mr-1 text-[10px] font-mono uppercase text-amber-300/75">
                        W{wIdx + 1}
                      </span>
                      {wordEdges.map((edge) => {
                        const active = selectedEdgeId === edge.id;
                        return (
                          <button
                            key={edge.id}
                            type="button"
                            onClick={() => {
                              setSelectedEdgeId(active ? null : edge.id);
                              setBranchingEdgeId(null);
                            }}
                            className={`h-6 min-w-6 rounded-md px-1.5 text-xs font-semibold transition ${
                              active
                                ? 'bg-amber-300 text-slate-950 shadow'
                                : 'text-slate-300 hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            {edge.char}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {selectedEdge ? (
                <div className="flex items-center gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
                  <span className="shrink-0 text-xs text-slate-300">
                    <strong className="text-amber-200">{selectedEdge.char}</strong>
                    <span className="ml-1.5 hidden text-slate-400 lg:inline">
                      ({ASTRONYMIC_ALPHABET[selectedEdge.char]?.description})
                    </span>
                  </span>

                  <div className="flex shrink-0 items-center gap-0.5 rounded-lg border border-white/10 bg-white/[0.03] px-1.5 py-0.5">
                    <span className="px-1 text-[11px] text-slate-400">Swing:</span>
                    <button
                      type="button"
                      onClick={() => swingSelectedEdge(-150)}
                      className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white"
                      title="Go Up-Left"
                    >
                      <ArrowUpLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => swingSelectedEdge(-30)}
                      className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white"
                      title="Go Up-Right"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => swingSelectedEdge(150)}
                      className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white"
                      title="Go Down-Left"
                    >
                      <ArrowDownLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => swingSelectedEdge(30)}
                      className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white"
                      title="Go Down-Right"
                    >
                      <ArrowDownRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {branchParentCandidates.length > 1 && (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <select
                        value={selectedEdge.fromId}
                        onChange={(e) =>
                          setGraph((prev) =>
                            reparentEdgeInGraph(prev, selectedEdge.id, e.target.value)
                          )
                        }
                        className="hidden rounded-lg border border-white/15 bg-[#0C1329] px-2.5 py-1 text-xs text-slate-200 outline-none focus:border-teal-300/60 md:block"
                        aria-label="Branch parent star"
                      >
                        {branchParentCandidates.map((node) => (
                          <option key={node.id} value={node.id}>
                            {node.orderInWord === 0
                              ? 'From Starting Star'
                              : `From Star #${node.orderInWord} (after ${graph.words[node.wordIndex]?.[node.orderInWord - 1] ?? ''})`}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => setBranchingEdgeId(selectedEdge.id)}
                        className="flex items-center gap-1 rounded-lg border border-teal-300/45 bg-teal-400/15 px-2.5 py-1 text-xs font-medium text-teal-200 transition hover:bg-teal-400/25"
                      >
                        <GitBranch className="h-3.5 w-3.5" />
                        <span>Branch</span>
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedEdgeId(null);
                      setBranchingEdgeId(null);
                    }}
                    className="ml-auto shrink-0 rounded-lg border border-white/10 bg-white/5 p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                    aria-label="Deselect letter"
                    title="Close letter controls"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <span className="hidden text-[11px] text-slate-400 sm:inline">
                  Tip: Click any letter above or line in the sky to branch it or change direction.
                </span>
              )}
            </div>
          )}
        </footer>
      )}

      {/* Modals */}
      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
      <AlphabetModal
        open={alphabetOpen}
        onClose={() => setAlphabetOpen(false)}
        onPickLetter={(ch) => {
          handleTextChange(`${text}${ch}`);
        }}
      />
      <PrintExportModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        graph={graph}
      />
    </div>
  );
}

export default App;
