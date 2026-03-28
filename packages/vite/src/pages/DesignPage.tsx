import { useState } from "react";
import { clsx } from "clsx";
import data from "core/data.json";
import { DesignDefault } from "../components/designs/DesignDefault";
import { designComponent } from "../lib/design-themes";

export const DesignPage = () => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const entry = data[selectedIndex];
  const Design = designComponent[entry.id] ?? DesignDefault;

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      <div className="border-b border-base-300">
        <ul className="menu menu-horizontal flex-wrap px-2 py-1">
          {data.map((d, i) => (
            <li key={d.name}>
              <button
                className={clsx(
                  "w-20 justify-center",
                  i === selectedIndex && "active font-bold bg-base-300",
                )}
                onClick={() => setSelectedIndex(i)}
              >
                {d.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <Design id={entry.id} rgs={entry.rgs} levels={entry.levels} selectedIndex={selectedIndex} />
      </div>
    </div>
  );
};
