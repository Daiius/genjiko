import data from "core/data.json";
import GenjikoSvg from "./GenjikoSvg";
import "./App.css";

function App() {
  return (
    <section style={{
      display: "flex",
      flexWrap: "wrap",
      gap: "1.5rem",
      padding: "2rem",
    }}>
      {data.map((entry) => (
        <figure key={entry.name} style={{ textAlign: "center", margin: 0 }}>
          <GenjikoSvg rgs={entry.rgs} levels={entry.levels} size={80} />
          <figcaption style={{ fontSize: "0.75rem" }}>{entry.name}</figcaption>
        </figure>
      ))}
    </section>
  );
}

export default App;
