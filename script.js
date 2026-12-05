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

  // ---------- Aloqa: telefon raqamini nusxalash ----------
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    // Eski brauzerlar uchun zaxira usul
    return new Promise(function (resolve, reject) {
      var t = document.createElement("textarea");
      t.value = text;
      t.setAttribute("readonly", "");
      t.style.position = "fixed";
      t.style.opacity = "0";
      document.body.appendChild(t);
      t.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(t);
      ok ? resolve() : reject();
    });
  }

  document.querySelectorAll(".copy-btn").forEach(function (btn) {
    var label = btn.querySelector(".copy-label");
    var timer;
    btn.addEventListener("click", function () {
      copyText(btn.getAttribute("data-copy")).then(function () {
        label.textContent = "Nusxalandi ✓";
        btn.classList.add("is-done");
      }, function () {
        label.textContent = "Nusxalab bo'lmadi";
      });
      clearTimeout(timer);
      timer = setTimeout(function () {
        label.textContent = "Nusxalash";
        btn.classList.remove("is-done");
      }, 2000);
    });
  });

  // ---------- Menyu: aylantirilganda ixchamlashadi va hozirgi bo'lim belgilanadi ----------
  var topbar = document.querySelector(".topbar");
  var nav = document.querySelector(".nav");
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
  var lastId = links.length ? links[links.length - 1].getAttribute("href").slice(1) : "";

  function setActive(id) {
    links.forEach(function (a) {
      var on = a.getAttribute("href") === "#" + id;
      a.classList.toggle("is-active", on);
      if (on) {
        a.setAttribute("aria-current", "true");
        // Telefonda menyu yonga suriladi — belgilangan havola ko'rinib tursin
        if (nav.scrollWidth > nav.clientWidth) {
          nav.scrollTo({ left: a.offsetLeft - 16 });
        }
      } else {
        a.removeAttribute("aria-current");
      }
    });
  }

  // Menyudagi havolalarga mos bo'limlar
  var sections = links.map(function (a) {
    return document.getElementById(a.getAttribute("href").slice(1));
  }).filter(Boolean);
  var currentId = null;

  // Ekranning yuqoridan ~45% qismidan o'tgan oxirgi bo'lim "hozirgi" hisoblanadi.
  // Bosh qismda (hero) hech bir havola belgilanmaydi.
  function findCurrent() {
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      return lastId; // sahifa oxiri — oxirgi bo'lim (Aloqa)
    }
    var line = window.innerHeight * 0.45;
    var id = "";
    sections.forEach(function (s) {
      if (s.getBoundingClientRect().top <= line) id = s.id;
    });
    return id;
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      topbar.classList.toggle("is-scrolled", window.scrollY > 8);
      var id = findCurrent();
      if (id !== currentId) {
        currentId = id;
        setActive(id);
      }
    });
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
});
