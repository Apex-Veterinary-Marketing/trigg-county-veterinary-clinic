// Import the live Webflow CMS (Trigg County replica) into the content collections.
//
//   node scripts/webflow-replica/import-cms.mjs <cms.json>
//
// cms.json: { doctors, staff, services, svccat, blogs, blogcat, social } — each
// the Webflow Data API "list collection items" result ({ items: [{ id, isDraft,
// createdOn, lastPublished, fieldData }] }) for that collection of site
// 69e26169778af34dad39563b. Only PUBLISHED items are imported (drafts 404 on live).
//
// Images are downloaded into src/assets/<collection>/; rich text is kept
// verbatim except that the practice phone is shown in one format (three posts
// show the tracking number or a typo) and every tel: to it dials site.ts's
// tracking number.
import fs from "node:fs";
import path from "node:path";

const [, , cmsFile] = process.argv;
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "../..");
const cms = JSON.parse(fs.readFileSync(cmsFile, "utf8"));
const live = (k) => cms[k].items.filter((i) => !i.isDraft && !i.isArchived);
const TEL = "tel:+12705127839";
const PHONE = "(270) 522-3404";

const q = (s) => JSON.stringify(s ?? "");
async function download(url, dir, base) {
  const ext = (decodeURIComponent(url).match(/\.(jpe?g|png|webp|avif|gif|svg)$/i)?.[1] || "jpg").toLowerCase();
  const file = `${base}.${ext}`;
  const dest = path.join(root, "src/assets", dir, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (!fs.existsSync(dest)) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
  }
  return `../../assets/${dir}/${file}`;
}
const fixPhone = (html) =>
  (html || "")
    .replace(/href="tel:[^"]*"/g, `href="${TEL}"`)
    .replace(/\(270\) 512-(?:7839|3404)/g, PHONE);
const clear = (dir) => {
  const d = path.join(root, "src/content", dir);
  fs.mkdirSync(d, { recursive: true });
  for (const f of fs.readdirSync(d)) fs.unlinkSync(path.join(d, f));
  return d;
};
const write = (dir, slug, front, body = "") =>
  fs.writeFileSync(path.join(dir, `${slug}.md`), `---\n${front.filter((x) => typeof x === "string" && x).join("\n")}\n---\n${body ? `\n${body}\n` : ""}`);
const img = (f) => f?.url;

// Doctors ("show-on-home" drives the homepage list; "order" is the live sort key)
{
  const dir = clear("doctors");
  for (const { fieldData: d } of live("doctors")) {
    const main = img(d["main-image"]) && (await download(img(d["main-image"]), "doctors", d.slug));
    const second = img(d["secondary-image"]) && img(d["secondary-image"]) !== img(d["main-image"]) ? await download(img(d["secondary-image"]), "doctors", `${d.slug}-2`) : main;
    write(dir, d.slug, [
      `name: ${q(d.name)}`,
      d["short-name"] && `shortName: ${q(d["short-name"])}`,
      main && `mainImage: ${q(main)}`,
      second && `secondaryImage: ${q(second)}`,
      `bioShort: ${q(d["bio-short"])}`,
      `bio: ${q(d.bio)}`,
      `showOnHome: ${!!d["show-on-home"]}`,
      d["image-alt-text"] && `imageAltText: ${q(d["image-alt-text"])}`,
      d.order != null && `order: ${d.order}`,
    ]);
  }
}
// Staff Members
{
  const dir = clear("staff");
  for (const { fieldData: s } of live("staff")) {
    const image = img(s.image) && (await download(img(s.image), "staff", s.slug));
    write(dir, s.slug, [
      `name: ${q(s.name)}`,
      s.position && `position: ${q(s.position)}`,
      image && `image: ${q(image)}`,
      `bio: ${q(s.bio)}`,
      s["image-alt-text"] && `imageAltText: ${q(s["image-alt-text"])}`,
      s.order != null && `order: ${s.order}`,
    ]);
  }
}
// Service categories + services
const svcCat = {};
{
  const dir = clear("service-categories");
  for (const c of live("svccat")) { svcCat[c.id] = c.fieldData.slug; write(dir, c.fieldData.slug, [`name: ${q(c.fieldData.name)}`]); }
}
{
  const dir = clear("services");
  for (const { fieldData: s, id } of live("services")) {
    const icon = img(s["service-icon"]) && (await download(img(s["service-icon"]), "services", `${s.slug}-icon`));
    const header = img(s["page-header-image"]) && (await download(img(s["page-header-image"]), "services", `${s.slug}-header`));
    const blocks = [];
    for (let n = 1; n <= 4; n++) {
      const body = s[`content-block-${n}`];
      if (!body) continue;
      const image = img(s[`content-image-${n}`]) && (await download(img(s[`content-image-${n}`]), "services", `${s.slug}-${n}`));
      blocks.push(`  - body: ${q(fixPhone(body))}${image ? `\n    image: ${q(image)}` : ""}`);
    }
    const faqs = [];
    for (let n = 1; n <= 5; n++) if (s[`faq-q${n}`]) faqs.push(`  - question: ${q(s[`faq-q${n}`])}\n    answer: ${q(fixPhone(s[`faq-a${n}`]))}`);
    const cats = (s["service-category"] || []).map((id) => svcCat[id]).filter(Boolean);
    write(dir, s.slug, [
      `name: ${q(s.name)}`,
      `order: ${cms.services.items.findIndex((x) => x.id === id)}`, // Webflow item order (the service sidebar lists it)
      s["custom-name"] && `customName: ${q(s["custom-name"])}`,
      icon && `serviceIcon: ${q(icon)}`,
      header && `pageHeaderImage: ${q(header)}`,
      blocks.length && `contentBlocks:\n${blocks.join("\n")}`,
      cats.length && `serviceCategory: [${cats.map(q).join(", ")}]`,
      `featured: ${!!s.featured}`,
      s["featured-service-heading"] && `featuredHeading: ${q(s["featured-service-heading"])}`,
      s["featured-service-text"] && `featuredText: ${q(s["featured-service-text"])}`,
      `showOnSidebarMenu: ${s["show-on-sidebar-menu"] !== false}`,
      s["meta-title"] && `metaTitle: ${q(s["meta-title"])}`,
      s["meta-description"] && `metaDescription: ${q(s["meta-description"])}`,
      faqs.length && `faqs:\n${faqs.join("\n")}`,
      s.schema && `manualSchema: ${q(s.schema)}`,
    ]);
  }
}
// Blog categories + posts (the live collection has no date field: a post's
// date is its creation time, shown in the site's time zone, US/Indiana-Starke)
const blogCat = {};
{
  const dir = clear("blog-categories");
  for (const c of live("blogcat")) { blogCat[c.id] = c.fieldData.slug; write(dir, c.fieldData.slug, [`name: ${q(c.fieldData.name)}`]); }
}
{
  const dir = clear("blog");
  fs.rmSync(path.join(root, "src/assets/blog"), { recursive: true, force: true });
  let n = 0;
  for (const p of live("blogs")) {
    const f = p.fieldData;
    const thumb = img(f["post-thumbnail"]) && (await download(img(f["post-thumbnail"]), "blog", f.slug));
    const cats = [].concat(f.category || []).map((id) => blogCat[id]).filter(Boolean);
    write(dir, f.slug, [
      `name: ${q(f.name)}`,
      `pubDate: ${new Date(p.createdOn).toLocaleDateString("en-CA", { timeZone: "America/Indiana/Knox" })}`,
      f["title-tag"] && `titleTag: ${q(f["title-tag"])}`,
      f["meta-description"] && `metaDescription: ${q(f["meta-description"])}`,
      f["post-summary"] && `postSummary: ${q(f["post-summary"])}`,
      thumb && `postThumbnail: ${q(thumb)}`,
      f["post-thumbnail"]?.alt && `thumbnailAlt: ${q(f["post-thumbnail"].alt)}`,
      cats.length && `category: [${cats.map(q).join(", ")}]`,
      f.month && `monthLabel: ${q(f.month)}`,
      `createdOn: ${p.createdOn}`,
      p.lastPublished && `publishedOn: ${p.lastPublished}`,
    ], fixPhone(f["post-body"]));
    n++;
  }
  console.log("posts", n);
}
// Practice Social Links (published items; Instagram has no link on live — its
// footer list item renders empty there, so it is kept with link "")
{
  const dir = clear("social-links");
  const icon = { facebook: "facebook", google: "google", instagram: "instagram", linkedin: "linkedin", tiktok: "tiktok", twitter: "x" };
  let order = 0;
  for (const { fieldData: s } of live("social")) {
    order++;
    if (!icon[s.slug]) continue;
    fs.writeFileSync(path.join(dir, `${s.slug}.json`), JSON.stringify({ icon: icon[s.slug], link: s.link || "", glyph: s.icon || undefined, order }, null, 2) + "\n");
  }
}
console.log("doctors", live("doctors").length, "staff", live("staff").length, "services", live("services").length);
