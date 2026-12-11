/* Mayada El-Rayes portfolio: interactions. Plain JavaScript, no dependencies. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var raf = window.requestAnimationFrame;

  raf(function () { document.body.classList.add('loaded'); });

  /* Cursor: a gold dot that grows to "View" over projects */
  var cur = document.querySelector('.cursor');
  var cx = -100, cy = -100, kx = -100, ky = -100;
  if (cur && fine && !reduce) {
    addEventListener('pointermove', function (e) { cx = e.clientX; cy = e.clientY; });
    document.querySelectorAll('[data-view]').forEach(function (el) {
      el.addEventListener('pointerenter', function () { cur.classList.add('big'); });
      el.addEventListener('pointerleave', function () { cur.classList.remove('big'); });
    });
  } else if (cur) { cur.remove(); cur = null; }

  /* Spotlight on the home stage */
  var stage = document.querySelector('.stage');
  var lit = document.querySelector('.wall.lit');
  var tx = innerWidth * 0.55, ty = innerHeight * 0.42, x = tx, y = ty, last = 0, t0 = performance.now();
  if (stage && lit && !reduce) {
    if (fine) stage.classList.add('lightable');
    stage.addEventListener('pointermove', function (e) {
      var r = stage.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top; last = performance.now();
    });
  }

  /* Statement: words light up in reading order */
  var st = document.getElementById('statement'), ws = [];
  if (st) {
    var words = st.textContent.trim().split(/\s+/);
    st.innerHTML = words.map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' ');
    ws = st.querySelectorAll('.w');
  }

  /* Film strip: sideways movement tied to vertical scroll */
  var film = document.querySelector('.film'), track = document.getElementById('track'), bar = document.getElementById('bar');
  function filmActive() { return film && innerWidth > 900 && !reduce; }
  function sizeFilm() {
    if (!film) return;
    if (!filmActive()) { film.style.height = 'auto'; return; }
    film.style.height = (innerHeight + Math.max(track.scrollWidth - innerWidth, 0)) + 'px';
  }
  addEventListener('resize', sizeFilm); addEventListener('load', sizeFilm); sizeFilm();

  function tick(now) {
    if (lit && !reduce) {
      if (now - last > 2200) {
        var k = (now - t0) / 1000;
        tx = innerWidth * (0.52 + 0.2 * Math.sin(k * 0.45)); ty = innerHeight * (0.42 + 0.24 * Math.sin(k * 0.7));
      }
      x += (tx - x) * 0.09; y += (ty - y) * 0.09;
      lit.style.setProperty('--x', x + 'px'); lit.style.setProperty('--y', y + 'px');
    }
    if (cur) {
      kx += (cx - kx) * 0.22; ky += (cy - ky) * 0.22;
      cur.style.transform = 'translate(' + kx + 'px,' + ky + 'px)';
    }
    if (ws.length && !reduce) {
      var sr = st.closest('.statement').getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (-sr.top + innerHeight * 0.25) / (sr.height - innerHeight * 0.6)));
      var n = Math.round(p * ws.length);
      for (var i = 0; i < ws.length; i++) ws[i].classList.toggle('on', i < n);
    }
    if (filmActive()) {
      var fr = film.getBoundingClientRect();
      var fp = Math.min(1, Math.max(0, -fr.top / (film.offsetHeight - innerHeight)));
      track.style.transform = 'translateX(' + (-fp * (track.scrollWidth - innerWidth)) + 'px)';
      bar.style.width = (fp * 100) + '%';
    }
    raf(tick);
  }
  raf(tick);

  /* Reveal images and count up figures as they enter the view */
  var io = 'IntersectionObserver' in window && !reduce ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target; io.unobserve(el);
      if (el.hasAttribute('data-count')) countUp(el); else el.classList.add('in');
    });
  }, { rootMargin: '0px 0px -12% 0px' }) : null;
  document.querySelectorAll('.reveal').forEach(function (el) { io ? io.observe(el) : el.classList.add('in'); });
  document.querySelectorAll('[data-count]').forEach(function (el) { if (io) io.observe(el); });
  function countUp(el) {
    var end = parseInt(el.getAttribute('data-count'), 10), suffix = el.getAttribute('data-suffix') || '';
    var start = performance.now(), dur = 1400;
    function step(now) {
      var t = Math.min(1, (now - start) / dur), v = Math.round(end * (1 - Math.pow(1 - t, 3)));
      el.textContent = v.toLocaleString('en-US') + suffix;
      if (t < 1) raf(step);
    }
    raf(step);
  }

  /* Gallery overlays */
  document.querySelectorAll('[data-open]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var d = document.getElementById(btn.getAttribute('data-open'));
      if (d && d.showModal) { d.showModal(); d.querySelector('.ov-imgs').scrollTop = 0; }
    });
  });
  document.querySelectorAll('dialog.overlay').forEach(function (d) {
    d.querySelector('.ov-close').addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
  });
})();

/* PDF download: inside the Claude artifact viewer, files go through the downloads capability;
   on any other host the plain download link works as usual. */
(function () {
  if (!(window.claude && typeof window.claude.use === "function")) return;
  document.addEventListener("click", async function (e) {
    var a = e.target.closest && e.target.closest("a[download]");
    if (!a) return;
    e.preventDefault();
    var label = a.textContent;
    try {
      var dl = await window.claude.use("downloads");
      if (!dl) throw { code: "unavailable" };
      a.textContent = "Preparing PDF…";
      var blob = await (await fetch(a.getAttribute("href"))).blob();
      await dl.save({ filename: a.getAttribute("href").split("/").pop(), data: blob });
      a.textContent = label;
    } catch (err) {
      if (err && (err.code === "declined" || err.code === "rate_limited")) { a.textContent = label; return; }
      a.textContent = "Download not available here";
      setTimeout(function () { a.textContent = label; }, 3000);
    }
  });
})();

/* Light that follows the pointer across Apifortyl's video concepts */
document.querySelectorAll(".concept").forEach(function (c) {
  c.addEventListener("pointermove", function (e) {
    var r = c.getBoundingClientRect();
    c.style.setProperty("--x", (e.clientX - r.left) + "px");
    c.style.setProperty("--y", (e.clientY - r.top) + "px");
  });
});

/* Full-screen viewer for project pages and overlays */
(function () {
  var v = document.getElementById("viewer");
  if (!v) return;
  var im = v.querySelector("img"), cap = v.querySelector("figcaption");
  var list = [], at = 0;
  function show(i) {
    at = (i + list.length) % list.length;
    var b = list[at], g = b.closest(".wgroup");
    var src = b.querySelector("img");
    im.src = src.getAttribute("src"); im.alt = src.alt;
    var note = g.querySelector(".note");
    cap.textContent = g.getAttribute("data-group") + "  ·  " + (at + 1) + " / " + list.length + (note ? "  ·  " + note.textContent : "");
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".wi");
    if (!b) return;
    var scope = b.closest("dialog") || document.querySelector("main");
    list = Array.prototype.slice.call(scope.querySelectorAll(".wi"));
    show(list.indexOf(b));
    if (!v.open) v.showModal();
  });
  v.querySelector(".vprev").addEventListener("click", function () { show(at - 1); });
  v.querySelector(".vnext").addEventListener("click", function () { show(at + 1); });
  v.querySelector(".vclose").addEventListener("click", function () { v.close(); });
  v.addEventListener("click", function (e) { if (e.target === v || e.target.tagName === "FIGURE") v.close(); });
  v.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") { e.preventDefault(); show(at + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); show(at - 1); }
  });
  var x0 = null;
  im.addEventListener("pointerdown", function (e) { x0 = e.clientX; });
  im.addEventListener("pointerup", function (e) {
    if (x0 === null) return; var dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1));
  });
})();
