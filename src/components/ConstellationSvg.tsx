import React from 'react';
import { ASTRONYMIC_ALPHABET } from '../data/alphabet';
import {
  computeGlyphGeometry,
  ConstellationGraph,
  getConstellationBounds,
} from '../engine/constellation';
import { SkyBackdrop } from './SkyBackdrop';
import { StarShape } from './StarShape';

interface ConstellationSvgProps {
  graph: ConstellationGraph;
  theme: 'sky' | 'print';
  interactive?: boolean;
  includeBackdrop?: boolean;
  svgRef?: React.RefObject<SVGSVGElement>;
  viewBox?: { x: number; y: number; w: number; h: number };
  selectedEdgeId?: string | null;
  selectedStarId?: string | null;
  branchingEdgeId?: string | null;
  validBranchParentIds?: Set<string>;
  showLetterHints?: boolean;
  showWordCaption?: boolean;
  onStarPointerDown?: (starId: string, e: React.PointerEvent<SVGGElement>) => void;
  onStarClick?: (starId: string, e: React.MouseEvent<SVGGElement>) => void;
  onEdgeClick?: (edgeId: string, e: React.MouseEvent<SVGGElement>) => void;
  onCanvasPointerDown?: (e: React.PointerEvent<SVGSVGElement>) => void;
  className?: string;
}

export const ConstellationSvg: React.FC<ConstellationSvgProps> = ({
  graph,
  theme,
  interactive = false,
  includeBackdrop = true,
  svgRef,
  viewBox,
  selectedEdgeId = null,
  selectedStarId = null,
  branchingEdgeId = null,
  validBranchParentIds,
  showLetterHints = false,
  showWordCaption = false,
  onStarPointerDown,
  onStarClick,
  onEdgeClick,
  onCanvasPointerDown,
  className = '',
}) => {
  const isSky = theme === 'sky';
  const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));

  const bounds = getConstellationBounds(graph);
  const vb = viewBox ?? {
    x: bounds.minX,
    y: bounds.minY,
    w: bounds.width,
    h: bounds.height + (showWordCaption && graph.words.length > 0 ? 44 : 0),
  };

  const lineColor = isSky ? '#9CC2FF' : '#111827';
  const extraLineColor = isSky ? '#BDD6FF' : '#111827';
  const slashColor = isSky ? '#FDE68A' : '#111827';
  const connectorColor = isSky ? 'rgba(186, 214, 255, 0.45)' : 'rgba(17, 24, 39, 0.45)';

  return (
    <svg
      ref={svgRef}
      viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      onPointerDown={onCanvasPointerDown}
    >
      <defs>
        <linearGradient id="night-sky-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#040611" />
          <stop offset="50%" stopColor="#080D21" />
          <stop offset="100%" stopColor="#050816" />
        </linearGradient>

        <radialGradient id="nebula-indigo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(99, 102, 241, 0.16)" />
          <stop offset="60%" stopColor="rgba(79, 70, 229, 0.05)" />
          <stop offset="100%" stopColor="rgba(5, 8, 22, 0)" />
        </radialGradient>

        <radialGradient id="nebula-teal" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(56, 189, 248, 0.13)" />
          <stop offset="60%" stopColor="rgba(14, 165, 233, 0.04)" />
          <stop offset="100%" stopColor="rgba(5, 8, 22, 0)" />
        </radialGradient>

        <filter id="star-glow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="2.4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id="line-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Background layer */}
      {isSky ? (
        includeBackdrop ? (
          <SkyBackdrop
            originX={vb.x - 40}
            originY={vb.y - 40}
            width={vb.w + 80}
            height={vb.h + 80}
            animate={interactive}
          />
        ) : null
      ) : (
        <rect x={vb.x} y={vb.y} width={vb.w} height={vb.h} fill="#FFFFFF" />
      )}

      {/* Dashed connectors between words (previous word end -> next word Starting Star) */}
      <g>
        {graph.connectors.map((conn) => {
          const from = nodeMap.get(conn.fromId);
          const to = nodeMap.get(conn.toId);
          if (!from || !to) return null;
          const dx = to.x - from.x;
          const dy = to.y - from.y;
          const len = Math.hypot(dx, dy);
          if (len < 30) return null;
          const ux = dx / len;
          const uy = dy / len;
          return (
            <line
              key={conn.id}
              x1={from.x + ux * 13}
              y1={from.y + uy * 13}
              x2={to.x - ux * 23}
              y2={to.y - uy * 23}
              stroke={connectorColor}
              strokeWidth={1.5}
              strokeDasharray="6 6"
              strokeLinecap="round"
            />
          );
        })}
      </g>

      {/* Letter edges (lines, extra geometry, slashes, and locked smallest stars) */}
      <g>
        {graph.edges.map((edge) => {
          const p1 = nodeMap.get(edge.fromId);
          const p2 = nodeMap.get(edge.toId);
          const spec = ASTRONYMIC_ALPHABET[edge.char];
          if (!p1 || !p2 || !spec) return null;

          const gapStart = p1.tier === 'start' ? 22 : 11;
          const gapEnd = p2.tier === 'start' ? 22 : 11;
          const geom = computeGlyphGeometry(p1, p2, spec, gapStart, gapEnd);

          const isSelected = interactive && selectedEdgeId === edge.id;
          const warnVertical = interactive && geom.isNearVertical;

          const activeLineColor = warnVertical
            ? '#FBBF24'
            : isSelected
              ? '#FDE68A'
              : lineColor;

          const midX = (p1.x + p2.x) / 2;
          const midY = (p1.y + p2.y) / 2;

          return (
            <g
              key={edge.id}
              onPointerDown={(e) => {
                if (!interactive) return;
                e.stopPropagation();
              }}
              onClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onEdgeClick?.(edge.id, e);
              }}
              className={interactive ? 'cursor-pointer' : undefined}
            >
              {/* Invisible thick hit line for easy clicking & touch */}
              {interactive && (
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="transparent"
                  strokeWidth={28}
                />
              )}

              {/* Subtle selection highlight halo */}
              {isSelected && (
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="rgba(253, 230, 138, 0.28)"
                  strokeWidth={7}
                  strokeLinecap="round"
                />
              )}

              {/* Main baseline(s) */}
              {geom.baselines.map((line, i) => (
                <line
                  key={`b-${i}`}
                  x1={line.x1}
                  y1={line.y1}
                  x2={line.x2}
                  y2={line.y2}
                  stroke={activeLineColor}
                  strokeWidth={isSelected ? 2.4 : 1.85}
                  strokeLinecap="round"
                  filter={isSky ? 'url(#line-glow)' : undefined}
                />
              ))}

              {/* Extra geometric lines (B, C, H, P, Q) */}
              {geom.extraLines.map((line, i) => (
                <line
                  key={`e-${i}`}
                  x1={line.x1}
                  y1={line.y1}
                  x2={line.x2}
                  y2={line.y2}
                  stroke={warnVertical ? '#FBBF24' : isSelected ? '#FDE68A' : extraLineColor}
                  strokeWidth={1.65}
                  strokeLinecap="round"
                  opacity={0.92}
                />
              ))}

              {/* Diagonal double slashes (W) */}
              {geom.slashLines.map((line, i) => (
                <line
                  key={`s-${i}`}
                  x1={line.x1}
                  y1={line.y1}
                  x2={line.x2}
                  y2={line.y2}
                  stroke={warnVertical ? '#FBBF24' : slashColor}
                  strokeWidth={1.75}
                  strokeLinecap="round"
                />
              ))}

              {/* Locked smallest in-between modifier stars (non-draggable) */}
              {geom.smallStars.map((pt, i) => (
                <StarShape
                  key={`sm-${i}`}
                  x={pt.x}
                  y={pt.y}
                  tier="small"
                  theme={theme}
                  interactive={false}
                />
              ))}

              {/* Optional hover/learning letter tag */}
              {interactive && showLetterHints && (
                <g transform={`translate(${midX}, ${midY})`} style={{ pointerEvents: 'none' }}>
                  <rect
                    x={-10}
                    y={-10}
                    width={20}
                    height={18}
                    rx={5}
                    fill="rgba(7, 11, 26, 0.85)"
                    stroke="rgba(165, 200, 255, 0.35)"
                    strokeWidth={0.8}
                  />
                  <text
                    x={0}
                    y={3}
                    textAnchor="middle"
                    fontSize={10}
                    fontWeight={600}
                    fill="#FDE68A"
                    fontFamily="Space Grotesk, sans-serif"
                  >
                    {edge.char}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </g>

      {/* Word Starting Stars (largest) & Letter Endpoint Stars (medium) */}
      <g>
        {graph.nodes.map((node) => {
          const isBranchCandidate =
            Boolean(branchingEdgeId) && Boolean(validBranchParentIds?.has(node.id));
          return (
            <StarShape
              key={node.id}
              x={node.x}
              y={node.y}
              tier={node.tier}
              theme={theme}
              interactive={interactive}
              isSelected={interactive && selectedStarId === node.id}
              isBranchTarget={interactive && isBranchCandidate}
              title={
                interactive
                  ? node.tier === 'start'
                    ? `Word ${node.wordIndex + 1} Starting Star (drag to move)`
                    : `Star node (drag to reshape)`
                  : undefined
              }
              onPointerDown={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onStarPointerDown?.(node.id, e);
              }}
              onClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onStarClick?.(node.id, e);
              }}
            />
          );
        })}
      </g>

      {/* Optional name/word caption for exports/prints */}
      {showWordCaption && graph.words.length > 0 && (
        <text
          x={vb.x + vb.w / 2}
          y={vb.y + vb.h - 16}
          textAnchor="middle"
          fontSize={16}
          letterSpacing="0.28em"
          fontFamily="Cinzel, Georgia, serif"
          fill={isSky ? 'rgba(226, 232, 240, 0.85)' : '#1E293B'}
        >
          {graph.words.join('  ·  ')}
        </text>
      )}
    </svg>
  );
};
