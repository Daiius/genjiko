import data from "core/data.json";
import { GenjikoSvg } from "./GenjikoSvg";
import "./App.css";

export const App = () => {
  return (
    <section className="grid grid-cols-4 text-center p-8 gap-8 md:gap-16 lg:gap-32">
      {data.map((entry) => (
        <figure key={entry.name}>
          <GenjikoSvg rgs={entry.rgs} levels={entry.levels} />
          <figcaption className="text-base">{entry.name}</figcaption>
        </figure>
      ))}
    </section>
  );
};
