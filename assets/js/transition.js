/* Page-to-page transition between the portfolio and the pipeline page.
   Native cross-document View Transitions (CSS @view-transition in base.css) need no script.
   Where they are missing, a veil in the page colour fades over the page on leave and lifts on arrival. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if ("CSSViewTransitionRule" in window || reduce) { root.classList.remove("pg-pre"); return; }

  var doneT;
  function show() {
    root.classList.remove("pg-pre", "pg-leaving");
    clearTimeout(doneT);
    doneT = setTimeout(function () { root.classList.add("pg-done"); }, 900);
  }
  requestAnimationFrame(function () { requestAnimationFrame(show); });
  setTimeout(show, 400);
  window.addEventListener("pageshow", show);

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    var u;
    try { u = new URL(a.href, location.href); } catch (err) { return; }
    if (u.origin !== location.origin || u.pathname === location.pathname || /\.(pdf|png|jpe?g|webp|docx?|xlsx?)$/i.test(u.pathname)) return;
    e.preventDefault();
    clearTimeout(doneT);
    root.classList.remove("pg-done");
    void root.offsetWidth;
    root.classList.add("pg-leaving");
    setTimeout(function () { location.href = u.href; }, 260);
  });
})();
