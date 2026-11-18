// Side-by-side layout diff used to verify the replica against the live Webflow
// site in Chrome (paste into the console / run via a browser tool).
//   1. On the local site (http://127.0.0.1:4391): `await __cmp.capture(paths, W, H)`
//      returns snapshots; `__cmp.send(snaps)` navigates to the live site carrying
//      them in the URL hash (never sent to a server).
//   2. On https://www.triggcountyvet.com: `await __cmp.diff(W, H)` captures the same
//      paths and lists every visible text/image element whose position, size,
//      font or color differs by more than 2px.
// Each page is loaded in a same-origin iframe of the given size, scrolled through
// (lazy images, entrance animations), then measured.
window.__cmp = {
  snap(win) {
    const d = win.document, out = [];
    const w = d.createTreeWalker(d.body, 1);
    let e;
    const col = (c) => {
      const m = c.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/);
      return m ? `rgb${m[4] && m[4] !== "1" ? "a" : ""}(${[1, 2, 3].map((i) => Math.round(m[i] * 255)).join(", ")}${m[4] && m[4] !== "1" ? ", " + m[4] : ""})` : c;
    };
    while ((e = w.nextNode())) {
      if (e.closest(".uwy, .w-nav-overlay, #reviews-container, .modal-wrapper, #scheduled-popup, astro-dev-toolbar, script, style, noscript, iframe")) continue;
      const cs = win.getComputedStyle(e);
      if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(" ").trim();
      const isImg = e.tagName === "IMG" || e.tagName === "VIDEO" || e.tagName === "IFRAME";
      if (!own && !isImg) continue;
      const key = isImg ? e.tagName : own.replace(/\s+/g, " ").slice(0, 24);
      let y = r.top + win.scrollY;
      out.push([key, Math.round(r.left), Math.round(y), Math.round(r.width), Math.round(r.height), cs.fontSize, cs.fontWeight, col(cs.color), cs.fontFamily.split(",")[0].replace(/"/g, ""), cs.textTransform, cs.letterSpacing, cs.lineHeight, col(cs.backgroundColor)].join("|"));
    }
    return out;
  },
  async frame(path, W, H) {
    const f = document.createElement("iframe");
    f.style.cssText = `position:fixed;top:0;left:0;width:${W}px;height:${H}px;z-index:2147483647;border:0;background:#fff`;
    f.src = location.origin + path;
    document.body.appendChild(f);
    await new Promise((r) => (f.onload = r));
    const win = f.contentWindow;
    await new Promise((r) => setTimeout(r, 2000));
    for (let y = 0; y < win.document.documentElement.scrollHeight; y += 500) { win.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
    await new Promise((r) => setTimeout(r, 1200));
    win.scrollTo(0, 0);
    win.document.querySelectorAll("[data-ix]").forEach((el) => el.classList.add("ix-in"));
    await new Promise((r) => setTimeout(r, 2200));
    const s = this.snap(win);
    f.remove();
    return s;
  },
  async capture(paths, W, H) {
    const snaps = {};
    for (const p of paths) snaps[p] = await this.frame(p, W, H);
    return snaps;
  },
  send(snaps) {
    location.href = "https://www.triggcountyvet.com/#cmp=" + encodeURIComponent(JSON.stringify(snaps));
  },
  compare(L, M) {
    L = L.map((x) => x.split("|")); M = M.map((x) => x.split("|"));
    const used = new Set(), diffs = [], labels = ["k", "x", "y", "w", "h", "fs", "fw", "color", "font", "tt", "ls", "lh", "bg"];
    for (const a of L) {
      const bi = M.findIndex((b, i) => !used.has(i) && b[0] === a[0] && (a[0].length > 6 || Math.abs(+b[2] - +a[2]) < 80));
      if (bi < 0) { diffs.push(`MISSING ${a[0]} @${a[1]},${a[2]} ${a[3]}x${a[4]}`); continue; }
      used.add(bi);
      const b = M[bi], d = [];
      for (let i = 1; i < a.length; i++) if (a[i] !== b[i] && !(i <= 4 && Math.abs(+a[i] - +b[i]) <= 2)) d.push(`${labels[i]}:${a[i]}→${b[i]}`);
      if (d.length) diffs.push(`${a[0]}@${a[2]} :: ${d.join(" ")}`);
    }
    M.forEach((b, i) => { if (!used.has(i)) diffs.push(`EXTRA ${b[0]} @${b[1]},${b[2]}`); });
    return diffs;
  },
  async diff(W, H) {
    const local = JSON.parse(decodeURIComponent(location.hash.slice(5)));
    history.replaceState(null, "", "/");
    const res = {};
    for (const p of Object.keys(local)) {
      const live = await this.frame(p, W, H);
      res[p] = { n: live.length, diffs: this.compare(live, local[p]) };
    }
    window.__res = res;
    return Object.entries(res).map(([p, r]) => `${p}: ${r.diffs.length} diffs / ${r.n}`).join("\n");
  },
};
