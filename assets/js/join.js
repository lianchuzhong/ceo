/* 席位申请：双表单 + 回执生成 */
(function () {
  "use strict";
  var UI = window.CEOA_UI;
  if (!UI) return;

  var CONTACT_EMAILS = ["cllcz@foxmail.com", "lianchuzhong@hotmail.com"];
  var SECRETARIAT = CONTACT_EMAILS.join(",");

  /* ---------- tabs ---------- */
  var tabs = UI.qsa(".tab-btn");
  var panels = UI.qsa(".tab-panel");
  function activate(type) {
    tabs.forEach(function (t) {
      var on = t.getAttribute("data-tab") === type;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (p) {
      var on = p.getAttribute("data-panel") === type;
      p.classList.toggle("active", on);
      p.hidden = !on;
      p.setAttribute("aria-hidden", on ? "false" : "true");
    });
  }
  tabs.forEach(function (t) {
    t.addEventListener("click", function () {
      activate(t.getAttribute("data-tab"));
      if (history.replaceState) history.replaceState(null, "", "?type=" + t.getAttribute("data-tab"));
    });
  });
  var initialTab = "senate";
  try {
    var type = new URLSearchParams(location.search).get("type");
    if (type === "ceo" || type === "senate") initialTab = type;
  } catch (err) { /* ignore */ }
  activate(initialTab);

  /* ---------- validation ---------- */
  function markInvalid(field, on) {
    if (!field) return;
    field.classList.toggle("invalid", !!on);
    var input = field.querySelector("input, select, textarea");
    if (input) input.setAttribute("aria-invalid", on ? "true" : "false");
  }

  function validate(form) {
    var ok = true;
    UI.qsa(".field", form).forEach(function (field) {
      var input = field.querySelector("input, select, textarea");
      if (!input || !input.required) return;
      var v = String(input.value || "").trim();
      var bad = !v;
      if (!bad && input.type === "email") {
        bad = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
      }
      markInvalid(field, bad);
      if (bad) ok = false;
    });
    var check = form.querySelector('input[type="checkbox"][required]');
    if (check) {
      var wrap = check.closest(".check");
      if (wrap) wrap.classList.toggle("invalid", !check.checked);
      if (!check.checked) ok = false;
    }
    return ok;
  }

  UI.qsa(".field input, .field select, .field textarea").forEach(function (input) {
    input.addEventListener("input", function () { markInvalid(input.closest(".field"), false); });
    input.addEventListener("change", function () { markInvalid(input.closest(".field"), false); });
  });
  UI.qsa('.check input[type="checkbox"]').forEach(function (cb) {
    cb.addEventListener("change", function () {
      var wrap = cb.closest(".check");
      if (wrap) wrap.classList.remove("invalid");
    });
  });

  function fieldValue(form, name) {
    var el = form.querySelector('[name="' + name + '"]');
    if (!el) return "";
    if (el.type === "checkbox") return el.checked;
    return String(el.value || "").trim();
  }

  function pad(n) { return String(n).padStart(2, "0"); }

  function stamp() {
    var d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " +
      pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  function makeReceipt(type, rows) {
    var tag = type === "senate" ? "SEN" : "CEO";
    var d = new Date();
    var id = "CEOA-" + tag + "-" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "-" +
      String(Math.floor(1000 + Math.random() * 9000));
    var lines = [];
    lines.push("CEO 全球联盟 · 席位申请回执");
    lines.push("GLOBAL CEO ALLIANCE · APPLICATION RECEIPT");
    lines.push("================================================");
    lines.push("回执编号：" + id);
    lines.push("申请类别：" + (type === "senate" ? "国家参议院 / 立法机构" : "CEO 常务理事"));
    lines.push("提交时间：" + stamp());
    lines.push("------------------------------------------------");
    rows.forEach(function (r) {
      if (!r[1]) return;
      lines.push(r[0] + "：" + r[1]);
    });
    lines.push("------------------------------------------------");
    lines.push("后续流程：");
    lines.push("1. 联盟资格预审（5 个工作日内）");
    lines.push("2. 合规与利益冲突尽调（约 15 个工作日）");
    lines.push("3. 相关理事会表决");
    lines.push("4. 联盟公报公示并签发成员证书");
    lines.push("");
    lines.push("请将本回执与授权文件发送至：" + CONTACT_EMAILS.join(" / "));
    lines.push("本回执由申请人在浏览器本地生成，编号仅用于申请沟通。");
    return { id: id, text: lines.join("\n") };
  }

  /* ---------- receipt modal ---------- */
  var receiptText = "";
  var receiptId = "";

  function openReceipt(result) {
    receiptId = result.id;
    receiptText = result.text;
    var body = document.getElementById("receiptBody");
    if (body) body.textContent = receiptText;
    var idEl = document.getElementById("receiptId");
    if (idEl) idEl.textContent = result.id;
    var mail = document.getElementById("mailReceipt");
    if (mail) {
      var subject = "【席位申请】" + (receiptText.indexOf("参议院") !== -1 ? "参议院 / 立法机构" : "CEO 常务理事") + " · " + receiptId;
      mail.href = "mailto:" + SECRETARIAT + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(receiptText);
    }
    UI.openModal("receiptModal");
  }

  var copyBtn = document.getElementById("copyReceipt");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      function done() { UI.toast("回执已复制"); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(receiptText).then(done, fallback);
      } else { fallback(); }
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = receiptText;
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); done(); } catch (err) { UI.toast("复制失败，请手动选择文本"); }
        document.body.removeChild(ta);
      }
    });
  }

  var downloadBtn = document.getElementById("downloadReceipt");
  if (downloadBtn) {
    downloadBtn.addEventListener("click", function () {
      var blob = new Blob(["\uFEFF" + receiptText], { type: "text/plain;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = receiptId + ".txt";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      UI.toast("回执已下载");
    });
  }

  /* ---------- forms ---------- */
  var senateForm = document.getElementById("senateForm");
  var ceoForm = document.getElementById("ceoForm");

  if (senateForm) {
    senateForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate(senateForm)) {
        UI.toast("请补全必填项");
        var first = senateForm.querySelector(".field.invalid input, .field.invalid select, .check.invalid input");
        if (first) first.focus();
        return;
      }
      var rows = [
        ["国家 / 地区", fieldValue(senateForm, "country")],
        ["立法机构", fieldValue(senateForm, "institution")],
        ["官方英文名", fieldValue(senateForm, "institutionEn")],
        ["指定代表", fieldValue(senateForm, "representative")],
        ["代表职务", fieldValue(senateForm, "position")],
        ["官方邮箱", fieldValue(senateForm, "email")],
        ["联系电话", fieldValue(senateForm, "phone")],
        ["申请席位", fieldValue(senateForm, "seat")],
        ["补充说明", fieldValue(senateForm, "note")]
      ];
      openReceipt(makeReceipt("senate", rows));
      var status = document.getElementById("senateStatus");
      if (status) status.textContent = "回执已生成，请下载或发送至造物主邮箱。";
      senateForm.reset();
    });
  }

  if (ceoForm) {
    ceoForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate(ceoForm)) {
        UI.toast("请补全必填项");
        var first = ceoForm.querySelector(".field.invalid input, .field.invalid select, .check.invalid input");
        if (first) first.focus();
        return;
      }
      var rows = [
        ["姓名", fieldValue(ceoForm, "name")],
        ["英文名 / 拼音", fieldValue(ceoForm, "nameEn")],
        ["所属机构", fieldValue(ceoForm, "company")],
        ["现任职务", fieldValue(ceoForm, "title")],
        ["国家 / 地区", fieldValue(ceoForm, "country")],
        ["产业领域", fieldValue(ceoForm, "sector")],
        ["企业营收规模", fieldValue(ceoForm, "scale")],
        ["工作邮箱", fieldValue(ceoForm, "email")],
        ["联系电话", fieldValue(ceoForm, "phone")],
        ["申请席位", fieldValue(ceoForm, "tier")],
        ["个人 / 企业简介", fieldValue(ceoForm, "intro")]
      ];
      openReceipt(makeReceipt("ceo", rows));
      var status = document.getElementById("ceoStatus");
      if (status) status.textContent = "回执已生成，请下载或发送至造物主邮箱。";
      ceoForm.reset();
    });
  }

  /* ---------- FAQ ---------- */
  UI.qsa(".faq-q").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var item = btn.closest(".faq-item");
      if (!item) return;
      var open = item.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });
})();
