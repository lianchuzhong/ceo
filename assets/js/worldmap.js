/* 世界地图渲染器：等距圆柱投影 + 区域着色 + 微型国家标记 */
(function () {
  "use strict";
  var CA = window.CEOA || {};
  var INVITE = CA.inviteStatus || "正在邀请";
  var W = window.WORLD_MAP || { w: 1000, h: 520, paths: {}, dots: {} };
  var NS = "http://www.w3.org/2000/svg";

  function el(name, attrs) {
    var node = document.createElementNS(NS, name);
    if (attrs) Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    return node;
  }

  function gratPath(points) {
    var d = "";
    points.forEach(function (p, i) {
      d += (i ? "L" : "M") + (Math.round(p[0] * 10) / 10) + " " + (Math.round(p[1] * 10) / 10);
    });
    return d;
  }

  function project(lng, lat) {
    return [((lng + 180) / 360) * W.w, ((84 - lat) / 140) * W.h];
  }

  function render(container, opts) {
    if (!container) return null;
    opts = opts || {};
    var svg = el("svg", {
      viewBox: "0 0 " + W.w + " " + W.h,
      role: "img",
      "aria-label": "CEO 全球联盟成员国分布图"
    });
    svg.classList.add("map-svg");

    var grat = el("g", { "class": "map-grat", "aria-hidden": "true" });
    for (var lat = -30; lat <= 60; lat += 30) {
      var pts = [];
      for (var lng = -180; lng <= 180; lng += 4) pts.push(project(lng, lat));
      grat.appendChild(el("path", { d: gratPath(pts), "class": lat === 0 ? "equator" : "" }));
    }
    for (var lon = -150; lon <= 180; lon += 30) {
      var line = [];
      for (var la = -56; la <= 84; la += 4) line.push(project(lon, la));
      grat.appendChild(el("path", { d: gratPath(line) }));
    }
    svg.appendChild(grat);

    var lands = el("g", { "class": "map-lands" });
    var dots = el("g", { "class": "map-dots" });
    var showDots = opts.dots !== false;

    (CA.countries || []).forEach(function (c) {
      var d = W.paths[c.c];
      if (d) {
        var p = el("path", { d: d, "class": "land reg-" + c.reg, "data-c": c.c });
        p.setAttribute("aria-label", c.zh + " · " + c.leg + " · " + INVITE);
        if (opts.interactive) {
          p.setAttribute("tabindex", "0");
          p.setAttribute("role", "button");
        }
        lands.appendChild(p);
      }
      if (showDots && W.dots[c.c]) {
        var g = el("g", { "class": "map-dot", "data-c": c.c, tabindex: opts.interactive ? "0" : "-1", role: opts.interactive ? "button" : "presentation" });
        g.setAttribute("aria-label", c.zh + " · " + c.leg + " · " + INVITE);
        g.appendChild(el("circle", { "class": "halo", cx: W.dots[c.c][0], cy: W.dots[c.c][1], r: 6 }));
        g.appendChild(el("circle", { "class": "core", cx: W.dots[c.c][0], cy: W.dots[c.c][1], r: 2.9 }));
        dots.appendChild(g);
      }
    });
    svg.appendChild(lands);
    svg.appendChild(dots);

    var frame = el("g", { "class": "map-frame", "aria-hidden": "true", opacity: ".35" });
    frame.appendChild(el("rect", { x: 0.5, y: 0.5, width: W.w - 1, height: W.h - 1, fill: "none", stroke: "rgba(200,169,106,.18)", "stroke-width": "1" }));
    svg.appendChild(frame);

    container.appendChild(svg);
    return svg;
  }

  /* tooltip for map paths & dots */
  function bindTooltip(container, tooltip) {
    if (!container || !tooltip) return;
    var current = null;

    function place(e) {
      var pad = 16;
      var x = e.clientX + pad;
      var y = e.clientY + pad;
      var rect = tooltip.getBoundingClientRect();
      if (x + rect.width > window.innerWidth - 12) x = e.clientX - rect.width - pad;
      if (y + rect.height > window.innerHeight - 12) y = e.clientY - rect.height - pad;
      tooltip.style.left = x + "px";
      tooltip.style.top = y + "px";
    }

    function show(target, e) {
      var code = target.getAttribute("data-c");
      var c = null;
      (CA.countries || []).forEach(function (x) { if (x.c === code) c = x; });
      if (!c) return;
      tooltip.innerHTML =
        "<b>" + window.CEOA_UI.esc(c.zh) + "</b>" +
        "<span>" + window.CEOA_UI.esc(c.leg) + "</span>" +
        "<em>" + window.CEOA_UI.esc(c.c) + " · " + window.CEOA_UI.esc(window.CEOA_UI.region(c.reg).zh) + " · " + window.CEOA_UI.esc(window.CEOA_UI.tierName(c.t)) + " · " + window.CEOA_UI.esc(INVITE) + "</em>";
      tooltip.classList.add("show");
      place(e);
    }

    container.addEventListener("pointerover", function (e) {
      var t = e.target.closest(".land, .map-dot");
      if (!t || !container.contains(t) || t === current) return;
      current = t;
      show(t, e);
    });
    container.addEventListener("pointermove", function (e) {
      if (!current) return;
      place(e);
    });
    container.addEventListener("pointerout", function (e) {
      var t = e.target.closest(".land, .map-dot");
      if (!t) return;
      var to = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest(".land, .map-dot") : null;
      if (to === t) return;
      current = null;
      tooltip.classList.remove("show");
    });
    container.addEventListener("scroll", function () { tooltip.classList.remove("show"); current = null; }, true);
  }

  window.WorldMap = { render: render, bindTooltip: bindTooltip, project: project, W: W };
})();
