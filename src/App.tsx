import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Eye,
  EyeOff,
  GitBranch,
  Maximize2,
  Printer,
  RotateCcw,
  Shuffle,
  Sparkles,
  ZoomIn,
  ZoomOut,
  AlertTriangle,
  ShieldCheck,
  ArrowUpLeft,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowDownRight,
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
  const [text, setText] = useState('ASTRA');
  const [layoutStyle, setLayoutStyle] = useState<LayoutStyle>('celestial');
  const [seed, setSeed] = useState(1);

  const [graph, setGraph] = useState<ConstellationGraph>(() =>
    buildConstellation('ASTRA', 'celestial', 1)
  );

  const [viewBox, setViewBox] = useState<ViewBox>({ x: -40, y: 40, w: 920, h: 520 });
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [selectedStarId, setSelectedStarId] = useState<string | null>(null);
  const [branchingEdgeId, setBranchingEdgeId] = useState<string | null>(null);
  const [showLetterHints, setShowLetterHints] = useState(false);

  const [rulesOpen, setRulesOpen] = useState(false);
  const [alphabetOpen, setAlphabetOpen] = useState(false);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printConfig, setPrintConfig] = useState<{
    mode: 'sky' | 'print';
    includeCaption: boolean;
  }>({ mode: 'print', includeCaption: false });

  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragStateRef = useRef<
    | { type: 'star'; starId: string }
    | { type: 'pan'; startClientX: number; startClientY: number; startVb: ViewBox }
    | null
  >(null);

  const fitToConstellation = useCallback((targetGraph: ConstellationGraph) => {
    const b = getConstellationBounds(targetGraph);
    const padX = Math.max(120, b.width * 0.2);
    const padY = Math.max(90, b.height * 0.25);
    setViewBox({
      x: b.minX - padX * 0.5,
      y: b.minY - padY * 0.5,
      w: Math.max(760, b.width + padX),
      h: Math.max(440, b.height + padY),
    });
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
  const clientToSvg = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };

    // Account for preserveAspectRatio="xMidYMid meet"
    const scale = Math.min(rect.width / viewBox.w, rect.height / viewBox.h);
    const renderedW = viewBox.w * scale;
    const renderedH = viewBox.h * scale;
    const offsetX = (rect.width - renderedW) / 2;
    const offsetY = (rect.height - renderedH) / 2;

    return {
      x: viewBox.x + (clientX - rect.left - offsetX) / scale,
      y: viewBox.y + (clientY - rect.top - offsetY) / scale,
    };
  }, [viewBox]);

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
    if (branchingEdgeId) return; // Click handles branching selection
    e.preventDefault();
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
      const nw = Math.max(320, Math.min(2600, vb.w * factor));
      const nh = Math.max(200, Math.min(1800, vb.h * factor));
      return {
        x: vb.x + (vb.w - nw) / 2,
        y: vb.y + (vb.h - nh) / 2,
        w: nw,
        h: nh,
      };
    });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    handleZoom(e.deltaY > 0 ? 1.1 : 0.9);
  };

  // Valid parent stars for the currently branching edge (same word, non-descendant)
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

  // Detect any near-vertical edges to surface a helpful Astronymic reminder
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

  // Quick directional swing for the selected letter's end star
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

  const triggerBrowserPrint = (mode: 'sky' | 'print', includeCaption: boolean) => {
    setPrintConfig({ mode, includeCaption });
    setPrintModalOpen(false);
    setTimeout(() => {
      window.print();
    }, 80);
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
    <>
      <div className="no-print relative flex h-screen w-screen flex-col overflow-hidden bg-[#040611] text-slate-100">
        {/* Top Space-Tech Navigation Header */}
        <header className="z-20 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#070B19]/85 px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-300/35 bg-gradient-to-br from-amber-300/20 via-indigo-500/20 to-cyan-400/20 shadow-[0_0_24px_rgba(251,191,36,0.2)]">
              <Sparkles className="h-5 w-5 text-amber-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg font-bold tracking-[0.14em] text-white sm:text-xl">
                  ASTRALOOM
                </h1>
                <span className="hidden rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-mono text-emerald-200 sm:inline-flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" />
                  Zero Storage
                </span>
              </div>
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
              onClick={() => setPrintModalOpen(true)}
              disabled={graph.words.length === 0}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-300 via-amber-200 to-cyan-200 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.25)] transition hover:brightness-105 disabled:opacity-40"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Export
            </button>
          </div>
        </header>

        {/* Control Bar: Name Input & Star Layout Controls */}
        <div className="z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#090F24]/75 px-4 py-2.5 backdrop-blur-md sm:px-6">
          <div className="flex flex-1 min-w-[240px] max-w-xl items-center gap-2.5">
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
            {/* Layout Presets */}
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

        {/* Main Interactive Night Sky Canvas */}
        <main
          className="relative flex-1 overflow-hidden"
          onWheel={handleWheel}
        >
          <ConstellationSvg
            svgRef={svgRef}
            graph={graph}
            theme="sky"
            interactive={true}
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
            className="h-full w-full touch-none select-none"
          />

          {/* Empty state overlay */}
          {graph.words.length === 0 && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
              <div className="rounded-2xl border border-indigo-400/20 bg-[#070B19]/80 px-6 py-5 text-center backdrop-blur-md">
                <Sparkles className="mx-auto h-7 w-7 text-amber-200/80" />
                <p className="mt-2 font-display text-lg text-white">
                  The Sky Awaits Your Name
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Type any letters A–Z above to weave them into stars. Nothing you type is ever saved.
                </p>
              </div>
            </div>
          )}

          {/* Branching mode banner */}
          {branchingEdgeId && (
            <div className="absolute left-1/2 top-4 z-20 flex -translate-x-1/2 items-center gap-3 rounded-full border border-teal-300/45 bg-[#071522]/90 px-4 py-2 text-xs text-teal-100 shadow-lg backdrop-blur-md">
              <GitBranch className="h-4 w-4 text-teal-300" />
              <span>Click any highlighted star in this word to branch from it</span>
              <button
                type="button"
                onClick={() => setBranchingEdgeId(null)}
                className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] hover:bg-white/20"
              >
                Cancel
              </button>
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
          <footer className="z-20 border-t border-white/10 bg-[#070B19]/90 px-4 py-2.5 backdrop-blur-xl sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Clickable letter strip grouped by words */}
              <div className="flex flex-wrap items-center gap-2">
                {graph.words.map((word, wIdx) => {
                  const wordEdges = graph.edges.filter((e) => e.wordIndex === wIdx);
                  return (
                    <div
                      key={`${wIdx}-${word}`}
                      className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] px-2 py-1"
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

              {/* Selected Letter Branch & Direction Controls */}
              {selectedEdge ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-300">
                    <strong className="text-amber-200">{selectedEdge.char}</strong>
                    <span className="ml-1.5 hidden text-slate-400 lg:inline">
                      ({ASTRONYMIC_ALPHABET[selectedEdge.char]?.description})
                    </span>
                  </span>

                  <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-1.5 py-1">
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
                    <div className="flex items-center gap-1.5">
                      <select
                        value={selectedEdge.fromId}
                        onChange={(e) =>
                          setGraph((prev) =>
                            reparentEdgeInGraph(prev, selectedEdge.id, e.target.value)
                          )
                        }
                        className="rounded-lg border border-white/15 bg-[#0C1329] px-2.5 py-1 text-xs text-slate-200 outline-none focus:border-teal-300/60"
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
                        onClick={() =>
                          setBranchingEdgeId((curr) =>
                            curr === selectedEdge.id ? null : selectedEdge.id
                          )
                        }
                        className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                          branchingEdgeId === selectedEdge.id
                            ? 'border-teal-300/60 bg-teal-400/20 text-teal-200'
                            : 'border-white/15 bg-white/[0.04] text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        <GitBranch className="h-3.5 w-3.5" />
                        Pick on Sky
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <span className="text-[11px] text-slate-400">
                  Tip: Click any letter above or line in the sky to branch it or change direction.
                </span>
              )}
            </div>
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
          open={printModalOpen}
          onClose={() => setPrintModalOpen(false)}
          graph={graph}
          onTriggerBrowserPrint={triggerBrowserPrint}
        />
      </div>

      {/* Dedicated Print-Only Output View */}
      <div className="print-only">
        <ConstellationSvg
          graph={graph}
          theme={printConfig.mode}
          interactive={false}
          showWordCaption={printConfig.includeCaption}
          className="max-h-[90vh] w-full"
        />
      </div>
    </>
  );
}

export default App;
