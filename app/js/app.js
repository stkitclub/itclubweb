/* IT CLUB paneli — tətbiq qabığı, giriş və marşrutlama */
window.ITC = window.ITC || {};

ITC.app = (function () {
  "use strict";

  var store = ITC.store;
  var auth = ITC.auth;
  var ui = ITC.ui;

  var ROUTES = {
    dashboard: ITC.views.dashboard,
    members: ITC.views.members,
    inbox: ITC.views.inbox,
    events: ITC.views.events,
    announcements: ITC.views.announcements,
    messages: ITC.views.messages,
    settings: ITC.views.settings
  };

  var NAV = [
    {
      label: "İdarəetmə",
      items: [
        { id: "dashboard", name: "İcmal", icon: "grid" },
        { id: "inbox", name: "Müraciətlər", icon: "inbox", badge: "inbox", perm: "inbox.view" },
        { id: "members", name: "Üzvlər", icon: "users" }
      ]
    },
    {
      label: "Klub",
      items: [
        { id: "events", name: "Tədbirlər", icon: "calendar" },
        { id: "announcements", name: "Elanlar", icon: "megaphone" }
      ]
    },
    {
      label: "Əlaqə",
      items: [
        { id: "messages", name: "Mesajlar", icon: "message", badge: "messages" }
      ]
    }
  ];

  var root = null;
  var viewEl = null;
  var current = "dashboard";
  var sidebarOpen = false;
  var shellKeysBound = false;

  function brandMark() {
    return '<span class="brand-mark">' +
      '<svg viewBox="0 0 32 32" fill="none" aria-hidden="true">' +
      '<path d="M12.2 10.4 7.6 16l4.6 5.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M19.8 10.4 24.4 16l-4.6 5.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="16" cy="16" r="1.7" fill="currentColor"/></svg></span>' +
      '<span class="brand-name">IT CLUB</span>';
  }

  function parseRoute() {
    var hash = window.location.hash.replace(/^#\/?/, "").split("?")[0];
    return ROUTES[hash] ? hash : "dashboard";
  }

  /* ---------- Giriş ekranı ---------- */
  function renderLogin() {
    var hasConfig = ITC.config && ITC.config.isConfigured();
    var remote = ITC.config && ITC.config.useFirebase();
    var demo = [
      { email: "sedr@itclub.demo", name: "Aysel Quliyeva", role: "Klubun sədri", tier: 1 },
      { email: "muavin@itclub.demo", name: "Nərmin Hüseynova", role: "Sədr müavini", tier: 2 },
      { email: "koordinator@itclub.demo", name: "Elvin Cəfərov", role: "Departament koordinatoru", tier: 3 },
      { email: "leyla@itclub.demo", name: "Leyla Səfərova", role: "Üzv", tier: 4 }
    ];

    var demoBlock = remote ? "" : '<div class="demo-block">' +
      '<div class="demo-head"><span>Demo hesablar</span><span class="demo-tag">Demo rejimi</span></div>' +
      '<p class="demo-note">Şifrə hamısı üçün: <code>demo1234</code></p>' +
      '<div class="demo-list">' + demo.map(function (d) {
        return '<button class="demo-row" type="button" data-demo="' + d.email + '">' +
          '<span class="demo-tier">T' + d.tier + "</span>" +
          '<span class="demo-main"><b>' + ui.esc(d.name) + "</b><span>" + ui.esc(d.role) + "</span></span>" +
          '<span class="demo-mail">' + ui.esc(d.email) + "</span>" +
          ui.icon("arrowRight") + "</button>";
      }).join("") + "</div>" +
      "</div>";

    var ladder = ITC.ref.tiers.map(function (t) {
      return '<div class="ladder-item"><span class="ladder-n">T' + t.id + "</span>" +
        '<div><b>' + ui.esc(t.name) + "</b><span>" + ui.esc(t.roles.join(" · ")) + "</span></div></div>";
    }).join("");

    root.innerHTML =
      '<div class="login">' +
        '<section class="login-brand">' +
          '<div class="login-brand-top"><a class="brand" href="../index.html" aria-label="IT CLUB — sayt">' + brandMark() + "</a>" +
          '<span class="login-chip">Klub paneli</span></div>' +
          '<div class="login-copy">' +
            '<span class="eyebrow"><i></i>Daxili idarəetmə</span>' +
            "<h1>Klubun işi —<br><em>bir paneldə.</em></h1>" +
            "<p>Üzvlər, müraciətlər, tədbirlər və elanlar. Klubun bütün gündəliyi vahid yerdə.</p>" +
          "</div>" +
          '<div class="login-ladder">' + ladder + "</div>" +
          '<div class="login-brand-foot">' +
            "<span>IT CLUB · Sənaye və Texnologiya Kolleci</span>" +
            "<span>AZEDEV dəstəyi ilə</span>" +
          "</div>" +
        "</section>" +

        '<section class="login-panel">' +
          '<div class="login-form-wrap">' +
            '<div class="login-form-head">' +
              '<span class="eyebrow"><i></i>Giriş</span>' +
              "<h2>Hesaba daxil ol</h2>" +
              "<p>Klub üzvü e-poçtu və şifrəsi ilə daxil olun.</p>" +
            "</div>" +
            '<form id="login-form" class="stack" novalidate>' +
              '<label class="field"><span>E-poçt</span><input name="email" type="email" autocomplete="username" placeholder="ad@itclub.demo" required></label>' +
              '<label class="field"><span>Şifrə</span><input name="password" type="password" autocomplete="current-password" placeholder="••••••••" required></label>' +
              '<p class="login-error" id="login-error" role="alert" hidden></p>' +
              '<p class="login-hint" id="login-hint" role="status" hidden></p>' +
              '<button class="btn btn--primary btn--block" type="submit">Daxil ol' + ui.icon("arrowRight") + "</button>" +
            "</form>" +

            '<div class="login-mode">' +
              (remote ? '<button class="text-link" type="button" data-password-reset>Şifrəmi unutdum</button>' : "") +
              (hasConfig && remote ? '<button class="btn btn--ghost btn--sm" type="button" data-local-mode>Demo rejimində aç</button>' : "") +
              (hasConfig && !remote ? '<button class="btn btn--ghost btn--sm" type="button" data-firebase-mode>Firebase rejiminə qayıt</button>' : "") +
            "</div>" +

            demoBlock +

            '<p class="login-note">' + ui.icon("lock") +
              (remote
                ? " Firebase rejimi aktivdir: məlumat Firestore-da saxlanılır, giriş Firebase Authentication ilə aparılır."
                : (hasConfig
                  ? " Firebase konfiqurasiyası doldurulub, lakin panel Demo (lokal) rejimində işləyir. Real məlumat üçün yuxarıdakı \"Firebase rejiminə qayıt\" düyməsini basın."
                  : " Demo rejimində məlumat yalnız bu brauzerdə saxlanılır. Firebase qoşulduqda məlumat bazada saxlanılacaq.")) +
              "</p>" +
            '<a class="back-link" href="../index.html">' + ui.icon("arrowRight") + " Sayta qayıt</a>" +
          "</div>" +
        "</section>" +
      "</div>";

    var form = document.getElementById("login-form");
    var error = document.getElementById("login-error");
    var hint = document.getElementById("login-hint");
    var submit = form.querySelector('button[type="submit"]');
    var submitHtml = submit.innerHTML;

    function showError(message) {
      if (hint) hint.hidden = true;
      error.hidden = false;
      error.textContent = message;
    }

    function showHint(message) {
      error.hidden = true;
      if (!hint) return;
      hint.hidden = false;
      hint.textContent = message;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      error.hidden = true;
      if (hint) hint.hidden = true;
      submit.disabled = true;
      submit.textContent = "Yoxlanılır...";

      Promise.resolve(auth.login(form.elements.email.value, form.elements.password.value))
        .then(function (result) {
          submit.disabled = false;
          submit.innerHTML = submitHtml;

          if (!result || !result.ok) {
            showError((result && result.error) || "Giriş alınmadı.");
            form.elements.password.focus();
            return;
          }

          error.hidden = true;
          renderShell();
        })
        .catch(function (err) {
          submit.disabled = false;
          submit.innerHTML = submitHtml;
          showError((err && err.message) || "Giriş zamanı xəta baş verdi.");
        });
    });

    /* Şifrə sıfırlama — yalnız Firebase rejimində. */
    var resetBtn = root.querySelector("[data-password-reset]");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        var email = form.elements.email.value.trim();
        if (!email) {
          showError("Əvvəlcə e-poçt ünvanınızı yazın.");
          form.elements.email.focus();
          return;
        }
        resetBtn.disabled = true;
        auth.resetPassword(email).then(function (result) {
          resetBtn.disabled = false;
          if (!result.ok) { showError(result.error); return; }
          showHint(result.message);
        });
      });
    }

    /* Rejim keçidləri — səhifə yenidən yüklənir ki, məlumat qatı sıfırdan qurulsun. */
    var demoModeBtn = root.querySelector("[data-local-mode]");
    if (demoModeBtn) {
      demoModeBtn.addEventListener("click", function () {
        ITC.config.setLocalMode(true);
        window.location.reload();
      });
    }

    var fbModeBtn = root.querySelector("[data-firebase-mode]");
    if (fbModeBtn) {
      fbModeBtn.addEventListener("click", function () {
        ITC.config.setLocalMode(false);
        window.location.reload();
      });
    }

    root.querySelectorAll("[data-demo]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        form.elements.email.value = btn.getAttribute("data-demo");
        form.elements.password.value = "demo1234";
        form.requestSubmit();
      });
    });

    var first = root.querySelector('input[name="email"]');
    if (first) first.focus({ preventScroll: true });
  }

  /* ---------- Panel qabığı ---------- */
  function renderShell() {
    var user = auth.current();
    if (!user) { renderLogin(); return; }

    var nav = NAV.map(function (group) {
      return '<div class="side-group"><span class="side-label">' + ui.esc(group.label) + "</span>" +
        group.items.filter(function (item) {
          return !item.perm || auth.can(item.perm, user);
        }).map(function (item) {
          return '<button class="side-item" data-nav="' + item.id + '" data-side="' + item.id + '">' +
            ui.icon(item.icon) + "<span>" + ui.esc(item.name) + "</span>" +
            (item.badge ? '<span class="side-badge" data-badge="' + item.badge + '" hidden>0</span>' : "") +
            "</button>";
        }).join("") + "</div>";
    }).join("");

    root.innerHTML =
      '<div class="app' + (sidebarOpen ? " sidebar-open" : "") + '">' +
        '<aside class="sidebar" id="sidebar" aria-label="Panel menyusu">' +
          '<div class="side-head"><a class="brand" href="../index.html">' + brandMark() + "</a>" +
          '<div class="side-head-right"><span class="side-mode" data-mode>' + (ITC.config && ITC.config.useFirebase() ? "Firebase" : "Demo") + "</span>" +
          '<button class="icon-btn side-close" data-sidebar-close aria-label="Menyunu bağla">' + ui.icon("close") + "</button></div></div>" +

          '<nav class="side-nav">' + nav + "</nav>" +

          '<div class="side-user">' +
            '<button class="side-user-main" data-nav="settings">' + ui.avatar(user) +
              '<span><b data-me-name>' + ui.esc(user.name) + "</b><small>" + ui.esc(user.role) + "</small></span>" +
            "</button>" +
            '<button class="icon-btn" data-action="logout" aria-label="Hesabdan çıx">' + ui.icon("logout") + "</button>" +
          "</div>" +
        "</aside>" +

        '<div class="sidebar-scrim" data-sidebar-close></div>' +

        '<div class="app-main">' +
          '<header class="topbar">' +
            '<button class="icon-btn topbar-menu" data-sidebar-toggle aria-label="Menyunu aç" aria-expanded="false">' + ui.icon("menu") + "</button>" +
            '<div class="crumbs"><span>Panel</span><i>/</i><b id="crumb">İcmal</b></div>' +
            '<div class="topbar-right">' +
              '<span class="topbar-date">' + ui.dateLong(new Date()) + "</span>" +
              '<span class="topbar-user">' + ui.avatar(user, "sm") + "<span>" + ui.esc(user.name.split(" ")[0]) + "</span></span>" +
            "</div>" +
          "</header>" +
          '<main class="content" id="view" tabindex="-1"></main>' +
        "</div>" +
      "</div>";

    viewEl = document.getElementById("view");
    bindShell(user);
    renderView();
  }

  function bindShell(user) {
    document.querySelectorAll("[data-sidebar-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () { toggleSidebar(); });
    });
    document.querySelectorAll("[data-sidebar-close]").forEach(function (el) {
      el.addEventListener("click", function () { toggleSidebar(false); });
    });
    document.querySelectorAll('[data-action="logout"]').forEach(function (btn) {
      btn.addEventListener("click", function () {
        Promise.resolve(auth.logout()).then(function () {
          sidebarOpen = false;
          window.location.hash = "";
          renderLogin();
        });
      });
    });

    if (!shellKeysBound) {
      document.addEventListener("keydown", onShellKey);
      shellKeysBound = true;
    }
    updateBadges();
  }

  function onShellKey(e) {
    if (e.key === "Escape" && sidebarOpen) toggleSidebar(false);
  }

  function toggleSidebar(force) {
    var app = document.querySelector(".app");
    if (!app) return;
    sidebarOpen = force === undefined ? !sidebarOpen : force;
    app.classList.toggle("sidebar-open", sidebarOpen);
    var btn = document.querySelector("[data-sidebar-toggle]");
    if (btn) btn.setAttribute("aria-expanded", sidebarOpen ? "true" : "false");
  }

  function renderView() {
    var user = auth.current();
    if (!user) { renderLogin(); return; }
    if (!viewEl) { renderShell(); return; }

    var route = parseRoute();
    if (route === "inbox" && !auth.can("inbox.view", user)) {
      window.location.hash = "#/dashboard";
      return;
    }
    var view = ROUTES[route];
    var routeChanged = route !== current;
    current = route;

    document.querySelectorAll("[data-side]").forEach(function (btn) {
      var active = btn.getAttribute("data-side") === route;
      btn.classList.toggle("is-active", active);
      if (active) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });

    var crumb = document.getElementById("crumb");
    if (crumb) crumb.textContent = view.title;
    document.title = view.title + " — IT CLUB paneli";

    viewEl.innerHTML = view.render();
    viewEl.classList.remove("view-enter");
    void viewEl.offsetWidth;
    viewEl.classList.add("view-enter");
    view.mount(viewEl);
    updateBadges();

    if (routeChanged) window.scrollTo(0, 0);

    var meName = document.querySelector("[data-me-name]");
    if (meName) meName.textContent = user.name;

    if (window.innerWidth <= 900) toggleSidebar(false);
  }

  function updateBadges() {
    var user = auth.current();
    if (!user) return;
    var stats = store.stats();
    setBadge("inbox", stats.newApplications);
    setBadge("messages", store.unreadCount(user.id));
  }

  function setBadge(name, value) {
    document.querySelectorAll('[data-badge="' + name + '"]').forEach(function (el) {
      el.textContent = value;
      el.hidden = !value;
    });
  }

  function go(route) {
    if (route === "login") {
      if (window.location.hash) window.location.hash = "";
      renderLogin();
      return;
    }
    if (!ROUTES[route]) route = "dashboard";
    if (window.location.hash === "#/" + route) {
      renderView();
    } else {
      window.location.hash = "#/" + route;
    }
  }

  function onHashChange() {
    if (!auth.current()) { renderLogin(); return; }
    if (!document.getElementById("view")) { renderShell(); return; }
    renderView();
  }

  /* Qlobal naviqasiya düymələri */
  document.addEventListener("click", function (e) {
    var nav = e.target.closest("[data-nav]");
    if (!nav) return;
    e.preventDefault();
    var route = nav.getAttribute("data-nav");

    if (nav.hasAttribute("data-select-app")) {
      ITC.views.state.inbox.selected = nav.getAttribute("data-select-app");
      ITC.views.state.inbox.category = "all";
      ITC.views.state.inbox.status = "all";
      ITC.views.state.inbox.scrollDetail = true;
    }
    if (nav.hasAttribute("data-select-event")) {
      ITC.views.state.events.status = "all";
    }
    go(route);
  });

  function showLoginError(message) {
    var error = document.getElementById("login-error");
    if (!error) return;
    error.hidden = false;
    error.textContent = message;
  }

  function boot() {
    root = document.getElementById("app");
    if (!root) return;

    ITC.views.init({
      refresh: function () { renderView(); },
      badges: updateBadges,
      navigate: function (route) { go(route); }
    });

    var useFirebase = ITC.config && ITC.config.useFirebase();
    var remoteReady = useFirebase && !!(ITC.firebase && ITC.firebase.init());

    /* Firestore yazma xətalarını səssiz udmaq əvəzinə istifadəçiyə göstər. */
    if (useFirebase && ITC.firebase && ITC.firebase.onError) {
      ITC.firebase.onError(function (message) {
        ui.toast("Firestore xətası: " + message, "error");
      });
    }

    if (remoteReady) {
      auth.restore().then(function (result) {
        if (result && result.ok) {
          renderShell();
        } else {
          renderLogin();
          if (result && result.error) showLoginError(result.error);
        }
      }).catch(function (err) {
        renderLogin();
        showLoginError((err && err.message) || "Firebase məlumatı yüklənmədi.");
      });
    } else if (useFirebase) {
      renderLogin();
      showLoginError((ITC.firebase && ITC.firebase.error()) || "Firebase başladılmadı. Konfiqurasiyanı yoxlayın.");
    } else {
      /* Demo rejimi: konfiqurasiya yoxdur və ya istifadəçi əl ilə demo seçib. */
      var existing = auth.current();
      if (existing) {
        if (existing.tier <= 3) store.importSiteApplications();
        renderShell();
      } else {
        renderLogin();
      }
    }

    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("resize", function () {
      if (window.innerWidth > 900 && sidebarOpen) toggleSidebar(false);
    });
  }

  return { boot: boot, go: go, refresh: renderView, showLogin: renderLogin };
})();

document.addEventListener("DOMContentLoaded", function () {
  ITC.app.boot();
});
