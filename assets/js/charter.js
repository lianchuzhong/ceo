/* 联盟章程：目录滚动高亮 + 打印 */
(function () {
  "use strict";
  var UI = window.CEOA_UI;
  if (!UI) return;

  var links = UI.qsa(".charter-toc a[href^='#']");
  var articles = links.map(function (a) {
    return document.getElementById(a.getAttribute("href").slice(1));
  }).filter(Boolean);

  function activate() {
    if (!articles.length) return;
    var mark = 150;
    var current = articles[0];
    for (var i = 0; i < articles.length; i++) {
      if (articles[i].getBoundingClientRect().top <= mark) current = articles[i];
    }
    links.forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("href") === "#" + current.id);
    });
  }

  activate();
  window.addEventListener("scroll", activate, { passive: true });
  window.addEventListener("resize", activate);

  var printBtn = document.getElementById("printCharter");
  if (printBtn) printBtn.addEventListener("click", function () { window.print(); });
})();
