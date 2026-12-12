/* Home page behaviour. Plain ES2017, no libraries; every motion has a still path. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  /* ---------- theme switch (shares "selected-theme" with the pipeline page) ---------- */
  var themeBtn = $("#theme");
  function syncTheme() { themeBtn.setAttribute("aria-checked", root.getAttribute("data-theme") === "dark" ? "true" : "false"); }
  syncTheme();
  /* each click records the theme it wants; the update applies exactly that, so the last click wins
     even when a quick second click makes the browser skip the first transition */
  var wanted = root.getAttribute("data-theme");
  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    syncTheme();
    try { localStorage.setItem("selected-theme", theme); } catch (e) {}
  }
  function quiet(p) { if (p && p.catch) p.catch(function () {}); }
  themeBtn.addEventListener("click", function () {
    wanted = wanted === "dark" ? "light" : "dark";
    if (document.startViewTransition && !reduce) {
      var vt = document.startViewTransition(function () { applyTheme(wanted); });
      quiet(vt.ready); quiet(vt.finished); quiet(vt.updateCallbackDone);
    } else applyTheme(wanted);
  });

  /* ---------- masthead rule on scroll ---------- */
  var head = $("#head"), ticking = false;
  function onScroll() { head.classList.toggle("scrolled", window.scrollY > 8); ticking = false; }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- current section in the nav ---------- */
  var navLinks = $$("#nav a");
  if ("IntersectionObserver" in window) {
    var navIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        navLinks.forEach(function (a) { a.setAttribute("aria-current", a.getAttribute("href") === "#" + e.target.id ? "true" : "false"); });
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    navLinks.forEach(function (a) { var s = $(a.getAttribute("href")); if (s) navIO.observe(s); });
  }

  /* ---------- mobile menu ---------- */
  var menu = $("#menu"), menuBtn = $("#menu-btn");
  function setMenu(open) {
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuBtn.querySelector("span").textContent = open ? "Close" : "Menu";
    menuBtn.querySelector("use").setAttribute("href", open ? "#i-close" : "#i-menu");
    document.body.classList.toggle("locked", open);
    if (open) {
      menu.hidden = false;
      $$("nav a", menu).forEach(function (a, i) { a.style.setProperty("--i", i); });
      requestAnimationFrame(function () { menu.classList.add("open"); });
      var first = $("nav a", menu); if (first) first.focus({ preventScroll: true });
    } else {
      menu.classList.remove("open");
      menu.hidden = true;
    }
  }
  menuBtn.addEventListener("click", function () { setMenu(menuBtn.getAttribute("aria-expanded") !== "true"); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menuBtn.getAttribute("aria-expanded") === "true") { setMenu(false); menuBtn.focus(); }
  });
  window.addEventListener("resize", function () { if (window.innerWidth > 980 && !menu.hidden) setMenu(false); });

  /* ---------- headline: words rise once from the baseline ---------- */
  var h1 = $(".split");
  if (h1 && !reduce) {
    var words = h1.textContent.trim().split(/\s+/);
    h1.setAttribute("aria-label", h1.textContent.trim());
    h1.innerHTML = words.map(function (w, i) {
      return '<span class="w" aria-hidden="true"><span style="--i:' + i + '">' + w.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }) + "</span></span>";
    }).join(" ");
    var go = function () { requestAnimationFrame(function () { h1.classList.add("on"); }); };
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(go); setTimeout(go, 700); } else go();
  }

  /* ---------- reveal on scroll (one rise; never loops) ---------- */
  var reveals = $$("[data-reveal]");
  var leadStory = $(".lead-story");
  if ("IntersectionObserver" in window && !reduce) {
    var revIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        revIO.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -12% 0px" });
    reveals.forEach(function (el) { revIO.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }
  if (leadStory && reduce) leadStory.classList.add("in");

  /* ---------- key figures count up in step with Fig. 1's counter ----------
     One clock for both: hero.js reads window.__countStart, so if the tiles are on screen at load
     they count from the same instant, over the same 2.6 s, on the same ease-out curve, and land
     together with 254,513. Tiles below the fold count with that same timing when scrolled to. */
  var COUNT_MS = 2600;
  window.__countStart = performance.now();
  var figs = $$(".figures b[data-to]");
  function fmt(el, v) { el.textContent = (el.dataset.pre || "") + Math.round(v).toLocaleString("en-US") + (el.dataset.suf || ""); }
  function countAll(t0) {
    (function step(now) {
      var p = Math.max(0, Math.min(1, (now - t0) / COUNT_MS)), e = 1 - Math.pow(1 - p, 3);
      figs.forEach(function (el) { fmt(el, parseFloat(el.dataset.to) * e); });
      if (p < 1) requestAnimationFrame(step);
    })(performance.now());
  }
  if (!reduce && figs.length && "IntersectionObserver" in window) {
    figs.forEach(function (el) { fmt(el, 0); });
    var row = figs[0].closest(".figures"), first = true;
    var figIO = new IntersectionObserver(function (entries) {
      var e = entries[0], wasFirst = first; first = false;
      if (!e.isIntersecting) return;
      figIO.disconnect();
      countAll(wasFirst ? window.__countStart : performance.now());
    }, { threshold: 0.35 });
    figIO.observe(row);
  }

  /* ---------- footnotes on the key figures ---------- */
  $$(".fn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var note = document.getElementById(btn.getAttribute("aria-controls"));
      var open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      note.hidden = !open;
    });
  });

  /* ---------- work index: animated open and close ---------- */
  var rows = $$(".ix");
  rows.forEach(function (row) {
    var summary = $("summary", row), body = $(".ix-body", row), anim = null;
    summary.addEventListener("click", function (e) {
      if (reduce || !body.animate) return;
      e.preventDefault();
      if (anim) anim.cancel();
      if (row.open) {
        var h = body.offsetHeight;
        anim = body.animate([{ height: h + "px", opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 380, easing: "cubic-bezier(.4,0,.2,1)" });
        anim.onfinish = function () { row.open = false; anim = null; };
      } else {
        rows.forEach(function (r) { if (r !== row && r.open) r.open = false; });
        row.open = true;
        var target = body.offsetHeight;
        anim = body.animate([{ height: "0px", opacity: 0 }, { height: target + "px", opacity: 1 }], { duration: 520, easing: "cubic-bezier(.16,1,.3,1)" });
        anim.onfinish = function () { anim = null; };
        hidePeek();
      }
    });
  });

  /* ---------- work index: preview follows the pointer (mouse only) ---------- */
  var peek = $("#peek"), peekImg = peek ? $("img", peek) : null, index = $("#index");
  var px = 0, py = 0, tx = 0, ty = 0, vx = 0, peekOn = false, raf = 0, lastRow = null;
  function hidePeek() { if (!peek) return; peek.classList.remove("on"); peekOn = false; lastRow = null; }
  function loop() {
    var nx = px + (tx - px) * 0.18, ny = py + (ty - py) * 0.18;
    vx = vx * 0.8 + (nx - px) * 0.2;
    px = nx; py = ny;
    var rot = Math.max(-6, Math.min(6, vx * 0.6));
    peek.style.transform = "translate3d(" + (px + 28).toFixed(1) + "px," + (py - 90).toFixed(1) + "px,0) rotate(" + rot.toFixed(2) + "deg)";
    if (peekOn || Math.abs(tx - px) > 0.5) raf = requestAnimationFrame(loop); else raf = 0;
  }
  if (peek && index && fine && !reduce) {
    index.addEventListener("pointermove", function (e) {
      var row = e.target.closest(".ix");
      var inSummary = e.target.closest("summary");
      if (!row || !inSummary || row.open) { hidePeek(); return; }
      tx = e.clientX; ty = e.clientY;
      if (row !== lastRow) {
        lastRow = row;
        var src = row.getAttribute("data-peek");
        if (peekImg.getAttribute("src") !== src) peekImg.setAttribute("src", src);
        if (!peekOn) { px = tx; py = ty; }
      }
      if (!peekOn) { peekOn = true; peek.classList.add("on"); }
      if (!raf) raf = requestAnimationFrame(loop);
    });
    index.addEventListener("pointerleave", hidePeek);
    window.addEventListener("scroll", hidePeek, { passive: true });
  }

  /* ---------- copy email ---------- */
  var copyBtn = $("#copy");
  if (copyBtn) copyBtn.addEventListener("click", function () {
    var label = $("span", copyBtn), icon = $("use", copyBtn);
    var done = function (ok) {
      label.textContent = ok ? "Copied" : "Select the address above";
      icon.setAttribute("href", ok ? "#i-check" : "#i-copy");
      copyBtn.classList.toggle("done", ok);
      setTimeout(function () { label.textContent = "Copy email"; icon.setAttribute("href", "#i-copy"); copyBtn.classList.remove("done"); }, 2200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(copyBtn.getAttribute("data-copy")).then(function () { done(true); }, function () { done(false); });
    } else done(false);
  });
})();
