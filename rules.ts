// rules.ts — LeveledBlock[] に対する後処理ルール
//
// 各ルールは LeveledBlock[] を受け取り、level を調整した新しい配列を返す。
// ルールは compose() で合成でき、適用順序を変えて実験できる。

import { filterMultiBlocks, type LeveledBlock } from "./genjiko.ts";

export type LevelRule = (blocks: LeveledBlock[]) => LeveledBlock[];

/**
 * ルールを順番に適用する。
 */
export const compose = (...rules: LevelRule[]): LevelRule =>
  (blocks) => rules.reduce((bs, rule) => rule(bs), blocks);

/**
 * 包含ルール: ブロック A の区間 [min,max] が B を完全に包含するとき、
 * A の level が B より高くなければ level を入れ替える。
 * （外側の横線が高く、内側が低くなるようにする）
 */
export const ruleContainedLower: LevelRule = (blocks) => {
  const result = blocks.map((b) => ({ ...b }));
  const multi = filterMultiBlocks(result);
  if (multi.length < 2) return result;

  // 全ペアについて包含関係をチェックし、違反があれば swap
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < multi.length; i++) {
      for (let j = 0; j < multi.length; j++) {
        if (i === j) continue;
        const outer = multi[i];
        const inner = multi[j];
        if (
          outer.min <= inner.min &&
          outer.max >= inner.max &&
          outer.level < inner.level
        ) {
          [outer.level, inner.level] = [inner.level, outer.level];
          changed = true;
        }
      }
    }
  }

  return result;
};

/**
 * 交差時の縦線数ルール: 包含関係がなく区間が交差するペアについて、
 * positions の数（縦線数）が多い方が低い level を持つようにする。
 */
export const ruleCrossingMorePositionsLower: LevelRule = (blocks) => {
  const result = blocks.map((b) => ({ ...b }));
  const multi = filterMultiBlocks(result);
  if (multi.length < 2) return result;

  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < multi.length; i++) {
      for (let j = i + 1; j < multi.length; j++) {
        const a = multi[i];
        const b = multi[j];

        // 包含関係がある場合はスキップ（ruleContainedLower の管轄）
        if (a.min <= b.min && a.max >= b.max) continue;
        if (b.min <= a.min && b.max >= a.max) continue;

        // 区間が交差していない場合もスキップ
        if (a.max < b.min || b.max < a.min) continue;

        // 縦線数が同じ場合はスキップ
        if (a.positions.length === b.positions.length) continue;

        // 縦線が多い方が低い level を持つべき
        const morePos = a.positions.length > b.positions.length ? a : b;
        const lessPos = a.positions.length > b.positions.length ? b : a;
        if (morePos.level > lessPos.level) {
          [morePos.level, lessPos.level] = [lessPos.level, morePos.level];
          changed = true;
        }
      }
    }
  }

  return result;
};
