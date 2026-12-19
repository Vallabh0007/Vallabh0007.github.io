(function () {
  "use strict";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Animated data-flow background ---------- */
  var canvas = document.getElementById("flow");
  var ctx = canvas.getContext("2d");
  var nodes = [], packets = [], W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
  var mouse = { x: -9999, y: -9999 };

  function buildGraph() {
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    nodes = [];
    var count = Math.round(Math.min(70, (W * H) / 22000));
    for (var i = 0; i < count; i++) {
      nodes.push({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.15, vy: (Math.random() - 0.5) * 0.15,
        r: Math.random() * 1.6 + 0.8, links: []
      });
    }
    nodes.forEach(function (n, i) {
      var near = nodes
        .map(function (m, j) { return { j: j, d: Math.hypot(m.x - n.x, m.y - n.y) }; })
        .filter(function (o) { return o.j !== i; })
        .sort(function (a, b) { return a.d - b.d; })
        .slice(0, 2);
      n.links = near.map(function (o) { return o.j; });
    });
    packets = [];
  }

  function spawnPacket() {
    var a = Math.floor(Math.random() * nodes.length);
    if (!nodes[a] || !nodes[a].links.length) return;
    var b = nodes[a].links[Math.floor(Math.random() * nodes[a].links.length)];
    packets.push({ a: a, b: b, t: 0, s: 0.004 + Math.random() * 0.008 });
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      n.x += n.vx; n.y += n.vy;
      if (n.x < -20) n.x = W + 20; if (n.x > W + 20) n.x = -20;
      if (n.y < -20) n.y = H + 20; if (n.y > H + 20) n.y = -20;
    }
    ctx.lineWidth = 1;
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      for (var k = 0; k < n.links.length; k++) {
        var m = nodes[n.links[k]];
        var d = Math.hypot(m.x - n.x, m.y - n.y);
        if (d > 260) continue;
        var md = Math.hypot((n.x + m.x) / 2 - mouse.x, (n.y + m.y) / 2 - mouse.y);
        var boost = md < 180 ? (1 - md / 180) * 0.35 : 0;
        ctx.strokeStyle = "rgba(0,229,255," + ((1 - d / 260) * 0.14 + boost) + ")";
        ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, m.y); ctx.stroke();
      }
    }
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      var nd = Math.hypot(n.x - mouse.x, n.y - mouse.y);
      ctx.fillStyle = nd < 160 ? "rgba(0,229,255,0.95)" : "rgba(0,229,255,0.45)";
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r + (nd < 160 ? 1 : 0), 0, Math.PI * 2); ctx.fill();
    }
    if (packets.length < nodes.length * 0.6 && Math.random() < 0.25) spawnPacket();
    for (i = packets.length - 1; i >= 0; i--) {
      var p = packets[i], A = nodes[p.a], B = nodes[p.b];
      p.t += p.s;
      if (!A || !B || p.t >= 1 || Math.hypot(B.x - A.x, B.y - A.y) > 260) { packets.splice(i, 1); continue; }
      var x = A.x + (B.x - A.x) * p.t, y = A.y + (B.y - A.y) * p.t;
      ctx.fillStyle = "rgba(122,243,255,0.9)";
      ctx.shadowColor = "#00e5ff"; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
    if (!reduceMotion) requestAnimationFrame(draw);
  }

  buildGraph();
  draw();
  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { buildGraph(); if (reduceMotion) draw(); }, 150);
  });

  /* ---------- Cursor glow ---------- */
  var glow = document.getElementById("glow");
  window.addEventListener("pointermove", function (e) {
    mouse.x = e.clientX; mouse.y = e.clientY;
    glow.style.transform = "translate(" + (e.clientX - 260) + "px," + (e.clientY - 260) + "px)";
  });
  glow.style.transform = "translate(-9999px,-9999px)";

  /* ---------- Terminal typing ---------- */
  var term = document.getElementById("term");
  var lines = [
    ['<span class="c">$</span> ', "python run_pipeline.py --date today"],
    ['<span class="d">[extract]  </span>', "pulling 4 sources ............ <span class=\"ok\">done</span>"],
    ['<span class="d">[validate] </span>', "schema + null checks ......... <span class=\"ok\">passed</span>"],
    ['<span class="d">[transform]</span>', " clean → join → aggregate .... <span class=\"ok\">done</span>"],
    ['<span class="d">[load]     </span>', "write partitioned parquet .... <span class=\"ok\">done</span>"],
    ['<span class="d">[publish]  </span>', "refresh analytics tables ..... <span class=\"ok\">done</span>"],
    ["", ""],
    ['<span class="ok">✓</span> ', "pipeline succeeded · <span class=\"c\">2.4M</span> rows · 0 failed checks"],
    ['<span class="c">$</span> ', "whoami"],
    ["", "vallabha — <span class=\"c\">data engineer</span>"]
  ];
  function stripTags(s) { var d = document.createElement("div"); d.innerHTML = s; return d.textContent; }

  function typeTerminal() {
    if (reduceMotion) {
      term.innerHTML = lines.map(function (l) { return l[0] + l[1]; }).join("\n") + '\n<span class="c">$</span> <span class="caret"></span>';
      return;
    }
    var out = "", li = 0;
    function nextLine() {
      if (li >= lines.length) {
        term.innerHTML = out + '<span class="c">$</span> <span class="caret"></span>';
        setTimeout(function () { out = ""; li = 0; nextLine(); }, 6000);
        return;
      }
      var prefix = lines[li][0], body = lines[li][1];
      var isCmd = prefix.indexOf("$") !== -1;
      if (!isCmd) {
        out += prefix + body + "\n";
        term.innerHTML = out + '<span class="caret"></span>';
        li++;
        setTimeout(nextLine, 260 + Math.random() * 260);
        return;
      }
      var plain = stripTags(body), ci = 0;
      (function typeChar() {
        term.innerHTML = out + prefix + plain.slice(0, ci) + '<span class="caret"></span>';
        if (ci++ < plain.length) return setTimeout(typeChar, 38 + Math.random() * 40);
        out += prefix + body + "\n"; li++;
        setTimeout(nextLine, 380);
      })();
    }
    setTimeout(nextLine, 500);
  }
  typeTerminal();

  /* ---------- Nav: scrolled state, scroll spy, mobile menu ---------- */
  var nav = document.getElementById("nav");
  var toggle = document.getElementById("navToggle");
  var links = document.getElementById("navLinks");
  function onScroll() { nav.classList.toggle("scrolled", window.scrollY > 20); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  toggle.addEventListener("click", function () {
    var open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });
  links.addEventListener("click", function (e) {
    if (e.target.closest("a")) { links.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); }
  });

  var spyLinks = document.querySelectorAll("[data-spy]");
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      spyLinks.forEach(function (a) { a.classList.toggle("active", a.dataset.spy === en.target.id); });
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("main section[id]").forEach(function (s) { spy.observe(s); });

  /* ---------- Reveal on scroll ---------- */
  var reveal = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add("in"); reveal.unobserve(en.target); }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(function (el, i) {
    el.style.transitionDelay = (i % 4) * 70 + "ms";
    reveal.observe(el);
  });

  /* ---------- Pipeline stages ---------- */
  var stages = [
    { t: "Ingest", d: "Pull data from APIs, databases, files and event streams. Capture changes incrementally, land raw data untouched so it can always be replayed, and record where every row came from.", tools: ["Python", "REST APIs", "Kafka", "CDC", "Object storage"] },
    { t: "Transform", d: "Clean, deduplicate, join and model the data into clear layers: staging, intermediate and marts. Every transformation is version controlled and covered by tests.", tools: ["SQL", "dbt", "Spark", "Pandas"] },
    { t: "Store", d: "Choose storage that fits the access pattern: partitioned columnar files in a lake for scale, and a warehouse for fast analytical queries.", tools: ["Parquet", "PostgreSQL", "Data lakes", "Warehouses"] },
    { t: "Orchestrate", d: "Schedule and connect jobs as DAGs with dependencies, retries, backfills and alerts, so failures are visible and recovery is a single rerun.", tools: ["Airflow", "Docker", "CI/CD", "Monitoring"] },
    { t: "Serve", d: "Publish trusted, documented datasets for dashboards, analysts and machine learning, with freshness and quality checks that people can see.", tools: ["BI dashboards", "APIs", "Feature tables", "Docs"] }
  ];
  var stageBtns = document.querySelectorAll(".stage");
  var detail = document.getElementById("stageDetail");
  function showStage(i) {
    var s = stages[i];
    stageBtns.forEach(function (b, j) {
      b.classList.toggle("active", i === j);
      b.setAttribute("aria-selected", i === j);
    });
    detail.innerHTML =
      "<div><h3>" + s.t + "</h3><p>" + s.d + "</p></div>" +
      '<div><div class="tools-label">Typical tools</div><ul class="chips">' +
      s.tools.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul></div>";
    detail.classList.remove("swap"); void detail.offsetWidth; detail.classList.add("swap");
  }
  stageBtns.forEach(function (b) {
    b.addEventListener("click", function () { showStage(+b.dataset.stage); stopAuto(); });
  });
  showStage(0);
  var autoIdx = 0, autoTimer = reduceMotion ? null : setInterval(function () {
    autoIdx = (autoIdx + 1) % stages.length; showStage(autoIdx);
  }, 4500);
  function stopAuto() { if (autoTimer) { clearInterval(autoTimer); autoTimer = null; } }

  /* ---------- Stack cards: spotlight + tilt ---------- */
  document.querySelectorAll("[data-tilt]").forEach(function (card) {
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      card.style.setProperty("--mx", x + "px");
      card.style.setProperty("--my", y + "px");
      if (reduceMotion) return;
      var rx = ((y / r.height) - 0.5) * -6, ry = ((x / r.width) - 0.5) * 6;
      card.style.transform = "perspective(800px) rotateX(" + rx + "deg) rotateY(" + ry + "deg)";
    });
    card.addEventListener("pointerleave", function () { card.style.transform = ""; });
  });

  /* ---------- Project filters ---------- */
  var filters = document.querySelectorAll(".filter");
  var projects = document.querySelectorAll(".project");
  var empty = document.getElementById("emptyState");
  filters.forEach(function (f) {
    f.addEventListener("click", function () {
      filters.forEach(function (x) { x.classList.toggle("active", x === f); });
      var key = f.dataset.filter, shown = 0;
      projects.forEach(function (p) {
        var match = key === "all" || p.dataset.tags.split(" ").indexOf(key) !== -1;
        p.classList.toggle("hide", !match);
        if (match) { shown++; p.classList.add("in"); }
      });
      empty.hidden = shown > 0;
    });
  });

  /* ---------- Footer ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();
  var clock = document.getElementById("clock");
  function tick() {
    try {
      clock.textContent = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour12: false });
    } catch (e) { clock.textContent = new Date().toLocaleTimeString(); }
  }
  tick(); setInterval(tick, 1000);
})();
