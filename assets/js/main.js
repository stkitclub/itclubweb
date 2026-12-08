/* IT CLUB — sayt skriptləri */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Yan panel menyusu ---------- */
  var drawer = document.getElementById("site-drawer");
  var menuBtn = document.querySelector(".menu-btn");
  var scrim = document.querySelector(".scrim");
  var drawerNav = document.querySelector("[data-drawer-nav]");
  var siteNav = document.querySelector(".nav ul");

  /* Menyu linklərini əsas naviqasiyadan kopyala */
  if (drawerNav && siteNav) {
    Array.prototype.forEach.call(siteNav.children, function (li, i) {
      var source = li.querySelector("a");
      if (!source) return;

      var item = document.createElement("li");
      var link = document.createElement("a");
      var n = document.createElement("span");
      var label = document.createElement("span");
      var arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");

      n.className = "drawer-n";
      n.textContent = ("0" + (i + 1)).slice(-2);
      label.textContent = source.textContent;
      arrow.setAttribute("class", "drawer-arrow");
      arrow.setAttribute("viewBox", "0 0 24 24");
      arrow.setAttribute("fill", "none");
      arrow.setAttribute("stroke", "currentColor");
      arrow.setAttribute("stroke-width", "1.6");
      arrow.setAttribute("stroke-linecap", "round");
      arrow.setAttribute("stroke-linejoin", "round");
      arrow.setAttribute("aria-hidden", "true");
      arrow.innerHTML = '<path d="M5 12h14M13 6l6 6-6 6"/>';

      link.href = source.getAttribute("href");
      if (source.getAttribute("aria-current")) {
        link.setAttribute("aria-current", "page");
      }
      link.appendChild(n);
      link.appendChild(label);
      link.appendChild(arrow);
      item.appendChild(link);
      drawerNav.appendChild(item);
    });
  }

  var lastFocus = null;

  function focusables() {
    if (!drawer) return [];
    return Array.prototype.filter.call(
      drawer.querySelectorAll('a[href], button:not([disabled])'),
      function (el) { return el.offsetParent !== null; }
    );
  }

  function setMenu(open) {
    if (!drawer || !menuBtn) return;

    drawer.classList.toggle("is-open", open);
    if (scrim) scrim.classList.toggle("is-open", open);
    drawer.setAttribute("aria-hidden", open ? "false" : "true");
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuBtn.setAttribute("aria-label", open ? "Menyunu bağla" : "Menyunu aç");
    document.body.classList.toggle("is-locked", open);

    if (open) {
      lastFocus = document.activeElement;
      var closeBtn = drawer.querySelector(".drawer-close");
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    } else if (lastFocus && lastFocus.focus) {
      lastFocus.focus({ preventScroll: true });
    }
  }

  if (drawer && menuBtn) {
    menuBtn.addEventListener("click", function () {
      setMenu(!drawer.classList.contains("is-open"));
    });

    Array.prototype.forEach.call(
      document.querySelectorAll("[data-menu-close]"),
      function (el) {
        el.addEventListener("click", function () { setMenu(false); });
      }
    );

    drawer.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });

    document.addEventListener("keydown", function (e) {
      if (!drawer.classList.contains("is-open")) return;

      if (e.key === "Escape") {
        setMenu(false);
        return;
      }

      if (e.key === "Tab") {
        var items = focusables();
        if (!items.length) return;
        var first = items[0];
        var last = items[items.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* ---------- Footer ili ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Əlaqə məlumatı (konfiqurasiyadan) ---------- */
  var contactConfig = window.ITCLUB_CONFIG || {};
  var infoList = document.querySelector(".info-list");

  function addInfoItem(label, text, href, external) {
    if (!infoList) return;
    var item = document.createElement("div");
    item.className = "info-item";

    var dt = document.createElement("dt");
    dt.textContent = label;

    var dd = document.createElement("dd");
    if (href) {
      var link = document.createElement("a");
      link.href = href;
      link.textContent = text;
      if (external) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
      dd.appendChild(link);
    } else {
      dd.textContent = text;
    }

    item.appendChild(dt);
    item.appendChild(dd);
    infoList.appendChild(item);
  }

  if (contactConfig.email) {
    addInfoItem("E-poçt", contactConfig.email, "mailto:" + contactConfig.email, false);
  }
  if (contactConfig.phone) {
    addInfoItem("Telefon", contactConfig.phone, "tel:" + String(contactConfig.phone).replace(/[^\d+]/g, ""), false);
  }
  if (contactConfig.instagram) {
    addInfoItem("Instagram", "@" + String(contactConfig.instagram).replace(/\/+$/, "").split("/").pop(), contactConfig.instagram, true);
  }
  if (contactConfig.linkedin) {
    addInfoItem("LinkedIn", "Klubun səhifəsi", contactConfig.linkedin, true);
  }
  if (contactConfig.github) {
    addInfoItem("GitHub", "@" + String(contactConfig.github).replace(/\/+$/, "").split("/").pop(), contactConfig.github, true);
  }

  /* ---------- Scroll-reveal ---------- */
  if (!reduceMotion && "IntersectionObserver" in window) {
    var revealTargets = document.querySelectorAll(
      ".page-head h1, .page-head p, .section-head, .act, .fmt, .person, .step, " +
      ".principle, .statement-text, .statement-meta, .note, .prose, .facts, " +
      ".cta h2, .cta p, .cta .hero-actions, .form, .info-list"
    );

    if (revealTargets.length) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.04 });

      Array.prototype.forEach.call(revealTargets, function (el, i) {
        el.classList.add("reveal");
        el.setAttribute("data-delay", String(i % 3));
        observer.observe(el);
      });

      /* Təhlükəsizlik: observer işləməsə, hər şey görünsün */
      window.setTimeout(function () {
        Array.prototype.forEach.call(revealTargets, function (el) {
          el.classList.add("is-in");
        });
      }, 2500);
    }
  }

  /* ---------- Scroll progress bar ---------- */
  var progressBar = document.createElement("div");
  progressBar.className = "scroll-progress";
  progressBar.setAttribute("aria-hidden", "true");
  document.body.appendChild(progressBar);

  var scrollRaf = 0;
  function updateProgress() {
    scrollRaf = 0;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
    progressBar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
  }
  window.addEventListener("scroll", function () {
    if (!scrollRaf) scrollRaf = window.requestAnimationFrame(updateProgress);
  }, { passive: true });
  updateProgress();

  /* ---------- 3D Tilt, Hero Parallax & Specular Sheen ---------- */
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!reduceMotion && finePointer) {
    var heroEl = document.querySelector(".hero");
    var heroWorksheet = document.querySelector(".hero .worksheet");
    var worksheetHovered = false;

    if (heroEl) {
      var heroRaf = 0;
      var hx = 0;
      var hy = 0;

      function applyHeroParallax() {
        heroRaf = 0;
        heroEl.style.setProperty("--hx", hx.toFixed(3));
        heroEl.style.setProperty("--hy", hy.toFixed(3));
        if (heroWorksheet && !worksheetHovered) {
          heroWorksheet.style.setProperty("--rx", (-hy * 4.5).toFixed(2) + "deg");
          heroWorksheet.style.setProperty("--ry", (hx * 5.5).toFixed(2) + "deg");
          heroWorksheet.style.setProperty("--mx", ((hx + 1) * 50).toFixed(1) + "%");
          heroWorksheet.style.setProperty("--my", ((hy + 1) * 50).toFixed(1) + "%");
        }
      }

      heroEl.addEventListener("pointermove", function (e) {
        var rect = heroEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        hx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        hy = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        if (!heroRaf) heroRaf = window.requestAnimationFrame(applyHeroParallax);
      });

      heroEl.addEventListener("pointerleave", function () {
        hx = 0;
        hy = 0;
        if (!heroRaf) heroRaf = window.requestAnimationFrame(applyHeroParallax);
      });
    }

    var tiltTargets = document.querySelectorAll(".facts, .step, .form, .principle, .person, .act, .fmt");

    /* .worksheet-float (static X/Y wrapper) tracks pointer so 3D rotation never causes edge pointerleave flicker */
    var worksheetFloat = document.querySelector(".hero .worksheet-float");
    if (worksheetFloat && heroWorksheet) {
      var wsRaf = 0;
      var wsRx = 0;
      var wsRy = 0;
      var wsMx = 50;
      var wsMy = 25;

      function applyWs() {
        wsRaf = 0;
        heroWorksheet.style.setProperty("--rx", wsRx.toFixed(2) + "deg");
        heroWorksheet.style.setProperty("--ry", wsRy.toFixed(2) + "deg");
        heroWorksheet.style.setProperty("--mx", wsMx.toFixed(1) + "%");
        heroWorksheet.style.setProperty("--my", wsMy.toFixed(1) + "%");
      }

      worksheetFloat.addEventListener("pointerenter", function () {
        worksheetHovered = true;
      });

      worksheetFloat.addEventListener("pointermove", function (e) {
        var rect = worksheetFloat.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        var ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
        wsMx = nx * 100;
        wsMy = ny * 100;
        wsRy = (nx - 0.5) * 2 * 8.5;
        wsRx = (0.5 - ny) * 2 * 8.5;
        if (!wsRaf) wsRaf = window.requestAnimationFrame(applyWs);
      });

      worksheetFloat.addEventListener("pointerleave", function () {
        worksheetHovered = false;
        if (!heroRaf) heroRaf = window.requestAnimationFrame(applyHeroParallax);
      });
    }

    Array.prototype.forEach.call(tiltTargets, function (el) {
      var maxTilt = el.classList.contains("step") ? 5 : 2.8;
      var raf = 0;
      var targetRx = 0;
      var targetRy = 0;
      var mx = 50;
      var my = 25;

      function apply() {
        raf = 0;
        el.style.setProperty("--rx", targetRx.toFixed(2) + "deg");
        el.style.setProperty("--ry", targetRy.toFixed(2) + "deg");
        el.style.setProperty("--mx", mx.toFixed(1) + "%");
        el.style.setProperty("--my", my.toFixed(1) + "%");
      }

      el.addEventListener("pointermove", function (e) {
        var rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        var ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
        mx = nx * 100;
        my = ny * 100;
        targetRy = (nx - 0.5) * 2 * maxTilt;
        targetRx = (0.5 - ny) * 2 * maxTilt;
        if (!raf) raf = window.requestAnimationFrame(apply);
      });

      el.addEventListener("pointerleave", function () {
        targetRx = 0;
        targetRy = 0;
        mx = 50;
        my = 25;
        if (!raf) raf = window.requestAnimationFrame(apply);
      });
    });
  }

  /* ---------- Əlaqə formu → panel inbox ---------- */
  var form = document.getElementById("contact-form");
  if (form) {
    var status = document.getElementById("form-status");

    var CATEGORY_MAP = {
      "Kluba qoşulma": "qeydiyyat",
      "Tədbir təklifi": "tedbir",
      "Layihə ideyası": "layihe",
      "Əməkdaşlıq": "emekdasliq",
      "Digər": "diger"
    };

    /* Public saytın Supabase konfiqurasiyası (assets/js/config.js → supabase).
       Müraciət birbaşa Supabase `applications` cədvəlinə yazılır;
       localStorage istifadə olunmur. */
    var supabaseConfig = null;
    var sb = contactConfig.supabase;
    if (sb && sb.url && sb.anonKey) supabaseConfig = sb;

    function sendRemote(record) {
      if (!supabaseConfig) return Promise.resolve({ ok: false, reason: "not-configured" });

      var endpoint = String(supabaseConfig.url).replace(/\/+$/, "") + "/rest/v1/applications";

      var attempt = fetch(endpoint, {
        method: "POST",
        headers: {
          "apikey": supabaseConfig.anonKey,
          "Authorization": "Bearer " + supabaseConfig.anonKey,
          "Content-Type": "application/json",
          "Prefer": "return=minimal"
        },
        body: JSON.stringify({ id: record.id, data: record })
      }).then(function (response) {
        if (response.ok) return { ok: true };
        return response.text().then(function (text) {
          return { ok: false, reason: text || ("HTTP " + response.status) };
        });
      }).catch(function (err) {
        return { ok: false, reason: (err && err.message) || "onlayn çatdırılma alınmadı" };
      });

      /* Şəbəkə cavab verməzsə, formanı əbəs yerə gözlətmə. */
      var timeout = new Promise(function (resolve) {
        window.setTimeout(function () {
          resolve({ ok: false, reason: "timeout" });
        }, 12000);
      });

      return Promise.race([attempt, timeout]);
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!status) return;

      var data = new FormData(form);
      var name = String(data.get("name") || "").trim();
      var email = String(data.get("email") || "").trim();
      var topic = String(data.get("topic") || "Digər");
      var message = String(data.get("message") || "").trim();

      if (name.length < 2 || email.indexOf("@") < 1 || message.length < 4) {
        status.className = "form-status is-visible";
        status.textContent = "Ad, düzgün e-poçt ünvanı və mesaj yazın.";
        return;
      }

      var record = {
        id: "site-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        category: CATEGORY_MAP[topic] || "diger",
        name: name,
        email: email,
        subject: topic,
        message: message,
        status: "yeni",
        priority: "normal",
        source: "sayt",
        createdAt: new Date().toISOString(),
        assignee: null,
        notes: []
      };

      var mail = contactConfig.email ? String(contactConfig.email) : "";

      if (!supabaseConfig) {
        status.className = "form-status is-visible";
        status.textContent = "Onlayn göndərmə konfiqurasiya olunmayıb. Müraciəti klub rəhbərliyinə birbaşa çatdırın" +
          (mail ? ": " + mail : ".");
        return;
      }

      form.reset();
      status.className = "form-status is-visible";
      status.textContent = "Müraciətiniz göndərilir...";

      var submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      sendRemote(record).then(function (result) {
        if (submitBtn) submitBtn.disabled = false;

        if (result.ok) {
          status.textContent =
            "Müraciətiniz klub panelinə göndərildi. Rəhbərlik onu «Müraciətlər» bölməsində görəcək.";
          return;
        }

        status.textContent = "Müraciət göndərilə bilmədi. " +
          (mail ? "Zəhmət olmasa " + mail + " ünvanına da yazın." :
            "Klub rəhbərliyi ilə birbaşa əlaqə saxlayın.");
      });
    });
  }
})();
