import React, { useMemo } from 'react';

interface SkyBackdropProps {
  width: number;
  height: number;
  originX?: number;
  originY?: number;
  animate?: boolean;
}

interface BgStar {
  x: number;
  y: number;
  size: number;
  opacity: number;
  sparkle: boolean;
  delay: number;
}

/**
 * Generates deterministic distant background stars so they never flicker on drag
 * and remain clearly dimmer/distinct from the user's Astronymic constellation.
 */
function generateFieldStars(
  x0: number,
  y0: number,
  w: number,
  h: number,
  count: number
): BgStar[] {
  const stars: BgStar[] = [];
  let s = 42197;
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    stars.push({
      x: x0 + next() * w,
      y: y0 + next() * h,
      size: 1 + next() * 2.2,
      opacity: 0.14 + next() * 0.34,
      sparkle: next() > 0.78,
      delay: next() * 5,
    });
  }
  return stars;
}

export const SkyBackdrop: React.FC<SkyBackdropProps> = ({
  width,
  height,
  originX = 0,
  originY = 0,
  animate = true,
}) => {
  const bgStars = useMemo(
    () => generateFieldStars(originX, originY, width, height, 110),
    [originX, originY, width, height]
  );

  const cx = originX + width * 0.5;
  const cy = originY + height * 0.5;
  const maxDim = Math.max(width, height);

  return (
    <g className="pointer-events-none select-none">
      {/* Deep space-midnight sky base */}
      <rect x={originX} y={originY} width={width} height={height} fill="url(#night-sky-grad)" />

      {/* Subtle magical nebula clouds */}
      <ellipse
        cx={originX + width * 0.28}
        cy={originY + height * 0.34}
        rx={width * 0.36}
        ry={height * 0.3}
        fill="url(#nebula-indigo)"
      />
      <ellipse
        cx={originX + width * 0.72}
        cy={originY + height * 0.68}
        rx={width * 0.34}
        ry={height * 0.28}
        fill="url(#nebula-teal)"
      />

      {/* Faint celestial astrolabe rings for space-tech aesthetic */}
      <g opacity={0.075} stroke="#94B8FF" fill="none">
        <circle cx={cx} cy={cy} r={maxDim * 0.24} strokeWidth={0.8} strokeDasharray="4 8" />
        <circle cx={cx} cy={cy} r={maxDim * 0.38} strokeWidth={0.7} />
        <circle cx={cx} cy={cy} r={maxDim * 0.52} strokeWidth={0.6} strokeDasharray="2 10" />
      </g>

      {/* Distant pinpoint & 4-point background stars */}
      {bgStars.map((st, idx) =>
        st.sparkle ? (
          <path
            key={idx}
            d={`M ${st.x} ${st.y - st.size * 1.6} L ${st.x + st.size * 0.35} ${st.y - st.size * 0.35} L ${st.x + st.size * 1.6} ${st.y} L ${st.x + st.size * 0.35} ${st.y + st.size * 0.35} L ${st.x} ${st.y + st.size * 1.6} L ${st.x - st.size * 0.35} ${st.y + st.size * 0.35} L ${st.x - st.size * 1.6} ${st.y} L ${st.x - st.size * 0.35} ${st.y - st.size * 0.35} Z`}
            fill="#DCE8FF"
            opacity={st.opacity}
            className={animate ? 'twinkle-star' : undefined}
            style={animate ? { animationDelay: `${st.delay}s` } : undefined}
          />
        ) : (
          <path
            key={idx}
            d={`M ${st.x} ${st.y - st.size} L ${st.x + st.size * 0.3} ${st.y - st.size * 0.3} L ${st.x + st.size} ${st.y} L ${st.x + st.size * 0.3} ${st.y + st.size * 0.3} L ${st.x} ${st.y + st.size} L ${st.x - st.size * 0.3} ${st.y + st.size * 0.3} L ${st.x - st.size} ${st.y} L ${st.x - st.size * 0.3} ${st.y - st.size * 0.3} Z`}
            fill="#BBD0FF"
            opacity={st.opacity * 0.85}
          />
        )
      )}
    </g>
  );
};
