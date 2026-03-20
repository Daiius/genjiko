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
  const [groupByMatch, setGroupByMatch] = useState(true);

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
  const displayResults = groupByMatch
    ? [...results].sort((a, b) => Number(a.match) - Number(b.match))
    : results;

  return (
    <div className="flex flex-col gap-8 p-8">
      {/* ルール選択パネル */}
      <div className="card bg-base-200">
        <div className="card-body">
          <h2 className="card-title">
            ルール選択
            <div className="badge badge-lg ml-auto">
              {results.every(r => r.match) ? (
                <span className="text-success font-bold">全一致!</span>
              ) : (
                <span>{matchCount} / {results.length} パターン一致</span>
              )}
            </div>
          </h2>
          {/* list-row の checkbox と同じ左側余白がほしいので pl-4 で調整 */}
          <p className="pl-4 text-base-content/75">
            論理パズル・数学的な観点からも源氏香図に親しんでみましょう。
          </p>
          {/* list-row の checkbox と同じ左側余白がほしいので pl-4 で調整 */}
          <p className="pl-4 text-base-content/75">
            源氏構図を正しく生成するルールセットを選択してみましょう。
          </p>
          <ul className="list">
            {ruleRegistry.map((r) => (
              <li key={r.id} className="list-row">
                <label className="label cursor-pointer gap-2">
                  <input
                    type="checkbox"
                    className="checkbox"
                    checked={selectedRuleIds.has(r.id)}
                    onChange={() => toggleRule(r.id)}
                  />
                </label>
                <span className="flex items-center">
                  <span className="font-bold">{r.label}</span>
                  <span className="text-xs opacity-60 ml-1 text-wrap">{r.description}</span>
                </span>
              </li>
            ))}
          </ul>

          {/* 表示方法選択, パターン一致数表示 */}
          <h2 className="card-title">表示オプション</h2>
          {/* list-row の checkbox と同じ左側余白がほしいので pl-4 で調整 */}
          <div className="flex flex-wrap gap-6 pl-4">
            <div className="join">
              <input
                type="radio"
                name="display-mode"
                className="join-item btn btn-sm btn-info btn-soft"
                aria-label="並べて表示"
                checked={displayMode === "side-by-side"}
                onChange={() => setDisplayMode("side-by-side")}
              />
              <input
                type="radio"
                name="display-mode"
                className="join-item btn btn-sm btn-info btn-soft"
                aria-label="重ねて表示"
                checked={displayMode === "overlay"}
                onChange={() => setDisplayMode("overlay")}
              />
            </div>

            <div className="join">
              <input
                type="radio"
                name="display-group-mode"
                className="join-item btn btn-sm btn-info btn-soft"
                aria-label="不一致を先に表示"
                checked={groupByMatch}
                onChange={() => setGroupByMatch(true)}
              />
              <input
                type="radio"
                name="display-group-mode"
                className="join-item btn btn-sm btn-info btn-soft"
                aria-label="物語の順番に表示"
                checked={!groupByMatch}
                onChange={() => setGroupByMatch(false)}
              />
            </div>
          </div>

        </div>
      </div>

      {/* 一致比較 */}
      <div className={clsx(
        "grid",
        displayMode === "side-by-side"
          ? "grid-cols-2 md:grid-cols-4 gap-6 md:gap-8"
          : "grid-cols-4 md:grid-cols-8 gap-6 md:gap-8"
      )}>
        {displayResults.map((r) => (
          <div
            key={r.name}
            className={clsx(
              "flex flex-col gap-2 text-center p-6 pb-4 rounded-lg border",
              r.match ? "border-info/10 bg-info/5" : "border-error/20 bg-error/10"
            )}
          >
            {displayMode === "side-by-side" ? (
              <div className="flex gap-4 justify-evenly">
                <GenjikoSvg 
                  className={clsx(
                    r.match ? "text-info" : "text-error"
                  )}
                  rgs={r.rgs} 
                  blocks={r.userResult} 
                />
                <GenjikoSvg rgs={r.rgs} blocks={r.traditional} />
              </div>
            ) : (
              <GenjikoOverlay
                userBlocks={r.userResult}
                traditionalBlocks={r.traditional}
              />
            )}
            <p className="text-sm">{r.name}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
