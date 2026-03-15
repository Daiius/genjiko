// main.ts — ASCII レンダリング + CLI エントリポイント

import * as fs from "fs";
import {
  assertRgs,
  assignLevelsA,
  enumerateRgs,
  generateAllGenjikoPatterns,
  rgsToBlocks,
  rgsToLeveledBlocksA,
  type Block,
  type LeveledBlock,
  type RGS,
} from "./genjiko.js";
import { compose, ruleContainedLower } from "./rules.js";

const N = 5;
const GRID_WIDTH = 9; // 列 0,2,4,6,8 にポジション配置、奇数列は横線ギャップ
const STEM_HEIGHT = 2; // 縦線根元の高さ

// ポジション(1-based) → グリッド列(0-based)
function posToCol(pos: number): number {
  return (N - pos) * 2;
}

/**
 * 1パターンの ASCII アートを生成する。
 * 返り値: 行の配列（各行は GRID_WIDTH 文字）
 */
function renderPattern(blocks: LeveledBlock[]): string[] {
  // maxLevel: 横線を持つブロック（要素数 > 1）のレベル最大値
  const multiBlocks = blocks.filter((b) => b.positions.length > 1);
  const maxLevel = multiBlocks.length > 0 ? Math.max(...multiBlocks.map((b) => b.level)) : 0;

  const totalRows = maxLevel + STEM_HEIGHT;
  // グリッド初期化（スペース埋め）
  const grid: string[][] = [];
  for (let r = 0; r < totalRows; r++) {
    grid.push(new Array(GRID_WIDTH).fill(" "));
  }

  // 各ポジションの縦線がどのレベルまで伸びるか決定
  // → そのポジションが属するブロックのうち、最大レベル（複数要素ブロックのみ）
  const posMaxLevel = new Array(N + 1).fill(0); // 1-indexed
  for (const blk of multiBlocks) {
    for (const pos of blk.positions) {
      posMaxLevel[pos] = Math.max(posMaxLevel[pos], blk.level);
    }
  }

  // 行インデックス: 0 が最上段（最高レベル）、maxLevel-1 が level=1 の行、
  // maxLevel 〜 maxLevel+STEM_HEIGHT-1 が根元
  // level L の横線 → row = maxLevel - L

  // 横線情報をグリッドに書き込み
  // hLineAt[row][col] = true なら、その位置に横線がある
  const hLineAt: boolean[][] = [];
  for (let r = 0; r < totalRows; r++) {
    hLineAt.push(new Array(GRID_WIDTH).fill(false));
  }

  for (const blk of multiBlocks) {
    const row = maxLevel - blk.level;
    const colLeft = posToCol(blk.max);
    const colRight = posToCol(blk.min);
    for (let c = colLeft; c <= colRight; c++) {
      hLineAt[row][c] = true;
    }
  }

  // 縦線情報: vLineAt[row][col] = true
  const vLineAt: boolean[][] = [];
  for (let r = 0; r < totalRows; r++) {
    vLineAt.push(new Array(GRID_WIDTH).fill(false));
  }

  for (let pos = 1; pos <= N; pos++) {
    const col = posToCol(pos);
    const topLevel = posMaxLevel[pos];
    // 縦線は根元（最下行）から topLevel の行まで伸びる
    // topLevel=0 のシングルトンは根元のみ
    const topRow = topLevel > 0 ? maxLevel - topLevel : maxLevel; // topLevel=0 → 根元開始行
    const bottomRow = totalRows - 1;
    for (let r = topRow; r <= bottomRow; r++) {
      vLineAt[r][col] = true;
    }
  }

  // 各セルの Box Drawing 文字を決定
  for (let r = 0; r < totalRows; r++) {
    for (let c = 0; c < GRID_WIDTH; c++) {
      const hasV = vLineAt[r][c];
      const hasH = hLineAt[r][c];

      if (!hasV && !hasH) continue;

      const U = hasV && r > 0 && vLineAt[r - 1][c];
      const D = hasV && r < totalRows - 1 && vLineAt[r + 1][c];
      const L = hasH && c > 0 && hLineAt[r][c - 1];
      const R = hasH && c < GRID_WIDTH - 1 && hLineAt[r][c + 1];

      grid[r][c] = boxChar(U, D, L, R);
    }
  }

  return grid.map((row) => row.join(""));
}

/**
 * 上下左右の接続状態から Box Drawing 文字を返す
 */
function boxChar(U: boolean, D: boolean, L: boolean, R: boolean): string {
  const key = (U ? 8 : 0) | (D ? 4 : 0) | (L ? 2 : 0) | (R ? 1 : 0);
  switch (key) {
    // U=0, D=1, L=0, R=1 → ┌
    case 0b0101:
      return "┌";
    // U=0, D=1, L=1, R=0 → ┐
    case 0b0110:
      return "┐";
    // U=0, D=1, L=1, R=1 → ┬
    case 0b0111:
      return "┬";
    // U=1, D=1, L=0, R=0 → │
    case 0b1100:
      return "│";
    // U=0, D=0, L=1, R=1 → ─
    case 0b0011:
      return "─";
    // U=1, D=1, L=1, R=1 → ┼
    case 0b1111:
      return "┼";
    // U=1, D=1, L=0, R=1 → ├
    case 0b1101:
      return "├";
    // U=1, D=1, L=1, R=0 → ┤
    case 0b1110:
      return "┤";
    // U=1, D=0, L=0, R=1 → └
    case 0b1001:
      return "└";
    // U=1, D=0, L=1, R=0 → ┘
    case 0b1010:
      return "┘";
    // U=1, D=0, L=1, R=1 → ┴
    case 0b1011:
      return "┴";
    // U=0, D=1, L=0, R=0 → │ (下のみ)
    case 0b0100:
      return "│";
    // U=1, D=0, L=0, R=0 → │ (上のみ)
    case 0b1000:
      return "│";
    default:
      return " ";
  }
}

// --- 汎用グリッド表示 ---

function printGrid(items: { label: string; blocks: LeveledBlock[] }[], colsPerRow: number) {
  const PAD = 2;

  for (let start = 0; start < items.length; start += colsPerRow) {
    const chunk = items.slice(start, start + colsPerRow);

    // 各パターンをレンダリング
    const rendered = chunk.map((item) => renderPattern(item.blocks));

    // 最大行数を揃える
    const maxRows = Math.max(...rendered.map((r) => r.length));
    for (const lines of rendered) {
      while (lines.length < maxRows) {
        lines.unshift(" ".repeat(GRID_WIDTH)); // 上にパディング
      }
    }

    // ラベル行
    const labelLine = chunk
      .map((item) => {
        const label = item.label;
        return label.padStart(Math.floor((GRID_WIDTH + label.length) / 2)).padEnd(GRID_WIDTH);
      })
      .join(" ".repeat(PAD));
    console.log(labelLine);

    // パターン行
    for (let r = 0; r < maxRows; r++) {
      const line = rendered.map((lines) => lines[r]).join(" ".repeat(PAD));
      console.log(line);
    }

    console.log(); // グループ間の空行
  }
}

// --- data.json 読み込み ---

function loadData(): { name: string; rgs: number[]; levels?: number[] }[] {
  const raw = fs.readFileSync(new URL("./data.json", import.meta.url), "utf-8");
  return JSON.parse(raw);
}

// --- サブコマンド ---

function commandDefault() {
  const data = loadData();
  const items = data.map((entry) => ({
    label: entry.name,
    blocks: rgsToLeveledBlocksA(entry.rgs),
  }));
  printGrid(items, 5);
}

function commandAll() {
  const patterns = generateAllGenjikoPatterns();
  const items = patterns.map((p, i) => ({
    label: String(i + 1),
    blocks: p.blocks,
  }));
  printGrid(items, 5);
}

function commandValidate() {
  const data = loadData();
  const errors: string[] = [];

  // 1. 件数チェック
  if (data.length !== 52) {
    errors.push(`件数エラー: ${data.length}件（52件であるべき）`);
  }

  // 2. RGS 形式チェック
  for (const entry of data) {
    if (entry.rgs.length !== 5) {
      errors.push(`${entry.name}: RGS の長さが ${entry.rgs.length}（5であるべき）`);
      continue;
    }
    try {
      assertRgs(entry.rgs);
    } catch (e) {
      errors.push(`${entry.name}: ${(e as Error).message}`);
    }
  }

  // 3. 重複チェック
  const rgsMap = new Map<string, string[]>();
  for (const entry of data) {
    const key = entry.rgs.join(",");
    const names = rgsMap.get(key);
    if (names) {
      names.push(entry.name);
    } else {
      rgsMap.set(key, [entry.name]);
    }
  }
  for (const [key, names] of rgsMap) {
    if (names.length > 1) {
      errors.push(`重複 RGS [${key}]: ${names.join(", ")}`);
    }
  }

  // 4. 網羅性チェック
  const canonical = enumerateRgs(5);
  const canonicalSet = new Set(canonical.map((r) => r.join(",")));
  const dataSet = new Set(data.map((e) => e.rgs.join(",")));

  for (const entry of data) {
    const key = entry.rgs.join(",");
    if (!canonicalSet.has(key)) {
      errors.push(`${entry.name}: 不正な RGS [${key}]`);
    }
  }

  for (const rgs of canonical) {
    const key = rgs.join(",");
    if (!dataSet.has(key)) {
      errors.push(`未割り当て RGS: [${key}]`);
    }
  }

  // 5. levels チェック
  for (const entry of data) {
    if (!entry.levels) continue;
    const blocks = rgsToBlocks(entry.rgs);
    const multiCount = blocks.filter((b) => b.positions.length > 1).length;

    if (!Array.isArray(entry.levels)) {
      errors.push(`${entry.name}: levels が配列ではありません`);
      continue;
    }
    if (entry.levels.length !== multiCount) {
      errors.push(
        `${entry.name}: levels の長さが ${entry.levels.length}（複数要素ブロック数 ${multiCount} であるべき）`,
      );
    }
    for (let i = 0; i < entry.levels.length; i++) {
      const v = entry.levels[i];
      if (!Number.isInteger(v) || v < 1) {
        errors.push(`${entry.name}: levels[${i}] = ${v}（1以上の整数であるべき）`);
      }
    }
    // 最小値が1で、使われる値が 1,2,...,max と連続しているか
    if (entry.levels.length > 0 && entry.levels.every((v) => Number.isInteger(v) && v >= 1)) {
      const min = Math.min(...entry.levels);
      if (min !== 1) {
        errors.push(`${entry.name}: levels の最小値が ${min}（1であるべき）`);
      }
      const max = Math.max(...entry.levels);
      const used = new Set(entry.levels);
      for (let v = 1; v <= max; v++) {
        if (!used.has(v)) {
          errors.push(`${entry.name}: levels に ${v} が無く飛びがあります（使用値: ${[...used].sort().join(",")}）`);
          break;
        }
      }
    }
  }

  // 結果出力
  if (errors.length === 0) {
    const levelsCount = data.filter((e) => e.levels).length;
    const levelsOk = levelsCount === 52 ? "全件正常" : `${levelsCount}/52件`;
    console.log(
      `OK: data.json は正常です（52件、重複なし、全パターン網羅、levels ${levelsOk}）`,
    );
    process.exit(0);
  } else {
    console.error("data.json に問題があります:");
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
}

function applyLevels(blocks: Block[], levels: number[]): LeveledBlock[] {
  const multiBlocks = blocks.filter((b) => b.positions.length > 1);
  return multiBlocks.map((blk, i) => ({ ...blk, level: levels[i] }));
}

function printComparison(
  name: string,
  rgs: number[],
  algoBlocks: LeveledBlock[],
  tradBlocks: LeveledBlock[],
) {
  const algoLines = renderPattern(algoBlocks);
  const tradLines = renderPattern(tradBlocks);

  const maxRows = Math.max(algoLines.length, tradLines.length);
  while (algoLines.length < maxRows) algoLines.unshift(" ".repeat(GRID_WIDTH));
  while (tradLines.length < maxRows) tradLines.unshift(" ".repeat(GRID_WIDTH));

  const GAP = "   ";
  console.log(`  ${name} [${rgs.join(",")}]`);

  const labelAlgo = "算出".padStart(Math.floor((GRID_WIDTH + 4) / 2)).padEnd(GRID_WIDTH);
  const labelTrad = "伝統".padStart(Math.floor((GRID_WIDTH + 4) / 2)).padEnd(GRID_WIDTH);
  console.log(labelAlgo + GAP + labelTrad);

  for (let r = 0; r < maxRows; r++) {
    console.log(algoLines[r] + GAP + tradLines[r]);
  }
  console.log();
}

function levelsMatch(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function getMultiLevels(blocks: LeveledBlock[]): number[] {
  return blocks.filter((b) => b.positions.length > 1).map((b) => b.level);
}

function commandCompare() {
  const data = loadData();
  const rules = compose(ruleContainedLower);

  let baseDiff = 0;
  let rulesDiff = 0;
  let totalCount = 0;

  for (const entry of data) {
    if (!entry.levels) continue;
    totalCount++;

    const blocks = rgsToBlocks(entry.rgs);
    const algoBlocks = assignLevelsA(blocks);
    const rulesBlocks = rules(algoBlocks);
    const trad = entry.levels;

    const algoMatch = levelsMatch(getMultiLevels(algoBlocks), trad);
    const rulesMatch = levelsMatch(getMultiLevels(rulesBlocks), trad);

    if (!algoMatch) baseDiff++;
    if (!rulesMatch) rulesDiff++;

    if (!rulesMatch) {
      const tradBlocks = applyLevels(blocks, trad);
      printComparison(entry.name, entry.rgs, rulesBlocks, tradBlocks);
    }
  }

  console.log(`ベース: ${baseDiff}/${totalCount} パターンが異なります`);
  console.log(`ルール適用後: ${rulesDiff}/${totalCount} パターンが異なります`);
}

// --- ルーティング ---

const subcommand = process.argv[2];

switch (subcommand) {
  case undefined:
    commandDefault();
    break;
  case "all":
    commandAll();
    break;
  case "validate":
    commandValidate();
    break;
  case "compare":
    commandCompare();
    break;
  default:
    console.error(`Unknown subcommand: ${subcommand}`);
    console.error("Usage: tsx main.ts [all|validate|compare]");
    process.exit(1);
}
