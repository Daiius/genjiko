import {
  rgsToBlocks,
  assignLevelsA,
  filterMultiBlocks,
  multiBlocksByLabelOrder,
  type LeveledBlock,
  type RGS,
} from "core/genjiko";
import {
  compose,
  ruleContainedLower,
  ruleCrossingWiderSpanLower,
  ruleCrossingMorePositionsLower,
  ruleCrossingEdgeLower,
} from "core/rules";

const N = 5;
const SIZE = 9;
const STROKE_WIDTH = 0.6;
const HALF_SW = STROKE_WIDTH / 2;
const NORM_MAX_LEVEL = 5; // 正規化: 全パターンで統一した高さスケール

const posToX = (pos: number): number => (N - pos) * 2 + 0.5;

const rules = compose(
  ruleContainedLower,
  ruleCrossingWiderSpanLower,
  ruleCrossingMorePositionsLower,
  ruleCrossingEdgeLower(N),
);

// distinct な level 値を、最大値が NORM_MAX_LEVEL で 1 ずつ下がる連番にマップ
function normalizeLevels(lvs: number[]): Map<number, number> {
  const sorted = [...new Set(lvs)].sort((a, b) => a - b);
  const map = new Map<number, number>();
  for (let i = 0; i < sorted.length; i++) {
    map.set(sorted[i], NORM_MAX_LEVEL - (sorted.length - 1 - i));
  }
  return map;
}

function buildLeveledBlocks(
  rgs: RGS,
  levels?: number[],
): LeveledBlock[] {
  const blocks = rgsToBlocks(rgs);
  if (levels && levels.length > 0) {
    const multi = multiBlocksByLabelOrder(rgs, blocks);
    const lvMap = normalizeLevels(levels);
    return blocks.map((blk) => {
      const idx = multi.indexOf(blk);
      return { ...blk, level: idx >= 0 ? lvMap.get(levels[idx])! : 0 };
    });
  }
  const leveled = rules(assignLevelsA(blocks));
  const multi = filterMultiBlocks(leveled);
  if (multi.length === 0) return leveled;
  const lvMap = normalizeLevels(multi.map((b) => b.level));
  return leveled.map((blk) => ({
    ...blk,
    level: blk.positions.length > 1 ? lvMap.get(blk.level)! : 0,
  }));
}

type Props = {
  rgs: RGS;
  levels?: number[];
  size?: number;
};

export default function GenjikoSvg({ rgs, levels, size = 120 }: Props) {
  const leveledBlocks = buildLeveledBlocks(rgs, levels);
  const multiBlocks = filterMultiBlocks(leveledBlocks);

  const stemBottom = SIZE;
  const stemTop = SIZE - 2;
  const levelAreaHeight = SIZE - 2;
  const lineGap = 2; // 縦線同士の間隔 = 横線同士の間隔
  const fullSpacing = levelAreaHeight / (NORM_MAX_LEVEL + 1);
  const topLevelY = stemTop - NORM_MAX_LEVEL * fullSpacing - STROKE_WIDTH;
  const levelToY = (level: number): number =>
    topLevelY + (NORM_MAX_LEVEL - level) * lineGap;

  // 各 position の縦線の上端 y を決定
  const posTopY: number[] = new Array(N + 1).fill(stemTop);

  // 横線に接続している position は、最高の横線の高さまで
  for (const blk of multiBlocks) {
    const y = levelToY(blk.level);
    for (const pos of blk.positions) {
      posTopY[pos] = Math.min(posTopY[pos], y);
    }
  }

  // シングルトン: ブロッキングする横線の 1 レベル下の高さに揃える
  // ブロッキングなしなら viewBox 上端 (y=0) まで
  for (let pos = 1; pos <= N; pos++) {
    const isConnected = multiBlocks.some((blk) => blk.positions.includes(pos));
    if (isConnected) continue;

    let lowestBlockingLevel = -1; // ブロッキングする横線のうち最も低いレベル
    for (const blk of multiBlocks) {
      if (blk.min <= pos && pos <= blk.max && !blk.positions.includes(pos)) {
        if (lowestBlockingLevel < 0 || blk.level < lowestBlockingLevel) {
          lowestBlockingLevel = blk.level;
        }
      }
    }
    posTopY[pos] = lowestBlockingLevel > 0
      ? levelToY(lowestBlockingLevel - 1)
      : 0;
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Vertical lines */}
      {Array.from({ length: N }, (_, i) => {
        const pos = i + 1;
        const x = posToX(pos);
        return (
          <line
            key={`v-${pos}`}
            x1={x} y1={posTopY[pos] - (multiBlocks.some((blk) => blk.positions.includes(pos)) ? HALF_SW : STROKE_WIDTH)}
            x2={x} y2={stemBottom}
            stroke="currentColor"
            strokeWidth={STROKE_WIDTH}
          />
        );
      })}
      {/* Horizontal lines */}
      {multiBlocks.map((blk, i) => {
        const y = levelToY(blk.level) - HALF_SW;
        const x1 = posToX(blk.max) - HALF_SW;
        const x2 = posToX(blk.min) + HALF_SW;
        return (
          <line
            key={`h-${i}`}
            x1={x1} y1={y}
            x2={x2} y2={y}
            stroke="currentColor"
            strokeWidth={STROKE_WIDTH}
          />
        );
      })}
    </svg>
  );
}
