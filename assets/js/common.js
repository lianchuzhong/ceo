/* CEO 全球联盟 · 通用脚本 */
(function () {
  "use strict";

  var CA = window.CEOA || {};
  var UI = {};

  UI.qs = function (sel, root) { return (root || document).querySelector(sel); };
  UI.qsa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  UI.esc = function (str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  };
  UI.region = function (k) {
    var list = CA.regions || [];
    for (var i = 0; i < list.length; i++) if (list[i].k === k) return list[i];
    return { k: k, zh: k, en: k };
  };
  UI.regionClass = function (k) { return "reg-" + (k || "asia"); };
  UI.tierName = function (t) { return t === 1 ? "创始席位" : t === 2 ? "常任席位" : "成员席位"; };
  UI.tierClass = function (t) { return "tier-chip t" + (t || 3); };
  UI.country = function (code) {
    var list = CA.countries || [];
    for (var i = 0; i < list.length; i++) if (list[i].c === code) return list[i];
    return null;
  };
  UI.ceoCount = function (code) {
    return (CA.ceos || []).filter(function (x) { return x.c === code; }).length;
  };
  UI.isLatin = function (ceo) {
    if (!ceo) return false;
    var zh = String(ceo.zh || "");
    if (/[\u00b7\u2022\u30fb]/.test(zh)) return true;
    return !/[\u4e00-\u9fa5]/.test(zh) && /[A-Za-z]/.test(String(ceo.en || ""));
  };
  UI.initials = function (ceo) {
    if (!ceo) return "—";
    if (!UI.isLatin(ceo)) {
      return String(ceo.zh || ceo.en || "").slice(0, 1);
    }
    var parts = String(ceo.en || ceo.zh || "").trim().split(/[\s-]+/).filter(Boolean);
    if (!parts.length) return "—";
    var raw = parts[0].charAt(0) + parts[parts.length - 1].charAt(0);
    return raw.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
  };
  UI.date = function (d) { return String(d || "").replace(/-/g, "."); };
  UI.cnNum = function (n) { return Number(n).toLocaleString("en-US"); };

  UI.toast = function (msg) {
    var el = document.getElementById("toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    clearTimeout(UI._toastTimer);
    requestAnimationFrame(function () { el.classList.add("show"); });
    UI._toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2600);
  };

  /* ---------- modal ---------- */
  UI.openModal = function (id) {
    var m = document.getElementById(id);
    if (!m) return;
    m.classList.add("open");
    m.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    var focusable = m.querySelector("[data-autofocus]") || m.querySelector(".modal-close");
    if (focusable) setTimeout(function () { focusable.focus(); }, 40);
    UI._lastFocus = document.activeElement;
  };
  UI.closeModal = function (id) {
    var m = document.getElementById(id);
    if (!m) return;
    m.classList.remove("open");
    m.setAttribute("aria-hidden", "true");
    if (!document.querySelector(".modal.open")) document.body.style.overflow = "";
    if (UI._lastFocus && UI._lastFocus.focus) UI._lastFocus.focus();
  };
  function initModals() {
    UI.qsa(".modal").forEach(function (m) {
      m.setAttribute("aria-hidden", "true");
      m.addEventListener("click", function (e) {
        if (e.target.closest("[data-close]")) UI.closeModal(m.id);
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      var open = document.querySelector(".modal.open");
      if (open) UI.closeModal(open.id);
      if (document.body.classList.contains("nav-open")) {
        document.body.classList.remove("nav-open");
        var t = document.getElementById("navToggle");
        if (t) t.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- header / nav ---------- */
  function initNav() {
    var header = document.getElementById("siteHeader");
    var toggle = document.getElementById("navToggle");
    function onScroll() {
      if (header) header.classList.toggle("is-scrolled", window.scrollY > 12);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    if (toggle) {
      toggle.addEventListener("click", function () {
        var open = document.body.classList.toggle("nav-open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }
    UI.qsa(".nav a").forEach(function (a) {
      a.addEventListener("click", function () {
        document.body.classList.remove("nav-open");
        if (toggle) toggle.setAttribute("aria-expanded", "false");
      });
    });

    var page = document.body.getAttribute("data-page");
    if (page) {
      UI.qsa('.nav a[data-nav="' + page + '"]').forEach(function (a) { a.classList.add("active"); });
    }

    var year = document.getElementById("year");
    if (year) year.textContent = new Date().getFullYear();
  }

  /* ---------- reveal ---------- */
  function initReveal() {
    var items = UI.qsa("[data-reveal]");
    if (!items.length) return;
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- counters ---------- */
  function initCounters() {
    var items = UI.qsa("[data-count]");
    if (!items.length) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      items.forEach(function (el) { el.textContent = UI.cnNum(el.getAttribute("data-count")); });
      return;
    }
    function run(el) {
      var target = parseInt(el.getAttribute("data-count"), 10) || 0;
      var dur = 1400;
      var start = 0;
      function tick(ts) {
        if (!start) start = ts;
        var p = Math.min(1, (ts - start) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = UI.cnNum(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
    if (!("IntersectionObserver" in window)) { items.forEach(run); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { run(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.5 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- reading progress ---------- */
  function initReadingProgress() {
    var bar = document.getElementById("readingProgress");
    if (!bar) return;
    var fill = bar.querySelector("i");
    function update() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
      fill.style.width = (p * 100).toFixed(2) + "%";
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
  }

  /* ---------- boot ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    initNav();
    initModals();
    initReveal();
    initCounters();
    initReadingProgress();
  });

  window.CEOA_UI = UI;
})();
