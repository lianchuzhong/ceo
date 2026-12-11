/* 保障机制：国家利益影响评估模拟器 */
(function () {
  "use strict";
  var UI = window.CEOA_UI;
  if (!UI) return;

  var root = document.getElementById("assessor");
  if (!root) return;

  var sliders = UI.qsa('input[type="range"]', root);
  var scoreEl = document.getElementById("simScore");
  var verdictEl = document.getElementById("simVerdict");
  var noteEl = document.getElementById("simNote");
  var barEl = document.getElementById("simBar");
  var presetBtns = UI.qsa(".sim-preset", root);

  var PRESETS = {
    energy: [84, 78, 82, 76, 80, 86],
    agri: [64, 58, 70, 66, 60, 86],
    minerals: [72, 78, 80, 48, 82, 56],
    risk: [34, 52, 60, 38, 44, 62]
  };
  var DEFAULTS = PRESETS.energy;

  var NAMES = {
    industry: "产业安全",
    jobs: "就业影响",
    fiscal: "财政税收",
    climate: "环境气候",
    tech: "技术数据",
    livelihood: "民生供应"
  };

  function update(presetKey) {
    var sum = 0, weight = 0, min = 101, minKey = "";
    sliders.forEach(function (input) {
      var v = parseInt(input.value, 10);
      var w = parseInt(input.getAttribute("data-w"), 10);
      var out = input.parentElement.querySelector("output");
      if (out) out.textContent = v;
      input.style.setProperty("--val", v + "%");
      sum += v * w;
      weight += w;
      if (v < min) { min = v; minKey = input.getAttribute("data-k"); }
    });
    var score = Math.round(sum / weight);
    if (scoreEl) scoreEl.innerHTML = score + "<small>/100</small>";
    if (barEl) barEl.style.width = score + "%";

    var label, cls, note;
    if (min < 40) {
      label = "否决 · 触发一票否决";
      cls = "danger";
      note = NAMES[minKey] + "维度得分 " + min + " 分，低于 40 分红线。依据联盟章程第八条，任一成员国可就本次贸易计划行使一票否决，联盟须在 15 个工作日内启动利益补偿评估。";
    } else if (score >= 80) {
      label = "通过 · 签发贸易通行凭证";
      cls = "ok";
      note = "六维评估均高于红线，加权得分 " + score + "。联盟将签发 90 天有效期的多边贸易通行凭证，并纳入实时利益监测。";
    } else if (score >= 62) {
      label = "条件通过 · 需补偿或整改";
      cls = "";
      note = "加权得分 " + score + "，未达到直接放行标准。申报方须就低分维度提交补偿或整改方案，经六洲理事会复核后放行。";
    } else {
      label = "暂不通过 · 建议调整结构";
      cls = "danger";
      note = "加权得分 " + score + "，整体利益平衡不足。联盟建议调整交易结构、增加本地化承诺后重新申报。";
    }
    if (verdictEl) {
      verdictEl.className = "sim-verdict " + cls;
      verdictEl.textContent = label;
    }
    if (noteEl) noteEl.textContent = note;

    presetBtns.forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-preset") === presetKey);
    });
  }

  sliders.forEach(function (input) {
    input.addEventListener("input", function () { update(""); });
  });

  presetBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-preset");
      var vals = PRESETS[key] || DEFAULTS;
      sliders.forEach(function (input, i) { input.value = vals[i]; });
      update(key);
    });
  });

  var reset = document.getElementById("simReset");
  if (reset) {
    reset.addEventListener("click", function () {
      sliders.forEach(function (input, i) { input.value = DEFAULTS[i]; });
      update("energy");
      UI.toast("已恢复基准情景");
    });
  }

  sliders.forEach(function (input, i) { input.value = DEFAULTS[i]; });
  update("energy");
})();
