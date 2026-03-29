import { clsx } from "clsx";
import { Link, useParams } from "@tanstack/react-router";
import data from "core/data.json";
import { DesignDefault } from "../components/designs/DesignDefault";
import { designComponent } from "../lib/design-themes";

const dataById = new Map(data.map((d, i) => [d.id, { ...d, index: i }]));

export const DesignPage = () => {
  const { id } = useParams({ strict: false });
  const entry = dataById.get(id ?? "") ?? { ...data[0], index: 0 };
  const Design = designComponent[entry.id] ?? DesignDefault;

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      <div className="border-b border-base-300">
        <ul className="menu menu-horizontal flex-wrap px-2 py-1">
          {data.map((d) => (
            <li key={d.name}>
              <Link
                to="/design/$id"
                params={{ id: d.id }}
                className={clsx(
                  "w-20 justify-center",
                  d.id === entry.id && "active font-bold bg-base-300",
                )}
              >
                {d.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <Design id={entry.id} rgs={entry.rgs} levels={entry.levels} selectedIndex={entry.index} />
      </div>
    </div>
  );
};
