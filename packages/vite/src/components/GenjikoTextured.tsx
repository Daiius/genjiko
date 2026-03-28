import { clsx } from "clsx";
import { N, filterMultiBlocks, type RGS } from "core/genjiko";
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
} from "../lib/layout";

type Props = {
  rgs: RGS;
  levels?: number[];
  textureHref?: string;
  className?: string;
};

export const GenjikoTextured = ({
  rgs,
  levels,
  textureHref = "/paper-gradation.webp",
  className,
}: Props) => {
  const leveledBlocks = normalizeForRendering(toLeveledBlocks(rgs, levels));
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
    >
      <defs>
        <clipPath id="genjiko-clip">
          {multiBlocks.flatMap((blk, i) => {
            const hY = levelToY(blk.level) - HSW;
            const left = posToX(blk.max) - HSW;
            const right = posToX(blk.min) + HSW;
            return [
              <rect key={`h-${i}`} x={left} y={hY - HSW} width={right - left} height={SW} />,
              ...blk.positions.map((pos) => (
                <rect
                  key={`v-${i}-${pos}`}
                  x={posToX(pos) - HSW}
                  y={levelToY(blk.level) - HSW}
                  width={SW}
                  height={STEM_BOTTOM - (levelToY(blk.level) - HSW)}
                />
              )),
            ];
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
        </clipPath>
      </defs>
      <image
        href={textureHref}
        x="0"
        y="0"
        width={SIZE}
        height={SIZE}
        preserveAspectRatio="xMidYMid slice"
        clipPath="url(#genjiko-clip)"
      />
    </svg>
  );
};
