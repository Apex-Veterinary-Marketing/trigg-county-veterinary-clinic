// Live IX2 entrances / hover targets (Trigg County), shared by the page generators.
// Pre-marks the targets in a live page's HTML (WebflowInteractions.astro):
//   data-ix="up|down|left|right|fade|fade-out" (+ data-ix-delay, data-ix-offset,
//   data-ix-min) for IX2 "scroll into view" presets (1000ms outQuart, 100px),
//   data-lift (IX2 "Button Animation"), data-line-hover (IX2 "Line Animation Hover"),
// and drops the IX2 initial inline opacity. The map (ix-map.json) is generated
// from the live interactions data by build-ix-map.mjs.
import fs from "node:fs";

const map = JSON.parse(fs.readFileSync(new URL("./ix-map.json", import.meta.url), "utf8"));

export function markIx(html) {
  const page = html.match(/data-wf-page="([^"]+)"/)?.[1];
  const applies = (t) => !t.page || t.page === page;
  const addAttr = (re, attrs) => { html = html.replace(re, (m) => (m.includes(` ${attrs.split("=")[0]}`) ? m : m.replace(/^<(\w+)/, `<$1 ${attrs}`))); };
  const reFor = (t) => t.wid
    ? new RegExp(`<[a-z0-9]+ [^>]*data-w-id="${t.wid}"[^>]*>`, "g")
    : new RegExp(`<[a-z0-9]+ [^>]*class="(?:[^"]* )?${t.cls.split(".").map((c) => c.replace(/[-]/g, "\\-")).join("(?: [^\"]*)? ")}(?: [^"]*)?"[^>]*>`, "g");
  for (const t of map.entrances.filter(applies)) {
    const attrs = [`data-ix="${t.ix}"`, t.delay && `data-ix-delay="${t.delay}"`, t.offset && `data-ix-offset="${t.offset}"`, t.min && `data-ix-min="${t.min}"`].filter(Boolean).join(" ");
    addAttr(reFor(t), attrs);
  }
  for (const t of map.hovers.filter(applies)) addAttr(reFor(t), t.attr);
  html = html.replace(/(<\w+ data-ix="(?!fade-out)[^"]*"[^>]*?) style="opacity:0"/g, "$1");
  return html;
}
