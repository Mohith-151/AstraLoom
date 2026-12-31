import React from 'react';

export type StarVisualTier = 'start' | 'endpoint' | 'small';

interface StarShapeProps {
  x: number;
  y: number;
  tier: StarVisualTier;
  theme: 'sky' | 'print';
  isSelected?: boolean;
  isBranchTarget?: boolean;
  interactive?: boolean;
  onPointerDown?: (e: React.PointerEvent<SVGGElement>) => void;
  onClick?: (e: React.MouseEvent<SVGGElement>) => void;
  title?: string;
}

/**
 * Generates an SVG path for a sharp 4-pointed astronomical diffraction star (✦),
 * with curved concave waists and crisp pointed tips — never a round circle.
 */
function fourPointStarPath(outerR: number, innerWaist: number): string {
  const c = innerWaist;
  return [
    `M 0 ${-outerR}`,
    `Q ${c * 0.35} ${-c * 0.35} ${outerR} 0`,
    `Q ${c * 0.35} ${c * 0.35} 0 ${outerR}`,
    `Q ${-c * 0.35} ${c * 0.35} ${-outerR} 0`,
    `Q ${-c * 0.35} ${-c * 0.35} 0 ${-outerR}`,
    'Z',
  ].join(' ');
}

export const StarShape: React.FC<StarShapeProps> = ({
  x,
  y,
  tier,
  theme,
  isSelected = false,
  isBranchTarget = false,
  interactive = false,
  onPointerDown,
  onClick,
  title,
}) => {
  const outerR = tier === 'start' ? 15.5 : tier === 'endpoint' ? 10 : 4.7;
  const waist = tier === 'start' ? 4.4 : tier === 'endpoint' ? 2.9 : 1.5;

  const isSky = theme === 'sky';
  const fillColor = isSky
    ? tier === 'start'
      ? '#FFF7D6'
      : tier === 'endpoint'
        ? '#F4F7FF'
        : '#CFE2FF'
    : '#0D111A';

  const strokeColor = isSky
    ? tier === 'start'
      ? '#FFD97D'
      : '#A5C8FF'
    : '#0D111A';

  const hitRadius = tier === 'start' ? 22 : tier === 'endpoint' ? 17 : 0;

  return (
    <g
      transform={`translate(${x}, ${y})`}
      className={
        interactive
          ? 'cursor-grab active:cursor-grabbing select-none'
          : 'select-none'
      }
      onPointerDown={onPointerDown}
      onClick={onClick}
      style={{ pointerEvents: interactive ? 'all' : 'none' }}
    >
      {title && <title>{title}</title>}

      {/* Invisible larger touch/mouse target for effortless dragging */}
      {interactive && hitRadius > 0 && (
        <circle r={hitRadius} fill="transparent" />
      )}

      {/* Subtle starlight halo in Night Sky mode */}
      {isSky && tier !== 'small' && (
        <circle
          r={tier === 'start' ? 22 : 14}
          fill={
            tier === 'start'
              ? 'rgba(255, 217, 125, 0.16)'
              : 'rgba(165, 200, 255, 0.13)'
          }
          style={{ pointerEvents: 'none' }}
        />
      )}

      {/* Selection or branch-target ring (dashed ring only in editor) */}
      {(isSelected || isBranchTarget) && (
        <circle
          r={tier === 'start' ? 24 : 15}
          fill="none"
          stroke={isBranchTarget ? '#5EEAD4' : '#FDE68A'}
          strokeWidth={1.5}
          strokeDasharray="3 3"
          opacity={0.92}
        />
      )}

      {/* Word Starting Star outer circle (always rendered, essential in print without background) */}
      {tier === 'start' && (
        <circle
          r={19}
          fill="none"
          stroke={isSky ? '#FFD97D' : '#0D111A'}
          strokeWidth={isSky ? 1.35 : 1.6}
          opacity={isSky ? 0.85 : 0.92}
          filter={isSky ? 'url(#star-glow)' : undefined}
        />
      )}

      {/* Extra tiny diagonal diffraction flare on Word Starting Star */}
      {tier === 'start' && (
        <path
          d={fourPointStarPath(7.8, 1.8)}
          transform="rotate(45)"
          fill={isSky ? 'rgba(255, 232, 163, 0.45)' : 'rgba(13, 17, 26, 0.25)'}
        />
      )}

      {/* Primary 4-pointed star silhouette */}
      <path
        d={fourPointStarPath(outerR, waist)}
        fill={fillColor}
        stroke={tier === 'small' ? 'none' : strokeColor}
        strokeWidth={tier === 'small' ? 0 : 0.65}
        filter={isSky && tier !== 'small' ? 'url(#star-glow)' : undefined}
      />
    </g>
  );
};
