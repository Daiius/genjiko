import { clsx } from "clsx";
import { N, filterMultiBlocks, type LeveledBlock, type RGS } from "core/genjiko";
import { toLeveledBlocks } from "core/rules";
import {
  SIZE,
  SW,
  HSW,
  STEM_BOTTOM,
  posToX,
  levelToY,
  normalizeForRendering,
  singletonTopY,
} from "./lib/layout";

const vRect = (x: number, top: number, bottom: number) => (
  <rect x={x - HSW} y={top} width={SW} height={bottom - top} />
);
const hRect = (y: number, left: number, right: number) => (
  <rect x={left} y={y - HSW} width={right - left} height={SW} />
);

type Props = {
  rgs: RGS;
  levels?: number[];
  blocks?: LeveledBlock[];
  className?: string;
};

export const GenjikoSvg = ({ rgs, levels, blocks, className }: Props) => {
  const leveledBlocks = blocks ?? normalizeForRendering(toLeveledBlocks(rgs, levels));
  const multiBlocks = filterMultiBlocks(leveledBlocks);

  const connectedPositions = new Set<number>();
  for (const blk of multiBlocks) {
    for (const pos of blk.positions) connectedPositions.add(pos);
  }

  return (
    <svg
      className={clsx(className)}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      xmlns="http://www.w3.org/2000/svg"
      // 縦線と横線が重なる角付近でサブピクセルレンダリングにより線が太く見える問題への対処
      shapeRendering="crispEdges"
    >
      {multiBlocks.map((blk, i) => {
        const hY = levelToY(blk.level) - HSW;
        const left = posToX(blk.max) - HSW;
        const right = posToX(blk.min) + HSW;
        return (
          <g key={`g-${i}`} fill="currentColor">
            {hRect(hY, left, right)}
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
        return (
          <g key={`s-${pos}`} fill="currentColor">
            {vRect(posToX(pos), singletonTopY(pos, multiBlocks, connectedPositions), STEM_BOTTOM)}
          </g>
        );
      })}
    </svg>
  );
};
