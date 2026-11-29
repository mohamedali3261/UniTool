import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
/** One canonical cursor sheet, also available to unbundled public HTML tools. */
export function siteCursorsPlugin(): Plugin {
  const css = () =>
    readFileSync(resolve(process.cwd(), "src/styles/site-cursors.css"), "utf8");
  return {
    name: "unitool-site-cursors",
    configureServer(server) {
      server.middlewares.use("/site-cursors.css", (_req, res) => {
        res.setHeader("Content-Type", "text/css; charset=utf-8");
        res.end(css());
      });
    },
    transformIndexHtml: {
      order: "post",
      handler: () => [
        {
          tag: "link",
          attrs: { rel: "stylesheet", href: "/site-cursors.css" },
          injectTo: "head",
        },
      ],
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "site-cursors.css",
        source: css(),
      });
    },
  };
}
