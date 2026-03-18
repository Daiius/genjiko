import { clsx } from "clsx";
import {
  N,
  rgsToBlocks,
  assignLevelsA,
  filterMultiBlocks,
  multiBlocksByLabelOrder,
  type LeveledBlock,
  type RGS,
} from "core/genjiko";
import { defaultRules } from "core/rules";

const SIZE = 9;
const SW = 0.6; // 線幅
const HSW = SW / 2;
const LINE_GAP = 2; // 縦線同士の間隔 = 横線同士の間隔
const NORM_MAX_LEVEL = 5;

// position (1-based) → SVG x 座標 (線の中心、+0.5 で線幅の中央に配置)
const posToX = (pos: number): number => (N - pos) * 2 + 0.5;

// レイアウト定数
const STEM_BOTTOM = SIZE;
const STEM_TOP = SIZE - 2;
const TOP_LEVEL_Y = STEM_TOP - NORM_MAX_LEVEL * (STEM_TOP / (NORM_MAX_LEVEL + 1)) - SW;
const levelToY = (level: number): number =>
  TOP_LEVEL_Y + (NORM_MAX_LEVEL - level) * LINE_GAP;

const normalizeLevels = (lvs: number[]): Map<number, number> => {
  const sorted = [...new Set(lvs)].sort((a, b) => a - b);
  const map = new Map<number, number>();
  for (let i = 0; i < sorted.length; i++) {
    map.set(sorted[i], NORM_MAX_LEVEL - (sorted.length - 1 - i));
  }
  return map;
};

const buildLeveledBlocks = (rgs: RGS, levels?: number[]): LeveledBlock[] => {
  const blocks = rgsToBlocks(rgs);
  if (levels && levels.length > 0) {
    const multi = multiBlocksByLabelOrder(rgs, blocks);
    const lvMap = normalizeLevels(levels);
    return blocks.map((blk) => {
      const idx = multi.indexOf(blk);
      return { ...blk, level: idx >= 0 ? lvMap.get(levels[idx])! : 0 };
    });
  }
  const leveled = defaultRules(assignLevelsA(blocks));
  const multi = filterMultiBlocks(leveled);
  if (multi.length === 0) return leveled;
  const lvMap = normalizeLevels(multi.map((b) => b.level));
  return leveled.map((blk) => ({
    ...blk,
    level: blk.positions.length > 1 ? lvMap.get(blk.level)! : 0,
  }));
};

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
  className?: string;
};

export const GenjikoSvg = ({ rgs, levels, className }: Props) => {
  const leveledBlocks = buildLeveledBlocks(rgs, levels);
  const multiBlocks = filterMultiBlocks(leveledBlocks);

  // グループに属する position の集合
  const connectedPositions = new Set<number>();
  for (const blk of multiBlocks) {
    for (const pos of blk.positions) connectedPositions.add(pos);
  }

  // シングルトンの上端 y: ブロッキングする横線の 1 レベル下に揃える
  const singletonTopY = (pos: number): number => {
    let lowestBlockingLevel = -1;
    for (const blk of multiBlocks) {
      if (blk.min <= pos && pos <= blk.max && !connectedPositions.has(pos)) {
        if (lowestBlockingLevel < 0 || blk.level < lowestBlockingLevel) {
          lowestBlockingLevel = blk.level;
        }
      }
    }
    return lowestBlockingLevel > 0 ? levelToY(lowestBlockingLevel - 1) - SW : 0;
  };

  return (
    <svg
      className={clsx(className)}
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
            {blk.positions.map((pos) =>
              vRect(posToX(pos), levelToY(blk.level) - HSW, STEM_BOTTOM),
            )}
          </g>
        );
      })}
      {/* シングルトン */}
      {Array.from({ length: N }, (_, i) => {
        const pos = i + 1;
        if (connectedPositions.has(pos)) return null;
        return (
          <g key={`s-${pos}`} fill="currentColor">
            {vRect(posToX(pos), singletonTopY(pos), STEM_BOTTOM)}
          </g>
        );
      })}
    </svg>
  );
};
