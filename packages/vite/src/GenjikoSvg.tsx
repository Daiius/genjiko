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
const SW = 0.6; // 線幅
const HSW = SW / 2;
const NORM_MAX_LEVEL = 5;

const posToX = (pos: number): number => (N - pos) * 2 + 0.5;

const rules = compose(
  ruleContainedLower,
  ruleCrossingWiderSpanLower,
  ruleCrossingMorePositionsLower,
  ruleCrossingEdgeLower(N),
);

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

// rect ヘルパー: fill ベースなのでサブピクセル隙間が出ない
const vRect = (x: number, top: number, bottom: number) => (
  <rect x={x - HSW} y={top} width={SW} height={bottom - top} />
);
const hRect = (y: number, left: number, right: number) => (
  <rect x={left} y={y - HSW} width={right - left} height={SW} />
);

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
  const lineGap = 2;
  const fullSpacing = levelAreaHeight / (NORM_MAX_LEVEL + 1);
  const topLevelY = stemTop - NORM_MAX_LEVEL * fullSpacing - SW;
  const levelToY = (level: number): number =>
    topLevelY + (NORM_MAX_LEVEL - level) * lineGap;

  // 各 position がどのグループに属するか (複数可)
  const posGroups = new Map<number, Set<number>>();
  multiBlocks.forEach((blk, i) => {
    for (const pos of blk.positions) {
      if (!posGroups.has(pos)) posGroups.set(pos, new Set());
      posGroups.get(pos)!.add(i);
    }
  });

  // シングルトンの上端 y を決定
  const singletonTopY = new Map<number, number>();
  for (let pos = 1; pos <= N; pos++) {
    if (posGroups.has(pos)) continue;
    let lowestBlockingLevel = -1;
    for (const blk of multiBlocks) {
      if (blk.min <= pos && pos <= blk.max && !blk.positions.includes(pos)) {
        if (lowestBlockingLevel < 0 || blk.level < lowestBlockingLevel) {
          lowestBlockingLevel = blk.level;
        }
      }
    }
    singletonTopY.set(pos, lowestBlockingLevel > 0
      ? levelToY(lowestBlockingLevel - 1) - SW
      : 0);
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* グループ: 横線 + 関連縦線を rect で union */}
      {multiBlocks.map((blk, i) => {
        const hY = levelToY(blk.level) - HSW;
        const left = posToX(blk.max) - HSW;
        const right = posToX(blk.min) + HSW;
        return (
          <g key={`g-${i}`} fill="currentColor">
            {hRect(hY, left, right)}
            {blk.positions.map((pos) => {
              const x = posToX(pos);
              return vRect(x, levelToY(blk.level) - HSW, stemBottom);
            })}
          </g>
        );
      })}
      {/* シングルトン */}
      {Array.from({ length: N }, (_, i) => {
        const pos = i + 1;
        if (posGroups.has(pos)) return null;
        const x = posToX(pos);
        const top = singletonTopY.get(pos)!;
        return (
          <rect
            key={`s-${pos}`}
            x={x - HSW} y={top}
            width={SW} height={stemBottom - top}
            fill="currentColor"
          />
        );
      })}
    </svg>
  );
}
