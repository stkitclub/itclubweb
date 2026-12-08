/* IT CLUB paneli — UI köməkçiləri */
window.ITC = window.ITC || {};

ITC.ui = (function () {
  "use strict";

  var ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    inbox: '<path d="M4 5h16v10h-4l-2 3h-4l-2-3H4z"/><path d="M4 15v4h16v-4"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.2 2.7-5.2 6-5.2s6 2 6 5.2"/><path d="M16 5.4a3 3 0 0 1 0 5.6"/><path d="M18 15.2c2 .7 3 2.3 3 4.8"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    megaphone: '<path d="M4 10v4h3l7 4V6l-7 4H4z"/><path d="M18 9a4 4 0 0 1 0 6"/>',
    message: '<path d="M4 5h16v11H9l-5 4V5z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.5 4.5l1.7 1.7M17.8 17.8l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.5 19.5l1.7-1.7M17.8 6.2l1.7-1.7"/>',
    logout: '<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M4.5 12.5l5 5 10-11"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    edit: '<path d="M4 20h4l10-10-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/><path d="M10 11v5M14 11v5"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowUpRight: '<path d="M7 17L17 7M8 7h9v9"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
    pin: '<path d="M9 3h6l-1 6 4 3v2H6v-2l4-3-1-6z"/><path d="M12 14v7"/>',
    send: '<path d="M4 12l16-8-6 16-3-7-7-1z"/>',
    chevronDown: '<path d="M6 9l6 6 6-6"/>',
    chevronRight: '<path d="M9 6l6 6-6 6"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5L12 13l8.5-6.5"/>',
    phone: '<path d="M6 3h3l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z"/>',
    building: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 4v16M4 9h5M4 14h5"/>',
    shield: '<path d="M12 3l7 3v6c0 4.2-2.8 7.4-7 9-4.2-1.6-7-4.8-7-9V6l7-3z"/>',
    eye: '<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.6"/>',
    userPlus: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.2 2.7-5.2 6-5.2s6 2 6 5.2"/><path d="M18 8v6M15 11h6"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 6"/><path d="M20 4v7h-7"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5"/><path d="M4 20h16"/>',
    alert: '<path d="M12 3l9 17H3L12 3z"/><path d="M12 9v5M12 17h.01"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
    dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4-2v-4L3 5z"/>',
    lock: '<rect x="4.5" y="10" width="15" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/>'
  };

  function icon(name, cls) {
    return '<svg class="ico' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true">' + (ICONS[name] || "") + "</svg>";
  }

  function esc(value) {
    return String(value === undefined || value === null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function attr(value) {
    return esc(value).replace(/\n/g, " ");
  }

  var MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun",
    "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"];
  var MONTHS_SHORT = ["yan", "fev", "mar", "apr", "may", "iyun",
    "iyul", "avq", "sen", "okt", "noy", "dek"];

  function asDate(value) {
    if (!value) return null;
    var d = value instanceof Date ? value : new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }

  function date(value) {
    var d = asDate(value);
    if (!d) return "—";
    return d.getDate() + " " + MONTHS_SHORT[d.getMonth()] + " " + d.getFullYear();
  }

  function dateLong(value) {
    var d = asDate(value);
    if (!d) return "—";
    return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
  }

  function time(value) {
    var d = asDate(value);
    if (!d) return "—";
    return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
  }

  function rel(value) {
    var d = asDate(value);
    if (!d) return "—";
    var diff = Date.now() - d.getTime();
    var min = Math.floor(diff / 60000);
    if (min < 1) return "indi";
    if (min < 60) return min + " dəq əvvəl";
    var hours = Math.floor(min / 60);
    if (hours < 24) return hours + " saat əvvəl";
    var days = Math.floor(hours / 24);
    if (days === 1) return "dünən";
    if (days < 7) return days + " gün əvvəl";
    return date(value);
  }

  function num(value) {
    return String(value).padStart(2, "0");
  }

  function initials(name) {
    var parts = String(name || "?").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    var first = (parts[0] || "?")[0] || "?";
    var second = parts.length > 1 ? (parts[1][0] || "") : "";
    return (first + second).toUpperCase();
  }

  var AVATAR_COLORS = ["#0071fe", "#2f9bd6", "#4bc8fe", "#6c8ef5", "#5bc48d", "#f2b25c"];

  function colorFor(value) {
    var sum = 0;
    var text = String(value || "");
    for (var i = 0; i < text.length; i += 1) sum += text.charCodeAt(i);
    return AVATAR_COLORS[sum % AVATAR_COLORS.length];
  }

  function avatar(member, size) {
    var name = member && member.name ? member.name : "?";
    return '<span class="avatar' + (size ? " avatar--" + size : "") + '" style="--a:' +
      colorFor(name) + '" aria-hidden="true">' + esc(initials(name)) + "</span>";
  }

  function tierBadge(tierId) {
    var tier = ITC.ref.tier(tierId);
    return '<span class="tier tier--' + tier.id + '"><b>T' + tier.id + "</b>" + esc(tier.name) + "</span>";
  }

  function pill(list, id) {
    var item = ITC.ref.status(list, id);
    return '<span class="pill pill--' + item.tone + '"><i></i>' + esc(item.name) + "</span>";
  }

  function departments(ids, fallback) {
    if (!ids || !ids.length) return '<span class="muted">' + esc(fallback || "Ümumi") + "</span>";
    return ids.map(function (id) {
      return '<span class="tag">' + esc(ITC.ref.departmentName(id)) + "</span>";
    }).join("");
  }

  function audience(item) {
    var parts = [];
    var tiers = item.tiers || [];
    var depts = item.departments || [];
    if (!tiers.length) parts.push("Bütün tierlər");
    else parts.push(tiers.map(function (t) { return "T" + t; }).join(", "));
    if (depts.length) parts.push(depts.map(function (d) { return ITC.ref.departmentName(d); }).join(", "));
    else parts.push("bütün departamentlər");
    return parts.join(" · ");
  }

  function options(list, selected, valueKey, labelKey) {
    return list.map(function (item) {
      var value = item[valueKey || "id"];
      var label = item[labelKey || "name"];
      return '<option value="' + attr(value) + '"' +
        (String(value) === String(selected) ? " selected" : "") + ">" + esc(label) + "</option>";
    }).join("");
  }

  function empty(title, text) {
    return '<div class="empty"><div class="empty-mark">' + icon("inbox") + "</div>" +
      "<h3>" + esc(title) + "</h3><p>" + esc(text) + "</p></div>";
  }

  function toast(message, tone) {
    var wrap = document.getElementById("toasts");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "toasts";
      wrap.className = "toasts";
      document.body.appendChild(wrap);
    }
    var el = document.createElement("div");
    el.className = "toast" + (tone ? " toast--" + tone : "");
    el.innerHTML = '<span class="toast-dot"></span><span>' + esc(message) + "</span>";
    wrap.appendChild(el);
    window.setTimeout(function () { el.classList.add("is-out"); }, 3200);
    window.setTimeout(function () { el.remove(); }, 3600);
  }

  var activeModal = null;

  function closeModal() {
    if (!activeModal) return;
    activeModal.remove();
    activeModal = null;
    document.body.classList.remove("is-locked");
    document.removeEventListener("keydown", onModalKey);
  }

  function onModalKey(e) {
    if (!activeModal) return;
    if (e.key === "Escape") closeModal();
    if (e.key === "Tab") {
      var items = Array.prototype.filter.call(
        activeModal.querySelectorAll("a[href], button:not([disabled]), input, select, textarea"),
        function (el) { return el.offsetParent !== null; }
      );
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  function modal(opts) {
    closeModal();

    var wrap = document.createElement("div");
    wrap.className = "modal-layer";
    wrap.innerHTML =
      '<div class="modal-scrim" data-close></div>' +
      '<div class="modal' + (opts.size ? " modal--" + opts.size : "") + '" role="dialog" aria-modal="true" aria-label="' + attr(opts.title) + '">' +
        '<div class="modal-head">' +
          "<div>" +
            "<h2>" + esc(opts.title) + "</h2>" +
            (opts.subtitle ? "<p>" + esc(opts.subtitle) + "</p>" : "") +
          "</div>" +
          '<button class="icon-btn" type="button" data-close aria-label="Bağla">' + icon("close") + "</button>" +
        "</div>" +
        '<form class="modal-body" novalidate>' + (opts.body || "") + "</form>" +
        '<div class="modal-foot">' +
          '<button class="btn btn--quiet" type="button" data-close>' + esc(opts.cancelLabel || "Ləğv et") + "</button>" +
          '<button class="btn ' + (opts.tone === "danger" ? "btn--danger" : "btn--primary") + '" type="submit" form="modal-form">' +
            esc(opts.submitLabel || "Yadda saxla") +
          "</button>" +
        "</div>" +
      "</div>";

    var form = wrap.querySelector("form");
    form.id = "modal-form";

    wrap.querySelectorAll("[data-close]").forEach(function (el) {
      el.addEventListener("click", closeModal);
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!opts.onSubmit) { closeModal(); return; }

      var submitBtn = wrap.querySelector('button[type="submit"]');
      var submitHtml = submitBtn ? submitBtn.innerHTML : "";
      var result;

      try {
        result = opts.onSubmit(form);
      } catch (err) {
        toast((err && err.message) || "Əməliyyat alınmadı.", "error");
        return;
      }

      if (result && typeof result.then === "function") {
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Gözləyin..."; }
        result.then(function (ok) {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = submitHtml; }
          if (ok !== false) closeModal();
        }).catch(function (err) {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = submitHtml; }
          toast((err && err.message) || "Əməliyyat alınmadı.", "error");
        });
        return;
      }

      if (result !== false) closeModal();
    });

    document.body.appendChild(wrap);
    document.body.classList.add("is-locked");
    activeModal = wrap;
    document.addEventListener("keydown", onModalKey);

    var firstField = wrap.querySelector("input:not([type=hidden]), select, textarea, button");
    if (firstField) firstField.focus({ preventScroll: true });

    return { close: closeModal, el: wrap, form: form };
  }

  function confirm(opts) {
    return modal({
      title: opts.title || "Əminsiniz?",
      subtitle: opts.subtitle || "",
      body: '<p class="confirm-text">' + esc(opts.message || "") + "</p>",
      submitLabel: opts.confirmLabel || "Sil",
      tone: "danger",
      onSubmit: function () {
        if (opts.onConfirm) opts.onConfirm();
        return true;
      }
    });
  }

  function delegate(root, type, selector, handler) {
    /* view kökü marşrutlar arasında eyni qalır; köhnə listener-i əvəz et ki,
       hər render-də eyni əməliyyat iki dəfə işləməsin. */
    var key = "__delegate_" + type + "_" + selector;
    if (root[key]) root.removeEventListener(type, root[key]);

    var listener = function (e) {
      var target = e.target.closest(selector);
      if (target && root.contains(target)) handler(e, target);
    };

    root[key] = listener;
    root.addEventListener(type, listener);
  }

  function download(filename, text, mime) {
    var blob = new Blob([text], { type: mime || "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  return {
    icon: icon,
    esc: esc,
    attr: attr,
    date: date,
    dateLong: dateLong,
    time: time,
    rel: rel,
    num: num,
    initials: initials,
    avatar: avatar,
    tierBadge: tierBadge,
    pill: pill,
    departments: departments,
    audience: audience,
    options: options,
    empty: empty,
    toast: toast,
    modal: modal,
    confirm: confirm,
    closeModal: closeModal,
    delegate: delegate,
    download: download
  };
})();
