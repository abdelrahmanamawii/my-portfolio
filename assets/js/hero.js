/* Fig. 1: six source systems converge into one row per client.
   Canvas 2D, no libraries. Records stream from each source label along a curve,
   meet at the join, and continue as one coral row. The pointer parts the stream.
   Pauses off screen and in background tabs; reduced motion draws one still frame. */
(function () {
  "use strict";
  var wrap = document.getElementById("conv");
  if (!wrap) return;
  var canvas = wrap.querySelector("canvas");
  var ctx = canvas.getContext && canvas.getContext("2d");
  if (!ctx) return;
  var labels = Array.prototype.slice.call(wrap.querySelectorAll(".conv-src li"));
  var out = document.getElementById("conv-n");
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lowPower = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.connection && navigator.connection.saveData);
  var TOTAL = 254513;

  var W = 0, H = 0, dpr = 1, anchors = [], J = { x: 0, y: 0 }, E = { x: 0, y: 0 };
  var parts = [], colors = {}, running = false, visible = false, raf = 0, last = 0, started = 0;
  var pointer = { x: -999, y: -999, on: false };
  var seed = 20261210;
  function rnd() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }

  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    colors.ink = cs.getPropertyValue("--ink-3").trim() || "#69707C";
    colors.rule = cs.getPropertyValue("--rule").trim() || "#DADDE3";
    colors.sig = cs.getPropertyValue("--sig").trim() || "#E4572E";
  }

  function layout() {
    var r = wrap.getBoundingClientRect();
    W = r.width; H = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    anchors = labels.map(function (li) {
      var b = li.getBoundingClientRect();
      return { x: b.right - r.left + 6, y: b.top - r.top + b.height / 2 };
    });
    /* the join sits a clear gap to the right of the widest label, so the streams always have room to curve */
    var labelEdge = anchors.reduce(function (m, a) { return Math.max(m, a.x); }, 0);
    J = { x: Math.min(W * 0.8, Math.max(W * 0.58, labelEdge + W * 0.16)), y: H * 0.5 };
    E = { x: W - 2, y: H * 0.5 };
    var want = Math.round(Math.max(380, Math.min(1500, W * H / 230)) * (lowPower ? 0.55 : 1));
    while (parts.length < want) parts.push(spawn(rnd()));
    if (parts.length > want) parts.length = want;
  }

  function spawn(t) {
    return { s: Math.floor(rnd() * 6), t: t, v: 0.055 + rnd() * 0.07, o: rnd() * 2 - 1, z: 0.8 + rnd() * 0.9 };
  }

  /* position on a source's curve (u in 0..1), then along the row */
  var SPLIT = 0.64;
  function place(p, res) {
    var a = anchors[p.s] || { x: 0, y: H / 2 };
    if (p.t < SPLIT) {
      var u = p.t / SPLIT, m = 1 - u;
      var c1x = a.x + (J.x - a.x) * 0.42, c1y = a.y, c2x = J.x - (J.x - a.x) * 0.3, c2y = J.y;
      res.x = m * m * m * a.x + 3 * m * m * u * c1x + 3 * m * u * u * c2x + u * u * u * J.x;
      res.y = m * m * m * a.y + 3 * m * m * u * c1y + 3 * m * u * u * c2y + u * u * u * J.y;
      res.y += p.o * 9 * Math.pow(m, 1.4);
      res.joined = false;
    } else {
      var w = (p.t - SPLIT) / (1 - SPLIT);
      res.x = J.x + (E.x - J.x) * w;
      res.y = J.y + p.o * 3.2;
      res.joined = true;
    }
    if (pointer.on) {
      var dx = res.x - pointer.x, dy = res.y - pointer.y, d2 = dx * dx + dy * dy, R = 64;
      if (d2 < R * R) {
        var d = Math.sqrt(d2) || 1, f = Math.pow(1 - d / R, 2) * 16;
        res.x += dx / d * f; res.y += dy / d * f;
      }
    }
    return res;
  }

  var tmp = { x: 0, y: 0, joined: false };
  function draw() {
    ctx.clearRect(0, 0, W, H);
    /* faint guide curves from each source to the join */
    ctx.lineWidth = 1;
    ctx.strokeStyle = colors.rule;
    ctx.beginPath();
    anchors.forEach(function (a) {
      ctx.moveTo(a.x, a.y);
      ctx.bezierCurveTo(a.x + (J.x - a.x) * 0.42, a.y, J.x - (J.x - a.x) * 0.3, J.y, J.x, J.y);
    });
    ctx.stroke();
    /* the row */
    ctx.strokeStyle = colors.sig;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(J.x, J.y); ctx.lineTo(E.x, E.y); ctx.stroke();
    /* records: one path per colour */
    ctx.fillStyle = colors.ink;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (p.t >= SPLIT) continue;
      place(p, tmp);
      var s = 1.6 * p.z;
      ctx.rect(tmp.x - s / 2, tmp.y - s / 2, s, s);
    }
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.sig;
    ctx.beginPath();
    for (var k = 0; k < parts.length; k++) {
      var q = parts[k];
      if (q.t < SPLIT) continue;
      place(q, tmp);
      var z = 1.9 * q.z;
      ctx.rect(tmp.x - z / 2, tmp.y - z / 2, z, z);
    }
    ctx.fill();
    /* the join */
    ctx.beginPath(); ctx.arc(J.x, J.y, 5, 0, Math.PI * 2); ctx.fill();
  }

  function frame(now) {
    var dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      p.t += p.v * dt * (p.t < SPLIT ? 1 : 1.6);
      if (p.t >= 1) { p.t -= 1; p.s = Math.floor(rnd() * 6); p.o = rnd() * 2 - 1; }
    }
    draw();
    if (out && started) {
      var k = Math.min(1, (now - started) / 2600), e = 1 - Math.pow(1 - k, 3);
      out.textContent = Math.round(TOTAL * e).toLocaleString("en-US");
      if (k >= 1) started = 0;
    }
    if (running) raf = requestAnimationFrame(frame);
  }

  function start() {
    if (running || reduce) return;
    running = true; last = 0;
    raf = requestAnimationFrame(frame);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  readColors();
  layout();
  /* seed a full, settled stream so the first frame is already complete */
  for (var n = 0; n < parts.length; n++) parts[n].t = rnd();
  draw();

  if (!reduce) {
    /* shared clock with the key-figure tiles (set by home.js, which loads first) */
    if (out) { out.textContent = "0"; started = window.__countStart || performance.now(); }
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible && !document.hidden) start(); else stop();
      });
      io.observe(wrap);
    } else start();
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else if (visible) start(); });
    wrap.addEventListener("pointermove", function (e) {
      var r = wrap.getBoundingClientRect();
      pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.on = e.pointerType === "mouse";
    });
    wrap.addEventListener("pointerleave", function () { pointer.on = false; });
  }

  var rt = 0;
  var ro = new ResizeObserver(function () {
    cancelAnimationFrame(rt);
    rt = requestAnimationFrame(function () { layout(); draw(); });
  });
  ro.observe(wrap);
  var mo = new MutationObserver(function () { readColors(); draw(); });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); draw(); });
})();
