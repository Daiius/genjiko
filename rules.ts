// rules.ts — LeveledBlock[] に対する後処理ルール
//
// 各ルールは LeveledBlock[] を受け取り、level を調整した新しい配列を返す。
// ルールは compose() で合成でき、適用順序を変えて実験できる。

import type { LeveledBlock } from "./genjiko.js";

export type LevelRule = (blocks: LeveledBlock[]) => LeveledBlock[];

/**
 * ルールを順番に適用する。
 */
export function compose(...rules: LevelRule[]): LevelRule {
  return (blocks) => rules.reduce((bs, rule) => rule(bs), blocks);
}

/**
 * 包含ルール: ブロック A の区間 [min,max] が B を完全に包含するとき、
 * A の level が B 以上でなければ level を入れ替える。
 * （外側の横線が高く、内側が低くなるようにする）
 */
export const ruleContainedLower: LevelRule = (blocks) => {
  const result = blocks.map((b) => ({ ...b }));
  const multi = result.filter((b) => b.positions.length > 1);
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
          outer.level <= inner.level
        ) {
          [outer.level, inner.level] = [inner.level, outer.level];
          changed = true;
        }
      }
    }
  }

  return result;
};
