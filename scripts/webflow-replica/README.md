# Webflow replica tooling (Trigg County Veterinary Clinic)

This site is an exact replica of the client's live Webflow build
(triggcountyvet.com, Webflow site 69e26169778af34dad39563b — the agency's V2.5
template). These scripts port live pages.

Styles: the live site serves ONE shared stylesheet. Its framework part (normalize +
`.w-*` widgets, up to `:root {`) is `public/css/webflow.css`, served unchanged (the
"Custom Icons" IcoMoon font is self-hosted); the site part becomes
`src/styles/site-webflow.css`:

1. Download the live `*.shared.*.css` (linked in every page's `<head>`), prettify it,
   split it at `:root {`.
2. `node scripts/webflow-replica/convert-css.mjs site.css site.conv.css extra-tokens.txt`
   — colors → tokens (Tier 1 = the live "Base" collection, other literals →
   `--wf-<hex>` in tokens.css), durations/easings → `--motion-*`, `#w-node-*` →
   `.w-node-*`, CDN images → `/images/site/<file>`.
3. Replace `src/styles/site-webflow.css` with the output, keeping its first-line comment.
   Live custom code (bullets, UserWay position, header scroll states) is in `site.css`.

Interactions: `build-ix-map.mjs <schunk.js>` parses the live IX2 data statically
(@babel/parser, never executed) into `ix-map.json`; `ix.mjs` marks a page's
entrances (`data-ix`), button lifts (`data-lift`) and line hovers
(`data-line-hover`) from it. Everything else IX2 does is hand-ported:
NavRuntime.astro (w-nav menu, hover dropdowns, nested Services lists, header
scroll colors) and WebflowInteractions.astro (entrances, lightbox, slider,
How Did We Do? widget, footer phone accordions, FAQ, Google badge, mailto forms).

Pages:

- `gen-page.mjs live.html src/pages/<route>.astro [--root=<class>|"<body>"] [--stop=a,b]`
  writes a page from `.content` (or `--root`): images local, the practice phone /
  email from site.ts, Webflow forms mailed to site.ts `formRecipients`, Gravity Forms
  embeds as `<GfEmbed>`, the booking band as `<WfEmergencySection>`.
  `use-page-header.mjs` swaps the inline `.page-header` for `<WfPageHeader>`.
- `gen-header.mjs` / `gen-footer.mjs live-home.html` regenerate Header.astro /
  Footer.astro (identical on every live page) with CMS-bound menus.
- `import-cms.mjs cms.json` imports the Webflow CMS (published items of every
  collection; cms.json = the Data API "list items" results keyed doctors, staff,
  services, svccat, blogs, blogcat, social, practice) into src/content, images
  into src/assets.
- `port.mjs` is the underlying porter; `clean.mjs` makes a downloaded page readable;
  `fix-ws.mjs` keeps the live page's line-broken spaces.
- `compare-harness.js` is the side-by-side layout diff used to verify pages in
  Chrome (capture on 127.0.0.1, carry the snapshots to the live site in the URL
  hash, diff there). Run it in a foreground tab: background tabs freeze IX2.

Hand-finished after generation: index, services (+ [slug]), services-categories,
meet-the-team, blog (+ [slug], client-side `?3466fc2e_page=` paging), doctors,
staff, blog-categories, search (Webflow markup, results from /search-index.json),
404, how-did-we-do (no live counterpart).
