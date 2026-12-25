import { readFileSync } from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";

/** Every HTML entry reachable from SiteNavbar shares the homepage preloader. */
export const NAVBAR_HTML_ENTRIES = new Set([
  "index.html",
  "app.html",
  "product-studio/index.html",
  "font-lab/index.html",
  "designcraft.html",
  "colors.html",
  "palette-preview.html",
  "mohamed-ali.html",
  "video-studio.html",
  "logo-designer/index.html",
  "unitool-svg.html",
  "teacher-board/index.html",
  "excel-studio/index.html",
  "cv-studio/index.html",
  "the-audio-reader.html",
  "storage.html",
]);

const PRELOADER_INIT_SCRIPT = `<script>(function(){var el=document.getElementById("home-preloader");if(!el)return;try{var p=window.location.pathname||"";var t="light";if(p.indexOf("/designcraft")===0){t=localStorage.getItem("designcraft_theme_v1")==="dark"?"dark":"light";}else if(p.indexOf("/video-studio")===0){t=(localStorage.getItem("unitool.video.theme.v1")||localStorage.getItem("designcraft_theme_v1"))==="dark"?"dark":"light";}else if(p.indexOf("/app")===0){var av=[localStorage.getItem("unitool.tools.theme.v1"),localStorage.getItem("designcraft_theme_v1"),localStorage.getItem("unitool.video.theme.v1")];for(var ai=0;ai<av.length;ai++){if(av[ai]==="light"||av[ai]==="dark"){t=av[ai];break;}}}else if(p.indexOf("/logo-designer")===0){var lv=[localStorage.getItem("logo-designer-theme"),localStorage.getItem("unitool.tools.theme.v1"),localStorage.getItem("designcraft_theme_v1"),localStorage.getItem("unitool.video.theme.v1")];for(var li=0;li<lv.length;li++){if(lv[li]==="light"||lv[li]==="dark"){t=lv[li];break;}}}else if(p.indexOf("/product-studio")===0){t="dark";}else if(p.indexOf("/font-lab")===0){t="light";}else if(p.indexOf("/the-audio-reader")===0){var rr=localStorage.getItem("sawti_reader_settings_v1");t=rr&&JSON.parse(rr).theme==="light"?"light":"dark";}else{var pk="";if(p.indexOf("/palette-preview")===0||p.indexOf("/colors")===0)pk="unitool.colors.theme.v1";else if(p.indexOf("/mohamed-ali")===0)pk="unitool.portfolio.theme.v1";else if(p.indexOf("/excel-studio")===0)pk="unitool.excel.theme.v1";else if(p.indexOf("/cv-studio")===0)pk="unitool.cv.theme.v1";else if(p.indexOf("/teacher-board")===0)pk="unitool.teacher-board.theme.v1";else if(p.indexOf("/unitool-svg")===0)pk="unitool.svg.theme.v1";else if(p.indexOf("/storage")===0)pk="unitool.storage.theme.v1";var ks=[pk,"unitool.tools.theme.v1","designcraft_theme_v1","unitool.video.theme.v1"];var hit=false;for(var ki=0;ki<ks.length;ki++){if(!ks[ki])continue;var kv=localStorage.getItem(ks[ki]);if(kv==="light"||kv==="dark"){t=kv;hit=true;break;}}if(!hit&&pk==="unitool.svg.theme.v1"){var lg=localStorage.getItem("bloub:theme");if(lg==="nuit")t="dark";else if(lg==="jour")t="light";}}el.setAttribute("data-hp-theme",t);if(localStorage.getItem("unitool-lang")==="ar"){el.setAttribute("data-hp-lang","ar");el.setAttribute("dir","rtl");}}catch(e){}window.addEventListener("load",function(){setTimeout(function(){var cur=document.getElementById("home-preloader");if(!cur||cur.dataset.hpDismissing==="1")return;cur.classList.add("is-done");setTimeout(function(){cur.remove();var s=document.getElementById("home-preloader-style");if(s)s.remove();},320);},3500);});})();</script>`;

export function extractHomepagePreloader(): { styleTag: string; bodyMarkup: string } {
  const homeHtml = readFileSync(path.resolve(process.cwd(), "index.html"), "utf8");
  const styleMatch = homeHtml.match(/<style id="home-preloader-style">[\s\S]*?<\/style>/);
  const bodyMatch = homeHtml.match(
    /<!-- home-preloader:start -->\s*([\s\S]*?)\s*<!-- home-preloader:end -->/,
  );
  if (!styleMatch || !bodyMatch) {
    throw new Error("Could not extract #home-preloader markup/style from index.html");
  }
  return {
    styleTag: styleMatch[0],
    bodyMarkup: bodyMatch[1],
  };
}

function resolveEntryRelPath(filename: string | undefined, reqPath: string): string {
  if (filename) {
    return path.relative(process.cwd(), filename).replace(/\\/g, "/");
  }
  const clean = reqPath.split("?")[0].replace(/^\/+/, "");
  if (!clean) return "index.html";
  if (clean.endsWith("/")) return `${clean}index.html`;
  return clean;
}

export function sitePreloaderPlugin(): Plugin {
  return {
    name: "unitool-site-preloader",
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        const entry = resolveEntryRelPath(ctx.filename, ctx.path);
        if (!NAVBAR_HTML_ENTRIES.has(entry)) return html;
        if (html.includes('id="home-preloader"')) return html;

        const { styleTag, bodyMarkup } = extractHomepagePreloader();
        let out = html.replace(/<\/head>/i, `${styleTag}</head>`);
        out = out.replace(
          /<body([^>]*)>/i,
          `<body$1>${bodyMarkup}<noscript><style>#home-preloader{display:none!important}</style></noscript>${PRELOADER_INIT_SCRIPT}`,
        );
        return out;
      },
    },
  };
}
