import { ASTRONYMIC_ALPHABET, GlyphSpec } from '../data/alphabet';

export type StarTier = 'start' | 'endpoint';
export type LayoutStyle = 'celestial' | 'constellation' | 'arc';

export interface StarNode {
  id: string;
  x: number;
  y: number;
  tier: StarTier;
  wordIndex: number;
  /** Order of creation within the word (0 = starting star) */
  orderInWord: number;
}

export interface LetterEdge {
  id: string;
  char: string;
  fromId: string;
  toId: string;
  wordIndex: number;
  letterIndex: number;
}

export interface WordConnector {
  id: string;
  fromId: string;
  toId: string;
  wordIndex: number;
}

export interface ConstellationGraph {
  rawText: string;
  words: string[];
  nodes: StarNode[];
  edges: LetterEdge[];
  connectors: WordConnector[];
}

export interface Point {
  x: number;
  y: number;
}

export interface LineSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface ComputedGlyph {
  left: Point;
  right: Point;
  length: number;
  isNearVertical: boolean;
  isTooShort: boolean;
  baselines: LineSegment[];
  extraLines: LineSegment[];
  slashLines: LineSegment[];
  smallStars: Point[];
}

/** Deterministic pseudo-random generator for reproducible shuffling */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sanitizeWords(input: string): string[] {
  return input
    .toUpperCase()
    .split(/\s+/)
    .map((w) => w.replace(/[^A-Z]/g, ''))
    .filter((w) => w.length > 0);
}

/**
 * Generates an initial valid constellation graph for the typed words.
 * Every segment stays comfortably away from vertical so top/bottom is unambiguous.
 */
export function buildConstellation(
  input: string,
  style: LayoutStyle = 'celestial',
  seed = 1
): ConstellationGraph {
  const words = sanitizeWords(input);
  const rand = mulberry32(seed + input.length * 97);

  const nodes: StarNode[] = [];
  const edges: LetterEdge[] = [];
  const connectors: WordConnector[] = [];

  if (words.length === 0) {
    return { rawText: input, words: [], nodes, edges, connectors };
  }

  let cursorX = 120;
  let cursorY = 300;
  let prevWordEndId: string | null = null;

  words.forEach((word, wordIndex) => {
    // Word Starting Star (largest)
    if (wordIndex > 0) {
      // Step forward cleanly with a gentle celestial offset for the next word's starting star
      const jumpAngle = ((rand() - 0.5) * 42 * Math.PI) / 180;
      const jumpDist = 115 + rand() * 30;
      cursorX += Math.cos(jumpAngle) * jumpDist;
      cursorY += Math.sin(jumpAngle) * jumpDist;
      cursorY = Math.max(150, Math.min(450, cursorY));
    }

    const startNodeId = `w${wordIndex}-s0`;
    nodes.push({
      id: startNodeId,
      x: Math.round(cursorX),
      y: Math.round(cursorY),
      tier: 'start',
      wordIndex,
      orderInWord: 0,
    });

    if (prevWordEndId) {
      connectors.push({
        id: `conn-${wordIndex - 1}-${wordIndex}`,
        fromId: prevWordEndId,
        toId: startNodeId,
        wordIndex,
      });
    }

    let currentParentId = startNodeId;
    let lastNodeId = startNodeId;
    const wordNodeIds = [startNodeId];

    // Track branching slots when in 'constellation' mode
    const branchCountByNode: Record<string, number> = { [startNodeId]: 0 };

    for (let i = 0; i < word.length; i++) {
      const char = word[i];
      const nextNodeId = `w${wordIndex}-s${i + 1}`;
      const parentNode = nodes.find((n) => n.id === currentParentId)!;

      let angleDeg = 0;
      let segLen = 118;

      if (style === 'arc') {
        // Sweeping celestial dipper/arc curve
        const progress = word.length > 1 ? i / (word.length - 1) : 0.5;
        const baseWave = Math.sin(progress * Math.PI * 1.4 - 0.5) * 34;
        const jitter = (rand() - 0.5) * 14;
        angleDeg = baseWave + jitter;
        segLen = 112 + rand() * 20;
      } else if (style === 'constellation') {
        // True constellation look with occasional 2-way branching (clockwise order)
        const existingBranches = branchCountByNode[currentParentId] ?? 0;
        const shouldBranchFromEarlier =
          i >= 2 &&
          i < word.length - 1 &&
          existingBranches === 0 &&
          rand() < 0.34;

        if (shouldBranchFromEarlier) {
          // Pick an earlier node that has < 2 outgoing edges
          const candidateId = wordNodeIds
            .slice(0, -1)
            .reverse()
            .find((id) => (branchCountByNode[id] ?? 0) < 2);
          if (candidateId) {
            currentParentId = candidateId;
          }
        }

        const activeParent = nodes.find((n) => n.id === currentParentId)!;
        const branchIdx = branchCountByNode[currentParentId] ?? 0;
        if (branchIdx === 0) {
          angleDeg = (rand() > 0.5 ? -1 : 1) * (16 + rand() * 30);
        } else {
          // Second branch goes clockwise below/opposite the first branch
          angleDeg = 32 + rand() * 24;
        }
        segLen = 114 + rand() * 28;

        const rad = (angleDeg * Math.PI) / 180;
        let nx = activeParent.x + Math.cos(rad) * segLen;
        let ny = activeParent.y + Math.sin(rad) * segLen;

        // Keep gently inside sky bounds
        if (ny < 110) ny = activeParent.y + Math.abs(Math.sin(rad) * segLen);
        if (ny > 490) ny = activeParent.y - Math.abs(Math.sin(rad) * segLen);

        nodes.push({
          id: nextNodeId,
          x: Math.round(nx),
          y: Math.round(ny),
          tier: 'endpoint',
          wordIndex,
          orderInWord: i + 1,
        });

        edges.push({
          id: `w${wordIndex}-e${i}`,
          char,
          fromId: currentParentId,
          toId: nextNodeId,
          wordIndex,
          letterIndex: i,
        });

        branchCountByNode[currentParentId] = branchIdx + 1;
        branchCountByNode[nextNodeId] = 0;
        wordNodeIds.push(nextNodeId);
        currentParentId = nextNodeId;
        lastNodeId = nextNodeId;
        cursorX = Math.max(cursorX, nx);
        cursorY = ny;
        continue;
      } else {
        // 'celestial' default: graceful flowing zig-zag left-to-right, never vertical
        const sign = i % 2 === 0 ? -1 : 1;
        angleDeg = sign * (18 + rand() * 26);
        segLen = 114 + rand() * 24;
      }

      const rad = (angleDeg * Math.PI) / 180;
      let nx = parentNode.x + Math.cos(rad) * segLen;
      let ny = parentNode.y + Math.sin(rad) * segLen;

      if (ny < 110) ny = parentNode.y + Math.abs(Math.sin(rad) * segLen);
      if (ny > 490) ny = parentNode.y - Math.abs(Math.sin(rad) * segLen);

      nodes.push({
        id: nextNodeId,
        x: Math.round(nx),
        y: Math.round(ny),
        tier: 'endpoint',
        wordIndex,
        orderInWord: i + 1,
      });

      edges.push({
        id: `w${wordIndex}-e${i}`,
        char,
        fromId: currentParentId,
        toId: nextNodeId,
        wordIndex,
        letterIndex: i,
      });

      wordNodeIds.push(nextNodeId);
      currentParentId = nextNodeId;
      lastNodeId = nextNodeId;
      cursorX = Math.max(cursorX, nx);
      cursorY = ny;
    }

    prevWordEndId = lastNodeId;
  });

  return { rawText: input, words, nodes, edges, connectors };
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/** Shortens a segment slightly at both ends so lines leave breathing space around 4-point stars */
export function trimSegment(
  a: Point,
  b: Point,
  gapStart: number,
  gapEnd: number
): LineSegment {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len <= gapStart + gapEnd + 2) {
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
  }
  const ux = dx / len;
  const uy = dy / len;
  return {
    x1: a.x + ux * gapStart,
    y1: a.y + uy * gapStart,
    x2: b.x - ux * gapEnd,
    y2: b.y - uy * gapEnd,
  };
}

/**
 * Computes exact geometry for a letter glyph between two star nodes.
 * Always keeps top = screen-top side, bottom = screen-bottom side,
 * left = screen-left endpoint, right = screen-right endpoint —
 * regardless of whether the user dragged the letter left or right.
 */
export function computeGlyphGeometry(
  p1: Point,
  p2: Point,
  spec: GlyphSpec,
  starGapStart = 11,
  starGapEnd = 11
): ComputedGlyph {
  const p1IsLeft = p1.x <= p2.x;
  const left = p1IsLeft ? p1 : p2;
  const right = p1IsLeft ? p2 : p1;
  const gapLeft = p1IsLeft ? starGapStart : starGapEnd;
  const gapRight = p1IsLeft ? starGapEnd : starGapStart;

  const dx = right.x - left.x;
  const dy = right.y - left.y;
  const length = Math.hypot(dx, dy);

  if (length < 14) {
    return {
      left,
      right,
      length,
      isNearVertical: false,
      isTooShort: true,
      baselines: [],
      extraLines: [],
      slashLines: [],
      smallStars: [],
    };
  }

  const ux = dx / length;
  const uy = dy / length;
  // Perpendicular pointing screen-UP (since SVG y grows downward, upY = -ux <= 0)
  const upX = uy;
  const upY = -ux;

  const isNearVertical = Math.abs(dx) / length < 0.21;
  const isTooShort = length < 46;
  const perpUnit = clamp(length * 0.24, 16, 30);

  const toWorld = (t: number, n: number): Point => ({
    x: left.x + dx * t + upX * (n * perpUnit),
    y: left.y + dy * t + upY * (n * perpUnit),
  });

  // Main baseline(s)
  const baselines: LineSegment[] = [];
  if (spec.baseline === 'double') {
    const offset = 3.2;
    const a1 = { x: left.x + upX * offset, y: left.y + upY * offset };
    const b1 = { x: right.x + upX * offset, y: right.y + upY * offset };
    const a2 = { x: left.x - upX * offset, y: left.y - upY * offset };
    const b2 = { x: right.x - upX * offset, y: right.y - upY * offset };
    baselines.push(
      trimSegment(a1, b1, gapLeft, gapRight),
      trimSegment(a2, b2, gapLeft, gapRight)
    );
  } else {
    baselines.push(trimSegment(left, right, gapLeft, gapRight));
  }

  // Double diagonal slashes for W
  const slashLines: LineSegment[] = [];
  if (spec.baseline === 'slashed') {
    for (const centerT of [0.465, 0.535]) {
      const c = toWorld(centerT, 0);
      const tiltX = ux * 4.5 + upX * 8.5;
      const tiltY = uy * 4.5 + upY * 8.5;
      slashLines.push({
        x1: c.x - tiltX,
        y1: c.y - tiltY,
        x2: c.x + tiltX,
        y2: c.y + tiltY,
      });
    }
  }

  // Small in-between modifier stars
  const smallStars = spec.smallStars.map((s) => toWorld(s.t, s.n));

  // Extra geometric lines (triangles / trapezoid for B, C, H, P, Q)
  const extraLines: LineSegment[] = [];
  if (spec.extraSegments) {
    for (const seg of spec.extraSegments) {
      const a = toWorld(seg.from[0], seg.from[1]);
      const b = toWorld(seg.to[0], seg.to[1]);
      const isStartLeft = seg.from[0] === 0 && seg.from[1] === 0;
      const isStartRight = seg.from[0] === 1 && seg.from[1] === 0;
      const isEndLeft = seg.to[0] === 0 && seg.to[1] === 0;
      const isEndRight = seg.to[0] === 1 && seg.to[1] === 0;
      const gA = isStartLeft ? gapLeft : isStartRight ? gapRight : 6;
      const gB = isEndLeft ? gapLeft : isEndRight ? gapRight : 6;
      extraLines.push(trimSegment(a, b, gA, gB));
    }
  }

  return {
    left,
    right,
    length,
    isNearVertical,
    isTooShort,
    baselines,
    extraLines,
    slashLines,
    smallStars,
  };
}

export function moveStarInGraph(
  graph: ConstellationGraph,
  starId: string,
  x: number,
  y: number
): ConstellationGraph {
  return {
    ...graph,
    nodes: graph.nodes.map((n) => (n.id === starId ? { ...n, x, y } : n)),
  };
}

/**
 * Re-parents a letter edge so it branches from a different star node in the same word.
 */
export function reparentEdgeInGraph(
  graph: ConstellationGraph,
  edgeId: string,
  newFromId: string
): ConstellationGraph {
  const targetEdge = graph.edges.find((e) => e.id === edgeId);
  if (!targetEdge || newFromId === targetEdge.toId) return graph;

  // Prevent cycles within the word
  const sameWordEdges = graph.edges.filter(
    (e) => e.wordIndex === targetEdge.wordIndex && e.id !== edgeId
  );
  const descendants = new Set<string>([targetEdge.toId]);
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
  if (descendants.has(newFromId)) return graph;

  return {
    ...graph,
    edges: graph.edges.map((e) =>
      e.id === edgeId ? { ...e, fromId: newFromId } : e
    ),
  };
}

/**
 * Computes tight bounding box around all stars + small stars + triangles for centering & print export.
 */
export function getConstellationBounds(graph: ConstellationGraph): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
} {
  if (graph.nodes.length === 0) {
    return { minX: 0, minY: 0, maxX: 800, maxY: 500, width: 800, height: 500 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const expand = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };

  for (const n of graph.nodes) {
    expand(n.x, n.y);
  }

  const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));
  for (const edge of graph.edges) {
    const p1 = nodeMap.get(edge.fromId);
    const p2 = nodeMap.get(edge.toId);
    const spec = ASTRONYMIC_ALPHABET[edge.char];
    if (!p1 || !p2 || !spec) continue;
    const g = computeGlyphGeometry(p1, p2, spec);
    for (const s of g.smallStars) expand(s.x, s.y);
    for (const l of g.extraLines) {
      expand(l.x1, l.y1);
      expand(l.x2, l.y2);
    }
  }

  const pad = 64;
  minX -= pad;
  minY -= pad;
  maxX += pad;
  maxY += pad;

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(200, maxX - minX),
    height: Math.max(160, maxY - minY),
  };
}
