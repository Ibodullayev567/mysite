// ---------- Tema (yorug' / qorong'i) ----------
// Sahifa chizilishidan oldin ishlaydi, shuning uchun tema "miltillamaydi".
var root = document.documentElement;

function getSavedTheme() {
  try { return localStorage.getItem("theme"); } catch (e) { return null; }
}
function saveTheme(theme) {
  try { localStorage.setItem("theme", theme); } catch (e) {}
}
function systemPrefersDark() {
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
}
function applyTheme(theme) {
  root.setAttribute("data-theme", theme);
  var btn = document.getElementById("theme-toggle");
  if (btn) {
    btn.setAttribute("aria-label", theme === "dark" ? "Yorug' rejimga o'tish" : "Qorong'i rejimga o'tish");
  }
}

// Avval saqlangan tanlov, bo'lmasa — kompyuter sozlamasi
applyTheme(getSavedTheme() || (systemPrefersDark() ? "dark" : "light"));

document.addEventListener("DOMContentLoaded", function () {
  var btn = document.getElementById("theme-toggle");
  applyTheme(root.getAttribute("data-theme"));
  btn.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    saveTheme(next);
  });

  // Pastki qismdagi yilni har yili avtomatik yangilaydi
  document.getElementById("year").textContent = new Date().getFullYear();
});
