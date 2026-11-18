// Port a section of a live Webflow page into Astro markup (Trigg County replica).
//
//   node scripts/webflow-replica/port.mjs page.html "<start-class>" [--all] > fragment.astro
//
// Takes the children of the first element whose class list starts with
// <start-class> (e.g. "content") and prints them as Astro markup:
//   - scripts/styles, Webflow-only attributes and w-condition-invisible
//     elements (CMS conditions that are off) are dropped
//   - CDN images → /images/site/<file> (download them with the dl script)
//   - #w-node-* ids → .w-node-* classes (site-webflow.css uses classes)
//   - Webflow lightbox JSON → href + data-lightbox (WebflowInteractions.astro)
//   - absolute https://www.triggcountyvet.com links → root-relative
//   - the practice tel: link, mailto and the displayed phone number/email → {tel} / {site.phoneNumber},
//     so every call link dials the tracking number from site.ts
//   - `{` `}` in text are escaped for Astro
// Sections marked with --stop=<class,class> are replaced by a comment so the
// page can render the shared component there instead.
import fs from "node:fs";
const { parse, renderSync, ELEMENT_NODE, TEXT_NODE } = await import(new URL("../../node_modules/ultrahtml/dist/index.js", import.meta.url).href);

const [, , file, start, ...rest] = process.argv;
const stops = (rest.find((a) => a.startsWith("--stop=")) || "--stop=").slice(7).split(",").filter(Boolean);
const doc = parse(fs.readFileSync(file, "utf8"));
const cls = (n) => n.attributes?.class || "";
// --outer-all: print every matching element itself (not just the first one's
// children) — used for pages whose navbar differs from the shared Header.
const outerAll = rest.includes("--outer-all");
const found = [];
// "<tag>" selects by tag name (e.g. "<body>" for pages with no content wrapper).
const isRoot = (n) => (start.startsWith("<") ? n.name === start.slice(1, -1) : cls(n) === start || cls(n).startsWith(start + " "));
(function find(n) { if (found.length && !outerAll) return; if (n.type === ELEMENT_NODE && isRoot(n)) { found.push(n); return; } (n.children || []).forEach(find); })(doc);
if (!found.length) throw new Error(`no element with class "${start}"`);
const root = outerAll ? { type: 0, children: found } : found[0];

const PHONE_SHOWN = "(270) 522-3404";
const PRACTICE_TEL = "tel:+12705127839"; // live call-tracking number; other hospitals' numbers stay as they are
const EMAIL = "treatyourpet@triggcountyvet.com";
const local = (u) => {
  const m = u.match(/^https:\/\/(?:cdn\.prod\.website-files\.com|uploads-ssl\.webflow\.com)\/[0-9a-f]+\/[0-9a-f]+_(.+)$/);
  return m ? `/images/site/${decodeURIComponent(m[1])}` : u;
};
let lightboxN = 0;
function clean(n) {
  if (!n.children) return;
  n.children = n.children.filter((c) => {
    if (c.type === TEXT_NODE) {
      c.value = c.value.replace(/\{/g, "&#123;").replace(/\}/g, "&#125;").split(PHONE_SHOWN).join("{site.phoneNumber}").split(EMAIL).join("{site.email}");
      return true;
    }
    if (c.type !== ELEMENT_NODE) return true;
    const a = c.attributes || {};
    if (/\bw-condition-invisible\b/.test(cls(c))) return false;
    if (["style", "noscript"].includes(c.name)) return false;
    if (c.name === "script") return false; // w-json handled by the parent lightbox below
    // stop selectors: "class" (class list starts with it), "#id", or ">class"
    // (an element whose first element child's class list starts with it)
    const firstKid = (c.children || []).find((k) => k.type === ELEMENT_NODE);
    const s = stops.find((x) =>
      x.startsWith("#") ? a.id === x.slice(1)
      : x.startsWith(">") ? !!firstKid && (cls(firstKid) === x.slice(1) || cls(firstKid).startsWith(x.slice(1) + " ")) && !cls(c)
      : cls(c) === x || cls(c).startsWith(x + " "));
    if (s) { c.name = "__stop"; c.attributes = { name: s }; c.children = []; return true; }
    for (const k of Object.keys(a)) if (/^(data-w-id|srcset|sizes|data-wf-[a-z-]+|data-w-[a-z-]+|data-turnstile-sitekey)$/.test(k)) delete a[k];
    if (a.id?.startsWith("w-node-")) { a.class = `${a.class ? a.class + " " : ""}${a.id}`; delete a.id; }
    for (const k of ["src", "data-src", "data-poster-url", "poster"]) if (a[k]) a[k] = local(a[k]);
    if (a["data-video-urls"]) a["data-video-urls"] = a["data-video-urls"].split(",").map(local).join(",");
    if (a.style) a.style = a.style.replace(/https:\/\/cdn\.prod\.website-files\.com\/[0-9a-f]+\/[0-9a-f]+_([^&"')]+)/g, (_, f) => `/images/site/${decodeURIComponent(f)}`);
    if (a.href) {
      a.href = a.href.replace(/^https:\/\/(?:www\.)?triggcountyvet.com(?=\/|$)/, "") || "/";
      if (a.href === PRACTICE_TEL) a.href = "__TEL__";
      else if (a.href.startsWith("tel:")) a["data-tel-external"] = ""; // another organization's number (check:links skips it)
      if (a.href === "mailto:" + EMAIL) a.href = "__MAILTO__";
    }
    if (/\bw-lightbox\b/.test(cls(c))) {
      const json = (c.children || []).find((x) => x.name === "script");
      const raw = json && (json.children || []).map((t) => t.value).join("");
      const data = raw ? JSON.parse(raw) : { items: [] };
      if (data.items?.length) {
        a.href = local(data.items[0].url);
        a["data-lightbox"] = data.group || `lightbox-${++lightboxN}`;
      }
    }
    clean(c);
    return true;
  });
}
clean(root);
let out = (root.children || []).map((c) => renderSync(c)).join("");
out = out
  .replace(/<__stop name="([^"]+)"><\/__stop>/g, "\n<!-- SHARED:$1 -->\n")
  .replace(/href="__TEL__"/g, "href={tel}")
  .replace(/href="__MAILTO__"/g, "href={mailto}")
  // Astro treats void-element syntax strictly; normalise self-closing tags.
  .replace(/<(img|br|input|hr|meta|link)([^>]*?)\s*\/?>/g, "<$1$2 />");
process.stdout.write(out);
