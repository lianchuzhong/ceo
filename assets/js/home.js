/* 首页：旋转地球 + 名录预览 */
(function () {
  "use strict";
  var CA = window.CEOA || {};
  var UI = window.CEOA_UI;
  if (!UI) return;
  var INVITE = CA.inviteStatus || "正在邀请";

  /* ---------------- globe ---------------- */
  var canvas = document.getElementById("globeCanvas");
  if (canvas) {
    var ctx = canvas.getContext("2d");
    var wrap = canvas.parentElement;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, R = 0, cx = 0, cy = 0;
    var rot = 104, tilt = 20;
    var dragging = false, lastX = 0, lastY = 0, startRot = 0, startTilt = 0;
    var lastInteract = 0, visible = true, raf = 0, t0 = performance.now();

    var COLOR = {
      asia: [200, 169, 106],
      europe: [127, 164, 201],
      africa: [201, 138, 94],
      namerica: [111, 179, 163],
      samerica: [201, 127, 136],
      oceania: [157, 146, 207]
    };
    var HUBS = [
      [39.9, 116.4], [1.35, 103.8], [25.2, 55.3], [51.5, -0.1], [48.9, 2.3],
      [52.5, 13.4], [55.8, 37.6], [40.7, -74.0], [-23.5, -46.6], [-26.2, 28.0],
      [35.7, 139.7], [37.6, 127.0], [19.1, 72.9], [-1.3, 36.8], [43.7, -79.4],
      [19.4, -99.1], [-34.6, -58.4], [24.7, 46.7], [-6.2, 106.8], [30.0, 31.2]
    ];
    var ARCS = [[0,1],[0,2],[2,3],[3,7],[7,8],[8,9],[9,2],[6,0],[10,11],[12,13],[13,2],[14,7],[8,16],[15,7],[5,3],[18,1],[17,2],[4,3],[19,2]];

    function resize() {
      var r = wrap.getBoundingClientRect();
      W = r.width; H = r.height;
      R = Math.min(W, H) * 0.405;
      cx = W / 2; cy = H / 2;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function project(lat, lng) {
      var D = Math.PI / 180;
      var phi = lat * D;
      var lam = (lng - rot) * D;
      var phi0 = tilt * D;
      var cosPhi = Math.cos(phi), sinPhi = Math.sin(phi);
      var cosLam = Math.cos(lam);
      var cosc = Math.sin(phi0) * sinPhi + Math.cos(phi0) * cosPhi * cosLam;
      var x = R * cosPhi * Math.sin(lam);
      var y = -R * (Math.cos(phi0) * sinPhi - Math.sin(phi0) * cosPhi * cosLam);
      return { x: cx + x, y: cy + y, vis: cosc >= 0 };
    }

    function strokeVisible(points, style, width, dash) {
      ctx.beginPath();
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.setLineDash(dash || []);
      var drawing = false;
      for (var i = 0; i < points.length; i++) {
        var p = points[i];
        if (p.vis) {
          if (!drawing) { ctx.moveTo(p.x, p.y); drawing = true; }
          else ctx.lineTo(p.x, p.y);
        } else { drawing = false; }
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    function draw(now) {
      var t = (now - t0) / 1000;
      if (!dragging && !reduce && now - lastInteract > 2200) rot += 0.05;
      if (rot > 360) rot -= 360;

      ctx.clearRect(0, 0, W, H);

      // sphere body
      var grad = ctx.createRadialGradient(cx - R * 0.28, cy - R * 0.34, R * 0.1, cx, cy, R);
      grad.addColorStop(0, "rgba(30,50,78,0.55)");
      grad.addColorStop(0.62, "rgba(12,22,38,0.4)");
      grad.addColorStop(1, "rgba(6,11,19,0.2)");
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = "rgba(200,169,106,0.26)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // outer halo
      ctx.beginPath();
      ctx.arc(cx, cy, R + 12, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(200,169,106,0.08)";
      ctx.lineWidth = 10;
      ctx.stroke();

      // graticule
      [-60, -30, 0, 30, 60].forEach(function (lat) {
        var pts = [];
        for (var lng = -180; lng <= 180; lng += 3) pts.push(project(lat, lng));
        strokeVisible(pts, lat === 0 ? "rgba(200,169,106,0.17)" : "rgba(200,169,106,0.09)", lat === 0 ? 0.8 : 0.6, lat === 0 ? [3, 4] : []);
      });
      for (var lon = 0; lon < 360; lon += 30) {
        var lp = [];
        for (var la = -82; la <= 82; la += 3) lp.push(project(la, lon));
        strokeVisible(lp, "rgba(200,169,106,0.075)", 0.6, []);
      }

      // country nodes
      (CA.countries || []).forEach(function (c) {
        var p = project(c.lat, c.lng);
        if (!p.vis) return;
        var col = COLOR[c.reg] || COLOR.asia;
        var founding = c.t === 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, founding ? 2.3 : 1.35, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + (founding ? 0.95 : 0.62) + ")";
        ctx.fill();
        if (founding) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4.6, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(" + col[0] + "," + col[1] + "," + col[2] + ",0.09)";
          ctx.fill();
        }
      });

      // network arcs
      ctx.save();
      ctx.lineCap = "round";
      ARCS.forEach(function (pair, idx) {
        var a = HUBS[pair[0]], b = HUBS[pair[1]];
        var pa = project(a[0], a[1]);
        var pb = project(b[0], b[1]);
        if (!pa.vis || !pb.vis) return;
        var mx = (pa.x + pb.x) / 2, my = (pa.y + pb.y) / 2;
        var qx = cx + (mx - cx) * 0.72, qy = cy + (my - cy) * 0.72;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.quadraticCurveTo(qx, qy, pb.x, pb.y);
        ctx.strokeStyle = "rgba(200,169,106,0.17)";
        ctx.lineWidth = 0.8;
        ctx.setLineDash([2, 7]);
        ctx.lineDashOffset = -(t * 14 + idx * 3);
        ctx.stroke();
      });
      ctx.restore();

      // hubs
      HUBS.forEach(function (h, i) {
        var p = project(h[0], h[1]);
        if (!p.vis) return;
        var pulse = (Math.sin(t * 1.15 + i * 0.7) + 1) / 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.4 + pulse * 7.5, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(229,208,162," + (0.22 * (1 - pulse)) + ")";
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(236,230,216,0.92)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, 0.9, 0, Math.PI * 2);
        ctx.fillStyle = "#c8a96a";
        ctx.fill();
      });

      // north tick
      var north = project(89, rot);
      if (north.vis) {
        ctx.beginPath();
        ctx.moveTo(north.x - 4, north.y);
        ctx.lineTo(north.x + 4, north.y);
        ctx.strokeStyle = "rgba(200,169,106,0.3)";
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      if (!reduce && visible && !document.hidden) raf = requestAnimationFrame(draw);
    }

    function start() {
      cancelAnimationFrame(raf);
      if (reduce) { draw(performance.now()); return; }
      raf = requestAnimationFrame(draw);
    }

    if (window.ResizeObserver) {
      new ResizeObserver(function () { resize(); if (reduce) draw(performance.now()); }).observe(wrap);
    } else {
      window.addEventListener("resize", function () { resize(); if (reduce) draw(performance.now()); });
    }

    canvas.addEventListener("pointerdown", function (e) {
      dragging = true;
      lastX = e.clientX; lastY = e.clientY;
      startRot = rot; startTilt = tilt;
      lastInteract = performance.now();
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      rot = startRot - (e.clientX - lastX) * 0.42;
      tilt = Math.max(-32, Math.min(56, startTilt + (e.clientY - lastY) * 0.28));
      lastInteract = performance.now();
      if (reduce) draw(performance.now());
    });
    function endDrag() { if (dragging) { dragging = false; lastInteract = performance.now(); } }
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("pointerleave", endDrag);

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible && !reduce) start();
      }, { threshold: 0.05 }).observe(canvas);
    }

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && visible && !reduce) start();
    });

    resize();
    start();
  }

  /* ---------------- marquee ---------------- */
  var marquee = document.getElementById("countryMarquee");
  if (marquee) {
    var founding = (CA.countries || []).filter(function (c) { return c.t === 1; });
    var names = founding.map(function (c) { return c.zh; });
    var html = "";
    for (var pass = 0; pass < 2; pass++) {
      names.forEach(function (n) { html += "<span>" + UI.esc(n) + "</span><i></i>"; });
    }
    marquee.innerHTML = html;
  }

  /* ---------------- home map ---------------- */
  var homeMap = document.getElementById("homeMap");
  if (homeMap && window.WorldMap) {
    var svg = window.WorldMap.render(homeMap, { interactive: false });
    var tip = document.getElementById("mapTooltip");
    if (svg && tip) {
      window.WorldMap.bindTooltip(svg, tip);
      svg.addEventListener("click", function (e) {
        var target = e.target.closest("[data-c]");
        if (!target) return;
        window.location.href = "senate.html#" + target.getAttribute("data-c");
      });
    }
  }

  /* ---------------- region counts ---------------- */
  var counts = document.getElementById("regionCounts");
  if (counts) {
    var total = (CA.countries || []).length;
    var html = "";
    (CA.regions || []).forEach(function (r) {
      var n = (CA.countries || []).filter(function (c) { return c.reg === r.k; }).length;
      var pct = total ? Math.round((n / total) * 100) : 0;
      html += '<dl class="aside-row"><dt>' + UI.esc(r.zh) + "</dt><dd>" + n + " 个受邀立法机构 <small>" +
        UI.esc(r.en) + " · " + pct + "%</small></dd></dl>";
    });
    counts.innerHTML = html;
    counts.classList.add("is-grid");
  }

  /* ---------------- featured CEOs ---------------- */
  var featured = document.getElementById("featuredCeos");
  if (featured) {
    var picks = ["gca-001", "gca-007", "gca-008", "gca-024"];
    var ceos = CA.ceos || [];
    var out = "";
    picks.forEach(function (id) {
      var c = null;
      for (var i = 0; i < ceos.length; i++) if (ceos[i].id === id) c = ceos[i];
      if (!c) return;
      var country = UI.country(c.c);
      out += '<a class="ceo-card" href="ceos.html#' + c.id + '" data-invite="true" aria-label="查看' + UI.esc(c.zh) + '的邀请资料，' + UI.esc(INVITE) + '">' +
        '<span class="invite-chip">' + UI.esc(INVITE) + "</span>" +
        '<span class="ceo-avatar ' + (UI.isLatin(c) ? "latin" : "") + '">' + UI.esc(UI.initials(c)) + "</span>" +
        '<span class="ceo-name">' + UI.esc(c.zh) + "<small>" + UI.esc(c.en) + "</small></span>" +
        '<span class="ceo-role"><b>' + UI.esc(c.org) + "</b>" + UI.esc(c.role) + "</span>" +
        '<span class="tags">' + c.tags.slice(0, 2).map(function (t) { return "<span>" + UI.esc(t) + "</span>"; }).join("") + "</span>" +
        '<span class="ceo-foot"><span class="loc">' + UI.esc(country ? country.zh : c.c) + " · " + UI.esc(UI.region(country ? country.reg : "asia").zh) + "</span>" +
        '<span class="arrow">→</span></span></a>';
    });
    featured.innerHTML = out;
  }
})();
