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
} from "./layout";

// 図柄の形をくり抜くマスク SVG の data URI を生成する
// 白=表示、黒=非表示（図柄部分が透明になる）
export const genjikoMaskDataUri = (rgs: RGS, levels?: number[]): string => {
  const leveledBlocks = normalizeForRendering(toLeveledBlocks(rgs, levels));
  const multiBlocks = filterMultiBlocks(leveledBlocks);

  const connectedPositions = new Set<number>();
  for (const blk of multiBlocks) {
    for (const pos of blk.positions) connectedPositions.add(pos);
  }

  const rects: string[] = [];

  for (const blk of multiBlocks) {
    const hY = levelToY(blk.level) - HSW;
    const left = posToX(blk.max) - HSW;
    const right = posToX(blk.min) + HSW;
    rects.push(`<rect x="${left}" y="${hY - HSW}" width="${right - left}" height="${SW}"/>`);
    for (const pos of blk.positions) {
      const x = posToX(pos) - HSW;
      const y = levelToY(blk.level) - HSW;
      rects.push(`<rect x="${x}" y="${y}" width="${SW}" height="${STEM_BOTTOM - y}"/>`);
    }
  }

  for (let i = 0; i < N; i++) {
    const pos = i + 1;
    if (connectedPositions.has(pos)) continue;
    const top = singletonTopY(pos, multiBlocks, connectedPositions);
    rects.push(
      `<rect x="${posToX(pos) - HSW}" y="${top}" width="${SW}" height="${STEM_BOTTOM - top}"/>`,
    );
  }

  const svg = `<svg viewBox="0 0 ${SIZE} ${SIZE}" xmlns="http://www.w3.org/2000/svg"><rect width="${SIZE}" height="${SIZE}" fill="white"/><g fill="black">${rects.join("")}</g></svg>`;

  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

// 図柄の形だけが不透明な SVG data URI（mask-composite: subtract 用）
export const genjikoShapeDataUri = (rgs: RGS, levels?: number[]): string => {
  const leveledBlocks = normalizeForRendering(toLeveledBlocks(rgs, levels));
  const multiBlocks = filterMultiBlocks(leveledBlocks);

  const connectedPositions = new Set<number>();
  for (const blk of multiBlocks) {
    for (const pos of blk.positions) connectedPositions.add(pos);
  }

  const rects: string[] = [];

  for (const blk of multiBlocks) {
    const hY = levelToY(blk.level) - HSW;
    const left = posToX(blk.max) - HSW;
    const right = posToX(blk.min) + HSW;
    rects.push(`<rect x="${left}" y="${hY - HSW}" width="${right - left}" height="${SW}"/>`);
    for (const pos of blk.positions) {
      const x = posToX(pos) - HSW;
      const y = levelToY(blk.level) - HSW;
      rects.push(`<rect x="${x}" y="${y}" width="${SW}" height="${STEM_BOTTOM - y}"/>`);
    }
  }

  for (let i = 0; i < N; i++) {
    const pos = i + 1;
    if (connectedPositions.has(pos)) continue;
    const top = singletonTopY(pos, multiBlocks, connectedPositions);
    rects.push(
      `<rect x="${posToX(pos) - HSW}" y="${top}" width="${SW}" height="${STEM_BOTTOM - top}"/>`,
    );
  }

  const svg = `<svg viewBox="0 0 ${SIZE} ${SIZE}" xmlns="http://www.w3.org/2000/svg"><g fill="black">${rects.join("")}</g></svg>`;

  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};
