// rules.ts — LeveledBlock[] に対する後処理ルール
//
// 各ルールは LeveledBlock[] を受け取り、level を調整した新しい配列を返す。
// ルールは compose() で合成でき、適用順序を変えて実験できる。
// 後に適用されるルールが前のルールの結果を上書きするため、
// より一般的なルールを先に、より特殊なルールを後に置く。

import {
  N,
  applyLevels,
  assignLevelsA,
  filterMultiBlocks,
  rgsToBlocks,
  type LeveledBlock,
  type RGS,
} from "./genjiko.ts";

export type LevelRule = (blocks: LeveledBlock[]) => LeveledBlock[];

/**
 * ルールを順番に適用する。
 */
export const compose =
  (...rules: LevelRule[]): LevelRule =>
  (blocks) =>
    rules.reduce((bs, rule) => rule(bs), blocks);

// --- ペア判定ヘルパー ---

const isContained = (a: LeveledBlock, b: LeveledBlock): boolean => a.min <= b.min && a.max >= b.max;

const isCrossing = (a: LeveledBlock, b: LeveledBlock): boolean =>
  !isContained(a, b) && !isContained(b, a) && !(a.max < b.min || b.max < a.min);

/**
 * 交差/包含ペアに対して「どちらが低い level を持つべきか」を判定する関数を受け取り、
 * swap ループを実行する汎用ヘルパー。
 * shouldBeLower(a, b) が a を返したら a を低くする、b なら b を低くする、null なら判定不能。
 */
const makeSwapRule =
  (shouldBeLower: (a: LeveledBlock, b: LeveledBlock) => LeveledBlock | null): LevelRule =>
  (blocks) => {
    const result = blocks.map((b) => ({ ...b }));
    const multi = filterMultiBlocks(result);
    if (multi.length < 2) return result;

    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i < multi.length; i++) {
        for (let j = i + 1; j < multi.length; j++) {
          const lower = shouldBeLower(multi[i], multi[j]);
          if (!lower) continue;
          const higher = lower === multi[i] ? multi[j] : multi[i];
          if (lower.level > higher.level) {
            [lower.level, higher.level] = [higher.level, lower.level];
            changed = true;
          }
        }
      }
    }

    return result;
  };

// --- ルール定義 ---

/**
 * 包含ルール: ブロック A の区間 [min,max] が B を完全に包含するとき、
 * 内側（B）を低くする。（外側の横線が高く、内側が低くなる）
 */
export const ruleContainedLower: LevelRule = makeSwapRule((a, b) => {
  if (isContained(a, b)) return b; // a が外側 → b を低く
  if (isContained(b, a)) return a; // b が外側 → a を低く
  return null;
});

/**
 * 交差時の span ルール: 交差するペアで span が異なる場合、
 * span が広い方を低くする。
 */
export const ruleCrossingWiderSpanLower: LevelRule = makeSwapRule((a, b) => {
  if (!isCrossing(a, b)) return null;
  const spanA = a.max - a.min;
  const spanB = b.max - b.min;
  if (spanA === spanB) return null;
  return spanA > spanB ? a : b;
});

/**
 * 交差時の縦線数ルール: 交差するペアで positions 数が異なる場合、
 * 多い方を低くする。
 */
export const ruleCrossingMorePositionsLower: LevelRule = makeSwapRule((a, b) => {
  if (!isCrossing(a, b)) return null;
  if (a.positions.length === b.positions.length) return null;
  return a.positions.length > b.positions.length ? a : b;
});

/**
 * 端接触ルール: 交差するペアのうち同 positions 数で、
 * 片方だけが pos N（最後のアイテム、図の左端）を含む場合、そちらを低くする。
 */
export const ruleCrossingEdgeLower = (n: number): LevelRule =>
  makeSwapRule((a, b) => {
    if (!isCrossing(a, b)) return null;
    if (a.positions.length !== b.positions.length) return null;
    const aEdge = a.positions.includes(n);
    const bEdge = b.positions.includes(n);
    if (aEdge === bEdge) return null;
    return aEdge ? a : b;
  });

export const defaultRules: LevelRule = compose(
  ruleContainedLower,
  ruleCrossingWiderSpanLower,
  ruleCrossingMorePositionsLower,
  ruleCrossingEdgeLower(N),
);

/**
 * RGS + オプションの levels から LeveledBlock[] を返す単一エントリポイント。
 * levels が指定されればそれを適用、なければアルゴリズム + defaultRules で計算。
 */
export const toLeveledBlocks = (rgs: RGS, levels?: number[]): LeveledBlock[] => {
  const blocks = rgsToBlocks(rgs);
  if (levels && levels.length > 0) {
    return applyLevels(rgs, blocks, levels);
  }
  return defaultRules(assignLevelsA(blocks));
};

/**
 * 指定されたルールの組み合わせで LeveledBlock[] を計算する。
 * ルールが空なら assignLevelsA の結果をそのまま返す。
 */
export const toLeveledBlocksWithRules = (rgs: RGS, rules: LevelRule[]): LeveledBlock[] => {
  const blocks = rgsToBlocks(rgs);
  const leveled = assignLevelsA(blocks);
  return rules.length > 0 ? compose(...rules)(leveled) : leveled;
};

export const ruleRegistry = [
  {
    id: "contained",
    label: "包含ルール",
    description: "外側を高く、内側を低く",
    rule: ruleContainedLower,
  },
  {
    id: "wider-span",
    label: "交差 span ルール",
    description: "span が広い方を低く",
    rule: ruleCrossingWiderSpanLower,
  },
  {
    id: "more-positions",
    label: "交差 positions ルール",
    description: "縦線が多い方を低く",
    rule: ruleCrossingMorePositionsLower,
  },
  {
    id: "edge",
    label: "端接触ルール",
    description: "端に触れる方を低く",
    rule: ruleCrossingEdgeLower(N),
  },
] as const;
