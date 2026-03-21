import { clsx } from "clsx";
import { N, filterMultiBlocks, type LeveledBlock } from "core/genjiko";
import { SIZE, SW, HSW, STEM_BOTTOM, posToX, levelToY, singletonTopY } from "../lib/layout";

const renderBlocks = (
  leveledBlocks: LeveledBlock[],
  color: string,
  opacity: number,
) => {
  const multiBlocks = filterMultiBlocks(leveledBlocks);
  const connectedPositions = new Set<number>();
  for (const blk of multiBlocks) {
    for (const pos of blk.positions) connectedPositions.add(pos);
  }

  return (
    <g fill={color} opacity={opacity}>
      {multiBlocks.map((blk, i) => {
        const hY = levelToY(blk.level) - HSW;
        const left = posToX(blk.max) - HSW;
        const right = posToX(blk.min) + HSW;
        return (
          <g key={`g-${i}`}>
            <rect x={left} y={hY - HSW} width={right - left} height={SW} />
            {blk.positions.map((pos) => (
              <rect
                key={pos}
                x={posToX(pos) - HSW}
                y={levelToY(blk.level) - HSW}
                width={SW}
                height={STEM_BOTTOM - (levelToY(blk.level) - HSW)}
              />
            ))}
          </g>
        );
      })}
      {Array.from({ length: N }, (_, i) => {
        const pos = i + 1;
        if (connectedPositions.has(pos)) return null;
        const top = singletonTopY(pos, multiBlocks, connectedPositions);
        return (
          <rect
            key={`s-${pos}`}
            x={posToX(pos) - HSW}
            y={top}
            width={SW}
            height={STEM_BOTTOM - top}
          />
        );
      })}
    </g>
  );
};

type Props = {
  userBlocks: LeveledBlock[];
  traditionalBlocks: LeveledBlock[];
  className?: string;
};

export const GenjikoOverlay = ({ userBlocks, traditionalBlocks, className }: Props) => (
  <svg
    className={clsx(className)}
    viewBox={`0 0 ${SIZE} ${SIZE}`}
    xmlns="http://www.w3.org/2000/svg"
  >
    {renderBlocks(traditionalBlocks, "#3b82f6", 0.5)}
    {renderBlocks(userBlocks, "#ef4444", 0.5)}
  </svg>
);
