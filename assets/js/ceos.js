/* CEO 名录：筛选 + 详情弹窗 */
(function () {
  "use strict";
  var CA = window.CEOA || {};
  var UI = window.CEOA_UI;
  if (!UI) return;

  var SECTORS = {
    tech: "科技与人工智能",
    finance: "金融与投资",
    energy: "能源与气候",
    industry: "先进制造",
    logistics: "物流与航运",
    health: "医疗健康",
    agri: "农业与食品",
    resources: "资源与矿业",
    consumer: "消费与零售"
  };

  var ceos = CA.ceos || [];
  var INVITE = CA.inviteStatus || "正在邀请";
  var state = { region: "all", sector: "all", q: "", country: "" };

  function sectorName(k) { return SECTORS[k] || k; }

  function setStat(name, value) {
    UI.qsa('[data-stat="' + name + '"]').forEach(function (el) { el.textContent = value; });
  }
  setStat("ceos", ceos.length);
  setStat("ceoCountries", new Set(ceos.map(function (c) { return c.c; })).size);
  setStat("ceoSectors", new Set(ceos.map(function (c) { return c.sec; })).size);

  /* ---------- region chips ---------- */
  var regionChips = document.getElementById("ceoRegionChips");
  if (regionChips) {
    var counts = { all: ceos.length };
    (CA.regions || []).forEach(function (r) {
      counts[r.k] = ceos.filter(function (c) {
        var country = UI.country(c.c);
        return country && country.reg === r.k;
      }).length;
    });
    var html = '<button class="chip active" data-region="all">全部 <b>' + counts.all + "</b></button>";
    (CA.regions || []).forEach(function (r) {
      if (!counts[r.k]) return;
      html += '<button class="chip" data-region="' + r.k + '">' + UI.esc(r.zh) + " <b>" + counts[r.k] + "</b></button>";
    });
    regionChips.innerHTML = html;
    regionChips.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-region]");
      if (!btn) return;
      state.region = btn.getAttribute("data-region");
      UI.qsa(".chip", regionChips).forEach(function (b) { b.classList.toggle("active", b === btn); });
      render();
    });
  }

  /* ---------- sector select ---------- */
  var sectorSelect = document.getElementById("sectorFilter");
  if (sectorSelect) {
    var opts = '<option value="all">全部产业领域</option>';
    Object.keys(SECTORS).forEach(function (k) {
      var n = ceos.filter(function (c) { return c.sec === k; }).length;
      if (n) opts += '<option value="' + k + '">' + SECTORS[k] + "（" + n + "）</option>";
    });
    sectorSelect.innerHTML = opts;
    sectorSelect.addEventListener("change", function () {
      state.sector = sectorSelect.value;
      render();
    });
  }

  /* ---------- search ---------- */
  var search = document.getElementById("ceoSearch");
  var timer = 0;
  if (search) {
    search.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        state.q = search.value.trim().toLowerCase();
        state.country = "";
        var tag = document.getElementById("countryFilterTag");
        if (tag) tag.remove();
        render();
      }, 120);
    });
  }

  /* ---------- country prefilter ---------- */
  try {
    var param = new URLSearchParams(location.search).get("country");
    if (param) {
      var c = UI.country(param.toUpperCase());
      if (c) {
        state.country = c.c;
        state.q = c.zh.toLowerCase();
        if (search) search.value = c.zh;
        var toolbar = document.querySelector(".toolbar");
        if (toolbar) {
          var tag = document.createElement("span");
          tag.className = "chip active";
          tag.id = "countryFilterTag";
          tag.innerHTML = "国家筛选：" + UI.esc(c.zh) + ' <button aria-label="清除国家筛选" style="color:inherit">×</button>';
          tag.querySelector("button").addEventListener("click", function () {
            state.country = "";
            state.q = "";
            if (search) search.value = "";
            tag.remove();
            render();
          });
          toolbar.appendChild(tag);
        }
      }
    }
  } catch (err) { /* ignore */ }

  /* ---------- cards ---------- */
  var grid = document.getElementById("ceoGrid");
  var resultLine = document.getElementById("ceoResultLine");

  function filtered() {
    return ceos.filter(function (c) {
      var country = UI.country(c.c);
      if (state.region !== "all" && (!country || country.reg !== state.region)) return false;
      if (state.sector !== "all" && c.sec !== state.sector) return false;
      if (!state.q) return true;
      var hay = [c.zh, c.en, c.org, c.role, (c.tags || []).join(" "), country ? country.zh + " " + country.en + " " + country.reg : c.c, sectorName(c.sec)].join(" ").toLowerCase();
      return hay.indexOf(state.q) !== -1;
    });
  }

  function cardHtml(c) {
    var country = UI.country(c.c);
    return '<button class="ceo-card" data-ceo="' + c.id + '" data-invite="true" aria-label="查看' + UI.esc(c.zh) + '的邀请资料，' + UI.esc(INVITE) + '">' +
      '<span class="invite-chip">' + UI.esc(INVITE) + "</span>" +
      '<span class="ceo-avatar ' + (UI.isLatin(c) ? "latin" : "") + '">' + UI.esc(UI.initials(c)) + "</span>" +
      '<span class="ceo-name">' + UI.esc(c.zh) + "<small>" + UI.esc(c.en) + "</small></span>" +
      '<span class="ceo-role"><b>' + UI.esc(c.org) + "</b>" + UI.esc(c.role) + "</span>" +
      '<span class="tags">' + (c.tags || []).slice(0, 3).map(function (t) { return "<span>" + UI.esc(t) + "</span>"; }).join("") + "</span>" +
      '<span class="ceo-foot"><span class="loc">' + UI.esc(country ? country.zh : c.c) + "</span><span class=\"arrow\">→</span></span>" +
      "</button>";
  }

  function render() {
    if (!grid) return;
    var list = filtered();
    if (resultLine) {
      resultLine.innerHTML = "<span>共 <b>" + list.length + "</b> 位正在邀请的常务理事人选</span><span>全部条目标注「" + UI.esc(INVITE) + "」</span>";
    }
    if (!list.length) {
      grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><b>没有匹配的邀请对象</b>试试其他姓名、机构或产业领域。</div>';
      return;
    }
    grid.innerHTML = list.map(cardHtml).join("");
    grid.setAttribute("aria-live", "polite");
  }

  if (grid) {
    grid.addEventListener("click", function (e) {
      var card = e.target.closest("[data-ceo]");
      if (card) openCeo(card.getAttribute("data-ceo"));
    });
  }

  /* ---------- modal ---------- */
  var modalBody = document.getElementById("ceoModalBody");

  function openCeo(id) {
    var c = null;
    for (var i = 0; i < ceos.length; i++) if (ceos[i].id === id) c = ceos[i];
    if (!c || !modalBody) return;
    var country = UI.country(c.c);
    modalBody.innerHTML =
      '<div class="ceo-modal-head">' +
      '<span class="ceo-avatar ' + (UI.isLatin(c) ? "latin" : "") + '">' + UI.esc(UI.initials(c)) + "</span>" +
      "<div><span class=\"eyebrow\" style=\"font-size:8px\">" + UI.esc(INVITE) + " · " + UI.esc(c.tier) + "</span>" +
      '<h3 id="ceoModalTitle">' + UI.esc(c.zh) + "</h3>" +
      '<div class="en">' + UI.esc(c.en) + "</div>" +
      '<div class="org"><b>' + UI.esc(c.org) + "</b> · " + UI.esc(c.role) + "</div>" +
      '<div class="invite-row"><span class="invite-chip">' + UI.esc(INVITE) + "</span></div></div></div>" +
      '<div class="modal-meta">' +
      "<div><dt>国家 / 地区</dt><dd>" + UI.esc(country ? country.zh : c.c) + " · " + UI.esc(country ? UI.region(country.reg).zh : "") + "</dd></div>" +
      "<div><dt>产业领域</dt><dd>" + UI.esc(sectorName(c.sec)) + "</dd></div>" +
      "<div><dt>邀请席位</dt><dd>" + UI.esc(c.tier) + "</dd></div>" +
      "<div><dt>邀请时间</dt><dd class=\"mono\">" + UI.date(c.since) + "</dd></div>" +
      "</div>" +
      '<p class="modal-bio">' + UI.esc(c.bio) + "</p>" +
      '<div class="modal-tags">' + (c.tags || []).map(function (t) { return "<span>" + UI.esc(t) + "</span>"; }).join("") + "</div>" +
      '<div class="modal-passport"><span>CEO Risk Passport · 风险护照预留编号</span><b>' + UI.esc(c.passport) + "</b></div>";
    UI.openModal("ceoModal");
    if (history.replaceState) history.replaceState(null, "", "#" + c.id);
  }

  render();

  var hash = (location.hash || "").replace("#", "");
  if (hash && /^gca-/.test(hash)) {
    setTimeout(function () { openCeo(hash); }, 60);
  }
})();
