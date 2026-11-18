// Replace a ported page's inline .page-header block with <WfPageHeader> (same markup).
//
//   node scripts/webflow-replica/use-page-header.mjs src/pages/<page>.astro [...]
import fs from "node:fs";
import path from "node:path";

for (const file of process.argv.slice(2)) {
  let s = fs.readFileSync(file, "utf8");
  const re = /<div class="page-header">\n<div class="container w-container">\n<div data-ix="up" data-ix-delay="200" data-ix-offset="20" data-ix-min="992" class="page-header-content">\n<h1(?: class="([^"]*)")?>([^<]*)<\/h1><\/div><\/div>\n<div class="page-header-overlay"><\/div>\n<img src="\/images\/site\/template-main-cover-image\.jpg" loading="lazy" alt="" class="page-header-background-image" \/>(\n<img src="\/images\/site\/template-hero-image\.svg"[^>]*\/>)?<\/div>/;
  const m = s.match(re);
  if (!m) { console.log("no page header:", file); continue; }
  const title = m[2].replace(/&amp;/g, "&").replace(/&#x27;/g, "'");
  s = s.replace(re, `<WfPageHeader title=${JSON.stringify(title)}${m[1] ? ` titleClass=${JSON.stringify(m[1])}` : ""}${m[3] ? " deco" : ""} />`);
  const rel = path.relative(path.dirname(file), "src/components/WfPageHeader.astro").split(path.sep).join("/");
  s = s.replace(/(import BaseLayout from [^\n]+\n)/, `$1import WfPageHeader from "${rel}";\n`);
  fs.writeFileSync(file, s);
  console.log("page header:", file);
}
