import { N, filterMultiBlocks, type LeveledBlock } from "core/genjiko";

// viewBox / 線幅
export const SIZE = 9;
export const SW = 0.6;
export const HSW = SW / 2;

// レイアウト
const LINE_GAP = 2;
const NORM_MAX_LEVEL = 5;
export const STEM_BOTTOM = SIZE;
const STEM_TOP = SIZE - 2;
const TOP_LEVEL_Y = STEM_TOP - NORM_MAX_LEVEL * (STEM_TOP / (NORM_MAX_LEVEL + 1)) - SW;

// position (1-based) → SVG x 座標 (線の中心、+0.5 で線幅の中央に配置)
export const posToX = (pos: number): number => (N - pos) * 2 + 0.5;

// level → SVG y 座標 (横線の中心)
export const levelToY = (level: number): number =>
  TOP_LEVEL_Y + (NORM_MAX_LEVEL - level) * LINE_GAP;

// distinct な level 値を NORM_MAX_LEVEL から 1 刻みの連番にマップ
const normalizeLevels = (lvs: number[]): Map<number, number> => {
  const sorted = [...new Set(lvs)].sort((a, b) => a - b);
  const map = new Map<number, number>();
  for (let i = 0; i < sorted.length; i++) {
    map.set(sorted[i], NORM_MAX_LEVEL - (sorted.length - 1 - i));
  }
  return map;
};

// core から受け取った LeveledBlock[] を描画用に正規化
export const normalizeForRendering = (leveled: LeveledBlock[]): LeveledBlock[] => {
  const multi = filterMultiBlocks(leveled);
  if (multi.length === 0) return leveled;
  const lvMap = normalizeLevels(multi.map((b) => b.level));
  return leveled.map((blk) => ({
    ...blk,
    level: blk.positions.length > 1 ? lvMap.get(blk.level)! : 0,
  }));
};

// シングルトンの上端 y: ブロッキングする横線の 1 レベル下に揃える
export const singletonTopY = (
  pos: number,
  multiBlocks: LeveledBlock[],
  connectedPositions: Set<number>,
): number => {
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
