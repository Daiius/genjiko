import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import babel from "@rolldown/plugin-babel";
import { createRequire } from "module";
import path from "path";

const require = createRequire(import.meta.url);

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    babel({
      plugins: [require.resolve("babel-plugin-react-compiler")],
      include: ["**/*.tsx"],
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "core": path.resolve(__dirname, "../core"),
    },
  },
});
