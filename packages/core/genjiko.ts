// genjiko.ts
// RGS列挙 -> ブロック化 -> レベル割り当て（区間グラフの貪欲彩色）

export const N = 5;

export type RGS = readonly number[]; // 長さ n の配列（ここでは n=5）
export type Block = {
  // positions は 1..n の位置番号（SVGで縦線の番号にそのまま使う想定）
  positions: number[];
  min: number;
  max: number;
};

export type LeveledBlock = Block & {
  level: number; // 1,2,3...（大きいほど高い横線にする想定）
};

export const filterMultiBlocks = <T extends Block>(blocks: T[]): T[] =>
  blocks.filter((b) => b.positions.length > 1);

/**
 * RGS のラベル出現順でマルチブロックを返す。
 * data.json の levels はこの順序で入力されている。
 */
export const multiBlocksByLabelOrder = (rgs: RGS, blocks: Block[]): Block[] => {
  const multi = filterMultiBlocks(blocks);
  // rgs 中での各ブロックの最初の出現位置（ラベル値の初出位置）
  const firstAppearance = (blk: Block): number => blk.positions[0]! - 1; // 0-based index in rgs
  return [...multi].sort((a, b) => firstAppearance(a) - firstAppearance(b));
};

export const assertRgs = (rgs: number[]) => {
  if (rgs.length === 0) throw new Error("RGS must be non-empty");
  if (rgs[0] !== 1) throw new Error("RGS must start with 1");
  let mx = 1;
  for (let i = 1; i < rgs.length; i++) {
    const ai = rgs[i];
    if (!Number.isInteger(ai) || ai < 1) throw new Error("RGS must be positive integers");
    if (ai > mx + 1)
      throw new Error(`RGS constraint violated at i=${i}: ai=${ai} > max+1=${mx + 1}`);
    mx = Math.max(mx, ai);
  }
};

/**
 * n要素の RGS を全列挙する。n=5 なら 52 個になる。
 * 例: [1,1,2,3,2] など
 */
export const enumerateRgs = (n: number): RGS[] => {
  if (!Number.isInteger(n) || n <= 0) throw new Error("n must be positive integer");

  const out: number[][] = [];
  const a = new Array<number>(n).fill(1);

  const dfs = (i: number, mx: number) => {
    if (i === n) {
      out.push([...a]);
      return;
    }
    // ai ∈ [1 .. mx+1]
    for (let v = 1; v <= mx + 1; v++) {
      a[i] = v;
      dfs(i + 1, Math.max(mx, v));
    }
  };

  a[0] = 1;
  dfs(1, 1);

  // 安全のため（必要なら外してOK）
  for (const r of out) assertRgs(r);

  return out as RGS[];
};

/**
 * RGS -> ブロック（同値類）へ変換
 * rgs[i] が同じものは同じブロック。positions は 1..n の位置番号。
 */
export const rgsToBlocks = (rgs: RGS): Block[] => {
  const n = rgs.length;
  // ラベル値 -> positions
  const map = new Map<number, number[]>();
  for (let i = 0; i < n; i++) {
    const label = rgs[i]!;
    const pos = i + 1; // 1-based
    const arr = map.get(label);
    if (arr) arr.push(pos);
    else map.set(label, [pos]);
  }

  const blocks: Block[] = [];
  for (const positions of map.values()) {
    positions.sort((a, b) => a - b);
    blocks.push({
      positions,
      min: positions[0]!,
      max: positions[positions.length - 1]!,
    });
  }

  // ここでブロックの並び順を固定しておくと「最小ルール」になる
  // - span（max-min）が大きいものを先（外側を優先）にすると見た目が安定しやすい
  // - 同じspanなら min が小さいものを先
  // - さらに同じなら positions の辞書順
  blocks.sort((A, B) => {
    const spanA = A.max - A.min;
    const spanB = B.max - B.min;
    if (spanA !== spanB) return spanB - spanA; // 大きいspanが先
    if (A.min !== B.min) return A.min - B.min;
    const len = Math.min(A.positions.length, B.positions.length);
    for (let i = 0; i < len; i++) {
      const d = A.positions[i]! - B.positions[i]!;
      if (d !== 0) return d;
    }
    return A.positions.length - B.positions.length;
  });

  return blocks;
};

/**
 * 区間の「干渉」を判定。
 * 方式Aなので、区間 [min,max] が重なる（1点でも共有）なら干渉とみなす。
 * ※ 端点共有を干渉扱いにする/しないは、見た目で変えられるポイント。
 */
export const intervalsConflict = (a: Block, b: Block): boolean => !(a.max < b.min || b.max < a.min);

/**
 * ブロックにレベルを割り当てる（方式A：区間グラフの貪欲彩色）。
 * 手順:
 * - ブロック順（rgsToBlocks が固定）に処理
 * - 既存レベルのうち、干渉しない最小レベルを選ぶ
 */
export const assignLevelsA = (blocks: Block[]): LeveledBlock[] => {
  // level -> そのレベルに置いたブロック群
  const levels: Block[][] = [];
  const result: LeveledBlock[] = [];

  for (const blk of blocks) {
    let assigned = false;

    for (let level = 1; level <= levels.length; level++) {
      const placed = levels[level - 1]!;
      // このレベルに既にあるブロック全てと干渉しないなら置ける
      if (placed.every((p) => !intervalsConflict(p, blk))) {
        placed.push(blk);
        result.push({ ...blk, level });
        assigned = true;
        break;
      }
    }

    if (!assigned) {
      // 新しいレベルを作る
      levels.push([blk]);
      result.push({ ...blk, level: levels.length });
    }
  }

  return result;
};

/**
 * まとめ：RGS -> レベル付きブロック
 */
export const rgsToLeveledBlocksA = (rgs: RGS): LeveledBlock[] => assignLevelsA(rgsToBlocks(rgs));

/**
 * data.json の levels 配列を適用して LeveledBlock[] を返す。
 * levels は multiBlocksByLabelOrder の順に対応する。
 */
export const applyLevels = (rgs: RGS, blocks: Block[], levels: number[]): LeveledBlock[] => {
  const multi = multiBlocksByLabelOrder(rgs, blocks);
  return blocks.map((blk) => {
    const idx = multi.indexOf(blk);
    return { ...blk, level: idx >= 0 ? levels[idx] : 0 };
  });
};

// --- 使い方例（n=5で52通り生成） ---
export const generateAllGenjikoPatterns = (): { rgs: RGS; blocks: LeveledBlock[] }[] =>
  enumerateRgs(5).map((rgs) => ({ rgs, blocks: rgsToLeveledBlocksA(rgs) }));
