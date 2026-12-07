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

  /* ---------- Əlaqə formu → panel inbox ---------- */
  var form = document.getElementById("contact-form");
  if (form) {
    var status = document.getElementById("form-status");
    var STORE_KEY = "itclub.applications.v1";

    var CATEGORY_MAP = {
      "Kluba qoşulma": "qeydiyyat",
      "Tədbir təklifi": "tedbir",
      "Layihə ideyası": "layihe",
      "Əməkdaşlıq": "emekdasliq",
      "Digər": "diger"
    };

    /* Public saytın Firebase konfiqurasiyası (assets/js/config.js → firebase).
       Boş olduqda müraciət yalnız brauzerdə saxlanılır. */
    var firebaseConfig = null;
    var fb = contactConfig.firebase;
    if (fb && fb.apiKey && fb.projectId) firebaseConfig = fb;

    function saveLocal(record) {
      try {
        var existing = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
        if (!Array.isArray(existing)) existing = [];
        existing.unshift(record);
        localStorage.setItem(STORE_KEY, JSON.stringify(existing));
        return true;
      } catch (err) {
        return false;
      }
    }

    function loadFirebaseSdk() {
      if (window.firebase && window.firebase.firestore) return Promise.resolve();
      return new Promise(function (resolve, reject) {
        var files = ["firebase-app-compat.js", "firebase-firestore-compat.js"];
        var index = 0;

        function next() {
          if (index >= files.length) { resolve(); return; }
          var script = document.createElement("script");
          script.src = "https://www.gstatic.com/firebasejs/10.14.1/" + files[index];
          index += 1;
          script.onload = next;
          script.onerror = function () { reject(new Error("Firebase SDK yüklənmədi.")); };
          document.head.appendChild(script);
        }

        next();
      });
    }

    function sendRemote(record) {
      if (!firebaseConfig) return Promise.resolve({ ok: false, reason: "not-configured" });

      var attempt = loadFirebaseSdk().then(function () {
        var app = window.firebase.apps && window.firebase.apps.length
          ? window.firebase.app()
          : window.firebase.initializeApp(firebaseConfig);
        var db = window.firebase.firestore(app);
        return db.collection("applications").doc(record.id).set(record).then(function () {
          return { ok: true };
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

      var stored = saveLocal(record);
      var mail = contactConfig.email ? String(contactConfig.email) : "";

      if (!stored && !firebaseConfig) {
        status.className = "form-status is-visible";
        status.textContent = "Brauzer yaddaşı əlçatan deyil. Müraciəti klub rəhbərliyinə birbaşa çatdırın" +
          (mail ? ": " + mail : ".");
        return;
      }

      form.reset();
      status.className = "form-status is-visible";
      status.textContent = "Müraciətiniz qeydə alındı. Göndərilir...";

      var submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      sendRemote(record).then(function (result) {
        if (submitBtn) submitBtn.disabled = false;

        if (result.ok) {
          status.textContent =
            "Müraciətiniz klub panelinə göndərildi. Rəhbərlik onu «Müraciətlər» bölməsində görəcək.";
          return;
        }

        if (result.reason === "not-configured") {
          status.textContent = "Müraciətiniz bu cihazda qeydə alındı. " +
            (mail ? "Tez cavab üçün " + mail + " ünvanına da yaza bilərsiniz." :
              "Klub rəhbərliyi ilə birbaşa əlaqə saxlayın.");
          return;
        }

        status.textContent = "Müraciətiniz bu cihazda qeydə alındı, lakin onlayn çatdırılma təsdiqlənmədi. " +
          (mail ? "Zəhmət olmasa " + mail + " ünvanına da yazın." :
            "Klub rəhbərliyi ilə birbaşa əlaqə saxlayın.");
      });
    });
  }
})();
