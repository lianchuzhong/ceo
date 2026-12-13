/* 参议院名录：交互地图 + 检索 + 分页 */
(function () {
  "use strict";
  var CA = window.CEOA || {};
  var UI = window.CEOA_UI;
  if (!UI) return;

  var state = { region: "all", tier: "all", q: "", selected: "CN", limit: 60 };
  var countries = CA.countries || [];
  var INVITE = CA.inviteStatus || "正在邀请";

  function setStat(name, value) {
    UI.qsa('[data-stat="' + name + '"]').forEach(function (el) { el.textContent = value; });
  }
  setStat("countries", countries.length);
  setStat("founding", countries.filter(function (c) { return c.t === 1; }).length);
  setStat("permanent", countries.filter(function (c) { return c.t === 2; }).length);

  /* ---------- map ---------- */
  var mapEl = document.getElementById("worldMap");
  var mapSection = document.getElementById("mapSection");
  var detailEl = document.getElementById("countryDetail");
  var tooltip = document.getElementById("mapTooltip");
  var svg = null;
  if (mapEl && window.WorldMap) {
    svg = window.WorldMap.render(mapEl, { interactive: true });
    if (svg && tooltip) window.WorldMap.bindTooltip(svg, tooltip);
  }

  function markSelected() {
    if (!svg) return;
    UI.qsa("[data-c]", svg).forEach(function (n) {
      n.classList.toggle("is-selected", n.getAttribute("data-c") === state.selected);
    });
  }

  function detailHtml(c) {
    var ceoN = UI.ceoCount(c.c);
    var seat = UI.tierName(c.t);
    var rel = ceoN > 0
      ? '<a class="btn btn-ghost btn-sm btn-block" href="ceos.html?country=' + c.c + '">查看该国 CEO 邀请名录 <span aria-hidden="true">→</span></a>'
      : '<a class="btn btn-ghost btn-sm btn-block" href="ceos.html">浏览全球 CEO 邀请名录 <span aria-hidden="true">→</span></a>';
    return '<span class="aside-kicker">Invitation in Progress · ' + UI.esc(INVITE) + "</span>" +
      '<div class="aside-code-row"><div class="code-badge">' + UI.esc(c.c) + "</div>" +
      "<div><h3>" + UI.esc(c.zh) + "<small>" + UI.esc(c.en) + "</small></h3></div></div>" +
      '<div class="aside-body">' +
      '<dl class="aside-row"><dt>立法机构</dt><dd>' + UI.esc(c.leg) + "<small>" + UI.esc(c.legEn) + "</small></dd></dl>" +
      '<dl class="aside-row"><dt>首都</dt><dd>' + UI.esc(c.cap) + " <small>" + UI.esc(UI.region(c.reg).zh) + "</small></dd></dl>" +
      '<dl class="aside-row"><dt>邀请状态</dt><dd><span class="invite-chip">' + UI.esc(INVITE) + "</span></dd></dl>" +
      '<dl class="aside-row"><dt>邀请时间</dt><dd class="mono">' + UI.date(c.d) + "</dd></dl>" +
      '<dl class="aside-row"><dt>邀请席位</dt><dd><span class="' + UI.tierClass(c.t) + '">' + UI.tierName(c.t) + "</span></dd></dl>" +
      '<dl class="aside-row"><dt>邀请编号</dt><dd class="mono">GCA-INV-SEN-' + c.c + "-" + c.d.slice(0, 4) + "</dd></dl>" +
      "</div>" +
      '<div class="aside-foot">' +
      '<div class="aside-count"><span>本国 CEO 邀请对象</span><b>' + ceoN + "</b></div>" + rel +
      '<p class="aside-hint">' + UI.esc(seat) + " · 当前状态：" + UI.esc(INVITE) + "，尚未完成正式确认<br>点击地图或下方名录切换国家</p>" +
      "</div>";
  }

  function select(code, opts) {
    opts = opts || {};
    var c = UI.country(code);
    if (!c) return;
    state.selected = code;
    markSelected();
    if (detailEl) {
      detailEl.innerHTML = detailHtml(c);
      detailEl.setAttribute("aria-live", "polite");
    }
    UI.qsa(".country-card").forEach(function (card) {
      card.classList.toggle("is-selected", card.getAttribute("data-c") === code);
    });
    if (history.replaceState) history.replaceState(null, "", "#" + code);
    if (opts.scroll && mapSection) {
      mapSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  if (svg) {
    svg.addEventListener("click", function (e) {
      var t = e.target.closest("[data-c]");
      if (t) select(t.getAttribute("data-c"));
    });
    svg.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      var t = e.target.closest("[data-c]");
      if (!t) return;
      e.preventDefault();
      select(t.getAttribute("data-c"));
    });
  }

  /* ---------- filters ---------- */
  var regionChips = document.getElementById("regionChips");
  if (regionChips) {
    var counts = { all: countries.length };
    (CA.regions || []).forEach(function (r) {
      counts[r.k] = countries.filter(function (c) { return c.reg === r.k; }).length;
    });
    var rh = '<button class="chip active" data-region="all">全部 <b>' + counts.all + "</b></button>";
    (CA.regions || []).forEach(function (r) {
      rh += '<button class="chip" data-region="' + r.k + '">' + UI.esc(r.zh) + " <b>" + counts[r.k] + "</b></button>";
    });
    regionChips.innerHTML = rh;
    regionChips.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-region]");
      if (!btn) return;
      state.region = btn.getAttribute("data-region");
      state.limit = 60;
      UI.qsa(".chip", regionChips).forEach(function (b) { b.classList.toggle("active", b === btn); });
      renderGrid();
    });
  }

  var search = document.getElementById("countrySearch");
  if (search) {
    var timer = 0;
    search.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        state.q = search.value.trim().toLowerCase();
        state.limit = 60;
        renderGrid();
      }, 120);
    });
  }

  var tierFilter = document.getElementById("tierFilter");
  if (tierFilter) {
    tierFilter.addEventListener("change", function () {
      state.tier = tierFilter.value;
      state.limit = 60;
      renderGrid();
    });
  }

  var loadMore = document.getElementById("loadMore");
  if (loadMore) {
    loadMore.addEventListener("click", function () {
      state.limit += 60;
      renderGrid();
    });
  }

  /* ---------- grid ---------- */
  var grid = document.getElementById("countryGrid");
  var resultLine = document.getElementById("resultLine");

  function filtered() {
    return countries.filter(function (c) {
      if (state.region !== "all" && c.reg !== state.region) return false;
      if (state.tier !== "all" && String(c.t) !== state.tier) return false;
      if (!state.q) return true;
      var hay = [c.zh, c.en, c.c, c.leg, c.legEn, c.cap].join(" ").toLowerCase();
      return hay.indexOf(state.q) !== -1;
    });
  }

  function renderGrid() {
    if (!grid) return;
    var list = filtered();
    if (resultLine) {
      resultLine.innerHTML = "<span>已筛选 <b>" + list.length + "</b> / " + countries.length + " 个受邀立法机构</span>" +
        "<span>全部条目标注「" + UI.esc(INVITE) + "」</span>";
    }
    var shown = list.slice(0, state.limit);
    if (!shown.length) {
      grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><b>未找到匹配的受邀国家</b>试试国家名称、英文代码或立法机构名称。</div>';
    } else {
      grid.innerHTML = shown.map(function (c) {
        return '<button class="country-card' + (c.c === state.selected ? " is-selected" : "") + '" data-c="' + c.c + '" data-invite="true" aria-label="查看' + UI.esc(c.zh) + '参议院邀请状态，' + UI.esc(INVITE) + '">' +
          '<span class="cc">' + c.c + "</span>" +
          '<span class="cc-main"><span class="cc-name">' + UI.esc(c.zh) + " <em>" + UI.esc(c.en) + "</em></span>" +
          '<span class="cc-sub">' + UI.esc(c.leg) + "</span></span>" +
          '<span class="cc-meta"><span class="invite-chip">' + UI.esc(INVITE) + '</span><span class="' + UI.tierClass(c.t) + '">' + UI.tierName(c.t) + "</span></span>" +
          "</button>";
      }).join("");
    }
    grid.setAttribute("aria-live", "polite");
    if (loadMore) {
      loadMore.style.display = list.length > state.limit ? "" : "none";
      var left = Math.max(0, list.length - state.limit);
      loadMore.innerHTML = "加载更多 <b class=\"mono\" style=\"margin-left:8px;color:var(--gold)\">" + left + "</b>";
    }
  }

  if (grid) {
    grid.addEventListener("click", function (e) {
      var card = e.target.closest("[data-c]");
      if (!card) return;
      select(card.getAttribute("data-c"), { scroll: true });
    });
  }

  renderGrid();

  /* initial selection */
  var hash = (location.hash || "").replace("#", "").toUpperCase();
  var param = null;
  try { param = new URLSearchParams(location.search).get("country"); } catch (err) { param = null; }
  var initial = hash && UI.country(hash) ? hash : (param && UI.country(param.toUpperCase()) ? param.toUpperCase() : "CN");
  select(initial);

  window.addEventListener("hashchange", function () {
    var code = (location.hash || "").replace("#", "").toUpperCase();
    if (UI.country(code)) select(code);
  });
})();
