// Build scripts/webflow-replica/ix-map.json from the live site's IX2 data.
//
//   node scripts/webflow-replica/build-ix-map.mjs <webflow schunk .js>
//
// Parses the `Webflow.require("ix2").init({...})` object literal statically
// (@babel/parser — the downloaded bundle is never executed) and keeps what the
// page porter needs (ix.mjs):
//   entrances  SCROLL_INTO_VIEW slide/fade presets → data-ix (+ delay, offset, min width)
//   hovers     "Button Animation" → data-lift; "Line Animation Hover" → data-line-hover
// Element targets are keyed by data-w-id ("page|wid" ids only apply on that page).
import fs from "node:fs";
import path from "node:path";
import { parseExpression } from "@babel/parser";

const [, , bundle] = process.argv;
const s = fs.readFileSync(bundle, "utf8");
const key = 'Webflow.require("ix2").init(';
const i = s.indexOf(key) + key.length;
let d = 0, j = i;
for (; j < s.length; j++) { const c = s[j]; if (c === "{") d++; else if (c === "}") { d--; if (!d) break; } }
const val = (n) => {
  switch (n.type) {
    case "ObjectExpression": return Object.fromEntries(n.properties.map((p) => [p.key.name ?? p.key.value, val(p.value)]));
    case "ArrayExpression": return n.elements.map(val);
    case "StringLiteral": case "NumericLiteral": case "BooleanLiteral": return n.value;
    case "NullLiteral": return null;
    case "UnaryExpression": return n.operator === "!" ? !val(n.argument) : n.operator === "-" ? -val(n.argument) : undefined;
    case "Identifier": return n.name === "undefined" ? undefined : n.name;
    default: throw new Error("unsupported " + n.type);
  }
};
const ix = val(parseExpression(s.slice(i, j + 1)));
const EFFECT = { slideInBottom: "up", slideInTop: "down", slideInLeft: "left", slideInRight: "right", fadeIn: "fade", fadeOut: "fade-out" };
const MIN = { "main": 992, "main,medium": 768, "main,medium,small": 480 };
const LIFT = /^Button Animation( \d+)?$/;
const LINE = /^Line Animation (Services )?Hover( \d+)?$/;
const target = (t) => (t.appliesTo === "CLASS" ? { cls: t.selector.slice(1) } : t.id.includes("|") ? { page: t.id.split("|")[0], wid: t.id.split("|")[1] } : { wid: t.id });
const entrances = [], hovers = [];
for (const e of Object.values(ix.events)) {
  const t = e.target || {};
  if (!["ELEMENT", "CLASS"].includes(t.appliesTo)) continue;
  const list = e.action.config.actionListId;
  const cfg = [].concat(e.config || [])[0] || {};
  if (e.eventTypeId === "SCROLL_INTO_VIEW" && EFFECT[list]) {
    entrances.push({ ...target(t), ix: EFFECT[list], delay: cfg.delay || 0, offset: cfg.scrollOffsetValue || 0, min: MIN[(e.mediaQueries || []).join(",")] || 0 });
  } else if (e.eventTypeId === "MOUSE_OVER") {
    const title = ix.actionLists[list]?.title || "";
    if (LIFT.test(title)) hovers.push({ ...target(t), attr: "data-lift" });
    else if (LINE.test(title)) hovers.push({ ...target(t), attr: "data-line-hover" });
  }
}
const out = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "ix-map.json");
fs.writeFileSync(out, JSON.stringify({ entrances, hovers }, null, 1) + "\n");
console.log(out, entrances.length, "entrances,", hovers.length, "hovers");
