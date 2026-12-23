import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { createHash } from "crypto";
import fs from "fs";
import { defineConfig, type Plugin } from "vite";

/** Writes sw.js with the list of files this build made, so the whole app works offline. */
function serviceWorker(): Plugin {
  return {
    name: "service-worker",
    apply: "build",
    generateBundle(_options, bundle) {
      // Of the fonts only the Latin one is needed offline; devices have their own Hindi font.
      const files = Object.keys(bundle).filter((name) => /\.(js|css)$/.test(name) || /-latin-wght.*\.woff2$/.test(name)).map((name) => `/${name}`);
      const version = createHash("sha256").update(files.join()).digest("hex").slice(0, 12);
      const source = fs.readFileSync("src/sw.js", "utf8").replace("__VERSION__", version).replace("__FILES__", JSON.stringify(files));
      this.emitFile({ type: "asset", fileName: "sw.js", source });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), serviceWorker()],
});
