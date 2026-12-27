"use strict";
/* TREX Archive — 2026 "Aurum Depth" visual layer (fx.js).
   Purely visual: never touches archive state, data, hash, search or
   features. Safe to remove — the site keeps working without it.
   1) hero 3D scene: a perspective field of gold candlesticks drifting
      toward the camera, parallax on pointer, fog + gold dust.
   2) pointer spotlight (--mx/--my) on cards, stats, gallery tiles.
   3) gentle 3D tilt on stats and gallery tiles (fine pointers only).
   Respects prefers-reduced-motion, hidden tabs and off-screen hero. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const root = document.documentElement;

  /* ---------------- 1) hero 3D candlestick field ---------------- */
  function heroScene() {
    const hero = document.querySelector(".hero");
    if (!hero) return;
    let cv = document.getElementById("hero-3d");
    if (!cv) {
      cv = document.createElement("canvas");
      cv.id = "hero-3d";
      cv.setAttribute("aria-hidden", "true");
      hero.prepend(cv);
    }
    const ctx = cv.getContext("2d", { alpha: true });
    if (!ctx) return;

    const small = innerWidth < 700;
    const COLS = small ? 11 : 16, ROWS = small ? 9 : 12, GAP_X = 1.0, GAP_Z = 1.15;
    const rows = [];
    // seeded PRNG so the scene looks the same on every visit
    let seed = 20261226;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    function makeRow() {
      const row = []; let p = (rnd() - 0.5) * 1.2;
      for (let c = 0; c < COLS; c++) {
        const open = p;
        p += (rnd() - 0.47) * 1.5;
        const close = p;
        const hi = Math.max(open, close) + rnd() * 0.7;
        const lo = Math.min(open, close) - rnd() * 0.7;
        row.push({ open, close, hi, lo });
      }
      return row;
    }
    for (let r = 0; r < ROWS; r++) rows.push(makeRow());

    const dust = Array.from({ length: 20 }, () => ({
      x: (rnd() - 0.5) * COLS * GAP_X, y: rnd() * 5 - 1, z: rnd() * ROWS * GAP_Z,
      s: 0.5 + rnd() * 1.6, v: 0.15 + rnd() * 0.35,
    }));

    let W = 0, H = 0, still = false;
    function resize() {
      const r = hero.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      cv.width = Math.round(W); cv.height = Math.round(H);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (still) requestAnimationFrame(frame);
    }
    requestAnimationFrame(resize);
    addEventListener("resize", resize, { passive: true });
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(hero);

    let tx = 0, ty = 0, mx = 0, my = 0;
    if (finePointer) hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    }, { passive: true });
    hero.addEventListener("pointerleave", () => { tx = 0; ty = 0; });

    const paper = () => root.dataset.theme === "paper";
    let offset = 0, last = performance.now(), running = false, visible = true;

    // projection writes into px/py/pz: no per-point allocations, and the
    // camera trig is computed once per frame instead of per point.
    let px = 0, py = 0, pz = 0;
    let cy = 1, sy = 0, cp = 1, sp = 0, camH = 2.3, camDist = 2.0, camFov = 1;
    function project(x, y, z) {
      const X = x * cy - z * sy, Z = x * sy + z * cy;
      const Y = y - camH;
      const Y2 = Y * cp + Z * sp, Z2 = -Y * sp + Z * cp + camDist;
      if (Z2 < 0.3) return false;
      const f = camFov / Z2;
      px = W / 2 + X * f; py = H * 0.7 - Y2 * f; pz = Z2;
      return true;
    }

    let lastDraw = 0;
    const FRAME_MS = 1000 / 20;
    function frame(now) {
      if (running && !reduce && now - lastDraw < FRAME_MS) { requestAnimationFrame(frame); return; }
      lastDraw = now;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!reduce) offset += dt * 0.55;
      mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
      if (offset >= GAP_Z) { offset -= GAP_Z; rows.shift(); rows.push(makeRow()); }

      ctx.clearRect(0, 0, W, H);
      const yaw = mx * 0.12, pitch = 0.12 + my * 0.035;
      cy = Math.cos(yaw); sy = Math.sin(yaw); cp = Math.cos(pitch); sp = Math.sin(pitch);
      camH = 2.3; camDist = 2.0; camFov = Math.min(W, 1400) * 0.62;
      const isPaper = paper();
      const far = ROWS * GAP_Z;
      const SCALE = 0.42;
      const hw = 0.11, hd = 0.11;

      // far to near
      for (let r = ROWS - 1; r >= 0; r--) {
        const z = r * GAP_Z - offset + 1.2;
        const fog = Math.max(0, Math.min(1, 1 - z / far));
        const near = Math.max(0, Math.min(1, (z - 0.9) / 2.2));
        const alpha = Math.pow(fog, 1.25) * near * (isPaper ? 0.5 : 0.85);
        if (alpha < 0.02) continue;
        const row = rows[r];
        // alpha is constant across a row: build its colours once
        const wickCol = isPaper ? `rgba(120,90,30,${alpha * 0.5})` : `rgba(232,207,138,${alpha * 0.55})`;
        const upTop = isPaper ? `rgba(184,145,43,${alpha * 0.55})` : `rgba(255,226,140,${alpha})`;
        const dnTop = isPaper ? `rgba(110,80,40,${alpha * 0.4})` : `rgba(140,96,52,${alpha * 0.9})`;
        const upFront = isPaper ? `rgba(184,145,43,${alpha * 0.35})` : `rgba(196,150,52,${alpha * 0.92})`;
        const dnFront = isPaper ? `rgba(90,70,40,${alpha * 0.22})` : `rgba(70,50,30,${alpha * 0.92})`;
        const rimCol = `rgba(255,240,200,${(fog - 0.55) * 0.9})`;
        const wickW = Math.max(0.6, 1.2 * fog);
        const rim = !isPaper && fog > 0.55;
        for (let c = 0; c < COLS; c++) {
          const k = row[c];
          const x = (c - (COLS - 1) / 2) * GAP_X;
          const up = k.close >= k.open;
          const yTop = Math.max(k.open, k.close) * SCALE + 1.2;
          const yBot = Math.min(k.open, k.close) * SCALE + 1.2;
          if (!project(x - hw, yTop, z - hd)) continue;
          const tlX = px, tlY = py;
          if (!project(x + hw, yTop, z - hd)) continue;
          const trX = px, trY = py;
          if (!project(x - hw, yBot, z - hd)) continue;
          const blX = px, blY = py;
          if (!project(x + hw, yBot, z - hd)) continue;
          const brX = px, brY = py;
          if (!project(x - hw, yTop, z + hd)) continue;
          const tlbX = px, tlbY = py;
          if (!project(x + hw, yTop, z + hd)) continue;
          const trbX = px, trbY = py;
          if (trX < -40 || tlX > W + 40) continue;

          // wick
          if (project(x, k.hi * SCALE + 1.2, z)) {
            const hiX = px, hiY = py;
            if (project(x, k.lo * SCALE + 1.2, z)) {
              ctx.strokeStyle = wickCol;
              ctx.lineWidth = wickW;
              ctx.beginPath(); ctx.moveTo(hiX, hiY); ctx.lineTo(px, py); ctx.stroke();
            }
          }
          // top face (lit)
          ctx.fillStyle = up ? upTop : dnTop;
          ctx.beginPath();
          ctx.moveTo(tlX, tlY); ctx.lineTo(trX, trY);
          ctx.lineTo(trbX, trbY); ctx.lineTo(tlbX, tlbY); ctx.closePath(); ctx.fill();
          // front face (gradient body)
          ctx.fillStyle = up ? upFront : dnFront;
          ctx.beginPath();
          ctx.moveTo(tlX, tlY); ctx.lineTo(trX, trY);
          ctx.lineTo(brX, brY); ctx.lineTo(blX, blY); ctx.closePath(); ctx.fill();
          // rim light on near, rising candles
          if (rim && up) {
            ctx.strokeStyle = rimCol;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(tlX, tlY); ctx.lineTo(trX, trY); ctx.stroke();
          }
        }
      }

      // gold dust
      for (const d of dust) {
        if (!reduce) { d.y += d.v * dt * 0.6; d.z -= dt * 0.55; }
        if (d.y > 5) d.y = -1;
        if (d.z < 0.2) d.z += far;
        if (!project(d.x, d.y, d.z)) continue;
        const fog = Math.max(0, 1 - d.z / far);
        const rad = d.s * (camFov / pz) * 0.012 + 0.4;
        ctx.fillStyle = isPaper ? `rgba(150,110,30,${fog * 0.35})` : `rgba(255,222,150,${fog * 0.7})`;
        ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
      }

      if (running && !reduce) requestAnimationFrame(frame);
    }

    function start() {
      if (running || !visible || document.hidden) return;
      running = true; last = performance.now(); requestAnimationFrame(frame);
    }
    function stop() { running = false; }
    // weak devices / data saver: one still frame, no animation loop
    const weak = (navigator.hardwareConcurrency || 8) <= 4 || navigator.connection?.saveData;
    if (reduce || weak) { still = true; requestAnimationFrame(frame); return; }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); })
        .observe(hero);
    }
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
    // redraw once when the theme switches (paper <-> dark)
    new MutationObserver(() => { if (!running) requestAnimationFrame(frame); })
      .observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    start();
  }

  /* ---------------- 2) pointer spotlight + 3) tilt ---------------- */
  function pointerFx() {
    if (!finePointer) return;
    const SPOT = ".card, .grid figure, .toolbar-panel, .lp-step, .hero-search";
    const TILT = ".grid figure";
    let current = null, raf = 0, lastEv = null;
    function apply() {
      raf = 0;
      const e = lastEv; if (!e) return;
      const el = e.target instanceof Element ? e.target.closest(SPOT) : null;
      if (current && current !== el) {
        current.style.removeProperty("--rx"); current.style.removeProperty("--ry");
        current.classList.remove("fx-hover");
      }
      current = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
      el.classList.add("fx-hover");
      if (!reduce && el.matches(TILT)) {
        el.style.setProperty("--rx", `${((0.5 - py) * 5).toFixed(2)}deg`);
        el.style.setProperty("--ry", `${((px - 0.5) * 6).toFixed(2)}deg`);
      }
    }
    document.addEventListener("pointermove", (e) => {
      lastEv = e; if (!raf) raf = requestAnimationFrame(apply);
    }, { passive: true });
    document.addEventListener("pointerleave", () => {
      if (current) { current.style.removeProperty("--rx"); current.style.removeProperty("--ry");
        current.classList.remove("fx-hover"); current = null; }
    });
  }


  /* ---------------- hero search + TRex learning path ---------------- */
  const LABEL_FIX = {"روانشناسی معامله گر":"روان‌شناسی معامله‌گر","کندل شناسی":"کندل‌شناسی","تایم فریم":"تایم‌فریم"};
  const fixLabel = (s) => LABEL_FIX[s] || s || "";
  function scrollToResults() {
    const tb = document.getElementById("toolbar");
    if (!tb) return;
    const y = tb.getBoundingClientRect().top + scrollY - 8;
    scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
    // the app hides the sticky bar while scrolling down; we just
    // arrived at the results on purpose, so bring it back
    setTimeout(() => tb.classList.remove("header-hidden"), 750);
    setTimeout(() => tb.classList.remove("header-hidden"), 1400);
  }
  function heroSearch() {
    const form = document.getElementById("hero-search");
    const hq = document.getElementById("hero-q"), q = document.getElementById("q");
    if (!form || !hq || !q) return;
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const v = hq.value.trim();
      // a search from the landing area is a fresh question: start clean
      try { window.ArchiveAPI?.clearFilter?.("all"); } catch {}
      q.value = v.slice(0, 200);
      q.dispatchEvent(new Event("input", { bubbles: true }));
      hq.blur();
      scrollToResults();
      if (finePointer) setTimeout(() => q.focus({ preventScroll: true }), 450);
    });
    // keep the two boxes in step when the toolbar search changes
    q.addEventListener("input", () => { if (document.activeElement !== hq) hq.value = q.value; });
    setTimeout(() => { hq.value = q.value; }, 1200);
  }
  function learnPath() {
    const box = document.getElementById("learn-path");
    const api = window.ArchiveAPI;
    if (!box || !api) return;
    const bind = () => box.addEventListener("click", (ev) => {
      const b = ev.target.closest(".lp-chip"); if (!b) return;
      api.setTopic(b.dataset.topic, b.dataset.label);
      scrollToResults();
    });
    // the deploy step pre-renders the path into index.html so the hero
    // never grows after load; only bind the clicks in that case
    if (box.querySelector(".lp-step")) { bind(); return; }
    let tries = 0;
    const tick = () => {
      const M = api.manifest && api.manifest();
      if (!M) { if (++tries < 120) setTimeout(tick, 150); return; }
      const graph = M.topic_graph || {}, layers = graph.layers || {}, labels = graph.labels || {};
      const counts = Object.fromEntries((M.topics || []).map((t) => [t.code, t.count]));
      const order = Object.keys(layers).filter((k) => (layers[k].topics || []).length);
      if (!order.length) { box.remove(); return; }
      const esc = api.esc || ((x) => x);
      const fa = api.faNum || ((x) => x);
      box.innerHTML = `<p class="lp-title">مسیر یادگیری تیرکس</p><ol class="lp-steps">` + order.map((k, i) => {
        const L = layers[k];
        const title = String(L.label || k).replace(/^[\d۰-۹]+\)\s*/, "");
        const chips = (L.topics || []).filter((t) => counts[t]).slice(0, 4).map((t) =>
          `<button type="button" class="lp-chip" data-topic="${esc(t)}" data-label="${esc(fixLabel(labels[t] || t))}">${esc(fixLabel(labels[t] || t))}<small>${fa(counts[t])}</small></button>`).join("");
        return `<li class="lp-step"><span class="lp-num">${fa(i + 1)}</span><div class="lp-body"><b>${esc(title)}</b><div class="lp-chips">${chips}</div></div></li>`;
      }).join("") + `</ol>`;
      bind();
    };
    tick();
  }

  /* ---------------- scroll progress hairline ---------------- */
  function progressBar() {
    const bar = document.createElement("div");
    bar.className = "fx-progress"; bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);
    let ticking = false;
    const upd = () => {
      ticking = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    requestAnimationFrame(upd);
  }

  function boot() {
    root.classList.add("fx-ready");
    try { heroScene(); } catch (e) { console.warn("fx hero", e); }
    try { pointerFx(); } catch (e) { console.warn("fx pointer", e); }
    try { progressBar(); } catch (e) { console.warn("fx progress", e); }
    try { heroSearch(); } catch (e) { console.warn("fx search", e); }
    try { learnPath(); } catch (e) { console.warn("fx path", e); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
