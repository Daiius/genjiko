import { useState } from "react";
import { clsx } from "clsx";
import data from "core/data.json";
import { filterMultiBlocks, type LeveledBlock } from "core/genjiko";
import { toLeveledBlocks, toLeveledBlocksWithRules, ruleRegistry, type LevelRule } from "core/rules";
import { normalizeForRendering } from "../lib/layout";
import { GenjikoSvg } from "../GenjikoSvg";
import { GenjikoOverlay } from "../components/GenjikoOverlay";

type DisplayMode = "side-by-side" | "overlay";

// 正規化後の LeveledBlock[] から multi-block の levels を抽出して比較
const multiLevelsOf = (blocks: LeveledBlock[]): number[] =>
  filterMultiBlocks(blocks).map((b) => b.level);

const blocksMatch = (a: LeveledBlock[], b: LeveledBlock[]): boolean => {
  const la = multiLevelsOf(a);
  const lb = multiLevelsOf(b);
  return la.length === lb.length && la.every((v, i) => v === lb[i]);
};

export const ComparePage = () => {
  const [selectedRuleIds, setSelectedRuleIds] = useState<Set<string>>(new Set());
  const [displayMode, setDisplayMode] = useState<DisplayMode>("side-by-side");

  const selectedRules = ruleRegistry.filter((r) => selectedRuleIds.has(r.id)).map((r) => r.rule) as LevelRule[];

  const toggleRule = (id: string) => {
    setSelectedRuleIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const results = data.map((entry) => {
    const traditional = normalizeForRendering(toLeveledBlocks(entry.rgs, entry.levels));
    const userResult = normalizeForRendering(toLeveledBlocksWithRules(entry.rgs, selectedRules));
    const match = blocksMatch(traditional, userResult);
    return { ...entry, traditional, userResult, match };
  });

  const matchCount = results.filter((r) => r.match).length;

  return (
    <div className="p-8">
      {/* ルール選択パネル */}
      <div className="card bg-base-200 p-6 mb-8">
        <h2 className="card-title mb-4">ルール選択</h2>
        <div className="flex flex-wrap gap-4 mb-4">
          {ruleRegistry.map((r) => (
            <label key={r.id} className="label cursor-pointer gap-2">
              <input
                type="checkbox"
                className="checkbox"
                checked={selectedRuleIds.has(r.id)}
                onChange={() => toggleRule(r.id)}
              />
              <span className="label-text">
                <span className="font-bold">{r.label}</span>
                <span className="text-xs opacity-60 ml-1">{r.description}</span>
              </span>
            </label>
          ))}
        </div>

        {/* 表示方法選択, パターン一致数表示 */}
        <div className="flex items-center gap-4">
          <div className="join">
            <input
              type="radio"
              name="display-mode"
              className="join-item btn btn-info btn-outline"
              aria-label="並べて表示"
              checked={displayMode === "side-by-side"}
              onChange={() => setDisplayMode("side-by-side")}
            />
            <input
              type="radio"
              name="display-mode"
              className="join-item btn btn-info btn-outline"
              aria-label="重ねて表示"
              checked={displayMode === "overlay"}
              onChange={() => setDisplayMode("overlay")}
            />
          </div>

          <div className="badge badge-lg">
            {matchCount === 52 ? (
              <span className="text-success font-bold">全一致!</span>
            ) : (
              <span>{matchCount}/52 パターン一致</span>
            )}
          </div>
        </div>
      </div>

      {/* 一致比較 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
        {results.map((r) => (
          <div
            key={r.name}
            className={clsx("text-center p-2 rounded-lg border border-primary-content/20", !r.match && "bg-error/50")}
          >
            {displayMode === "side-by-side" ? (
              <div className="flex gap-4 justify-evenly">
                <GenjikoSvg rgs={r.rgs} blocks={r.userResult} className="w-16" />
                <GenjikoSvg rgs={r.rgs} blocks={r.traditional} className="w-16" />
              </div>
            ) : (
              <GenjikoOverlay
                userBlocks={r.userResult}
                traditionalBlocks={r.traditional}
                className="w-24 mx-auto"
              />
            )}
            <p className="text-sm mt-1">{r.name}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
