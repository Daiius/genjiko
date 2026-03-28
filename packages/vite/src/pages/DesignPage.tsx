import { useState } from "react";
import { clsx } from "clsx";
import data from "core/data.json";
import { GenjikoTextured } from "../components/GenjikoTextured";
import { bgClassName, defaultBgClassName, fgHref, defaultFgHref } from "../lib/design-themes";

export const DesignPage = () => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const entry = data[selectedIndex];

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      <div className="border-b border-base-300">
        <ul className="menu menu-horizontal flex-wrap px-2 py-1">
          {data.map((d, i) => (
            <li key={d.name}>
              <button
                className={clsx("w-20 justify-center", i === selectedIndex && "active")}
                onClick={() => setSelectedIndex(i)}
              >
                {d.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <div
          key={`bg-${selectedIndex}`}
          className={clsx(
            "absolute -inset-6 bg-[length:auto_100%] bg-repeat-x bg-center animate-bg-reveal",
            bgClassName[entry.id] ?? defaultBgClassName,
          )}
        />
        <div className="relative h-full flex items-center justify-center p-8">
          <GenjikoTextured
            key={selectedIndex}
            rgs={entry.rgs}
            levels={entry.levels}
            textureHref={fgHref[entry.id] ?? defaultFgHref}
            className="max-h-full max-w-full w-auto h-full animate-reveal"
          />
        </div>
      </div>
    </div>
  );
};
