/* IT CLUB paneli — ekranlar */
window.ITC = window.ITC || {};

ITC.views = (function () {
  "use strict";

  var ui = ITC.ui;
  var store = ITC.store;
  var auth = ITC.auth;

  var ctx = { refresh: function () {}, badges: function () {}, navigate: function () {} };

  var uiState = {
    members: { q: "", tier: "", dept: "", status: "" },
    inbox: { category: "all", status: "all", q: "", selected: null },
    events: { status: "all", type: "" },
    announcements: { q: "" },
    messages: { selected: null }
  };

  /* Müraciətləri Supabase-dən avtomatik yeniləmək üçün qoruyucular.
     Sonsuz render dövrəsinin qarşısını alır. */
  var inboxPulling = false;
  var inboxLastPull = 0;
  var INBOX_PULL_INTERVAL = 4000;

  function remoteReady() {
    return !!(ITC.config && ITC.config.useSupabase && ITC.config.useSupabase() &&
      ITC.backend && ITC.backend.isEnabled && ITC.backend.isEnabled());
  }

  /* Supabase-dən müraciətləri çəkib lokal görünüşü yeniləyir.
     `done` geri çağırışı toast göstərmək üçün istifadə olunur. */
  function pullInbox(done) {
    if (!remoteReady()) {
      var added = store.importSiteApplications();
      if (done) done({ ok: true, added: added, local: true });
      ctx.refresh();
      return;
    }
    if (inboxPulling) {
      /* Artıq yenilənirsə, düyməni kilidli saxlamaq əvəzinə sakitcə gözlə. */
      if (done) done({ ok: true, busy: true, added: 0 });
      return;
    }

    /* Yazılmayan yerli dəyişiklik varsa (silinmə, status, qeyd),
       server məlumatı ilə üzərinə yazmırıq — əks halda dəyişiklik itə bilər. */
    if (ITC.backend.isBusy && ITC.backend.isBusy()) {
      if (done) done({ ok: true, busy: true, added: 0 });
      return;
    }

    inboxPulling = true;
    ITC.backend.pull().then(function (result) {
      inboxPulling = false;
      inboxLastPull = Date.now();
      if (!result.ok) {
        if (done) done({ ok: false, error: result.error });
        return;
      }
      /* Gözləmə zamanı yerli dəyişiklik yaranıbsa, hydrate etmirik. */
      if (ITC.backend.isBusy && ITC.backend.isBusy()) {
        if (done) done({ ok: true, busy: true, added: 0 });
        return;
      }
      store.hydrate(result.data);
      var addedLocal = store.importSiteApplications();
      if (done) done({ ok: true, added: addedLocal });
      ctx.refresh();
    }).catch(function (err) {
      inboxPulling = false;
      if (done) done({ ok: false, error: (err && err.message) || "Supabase oxunmadı." });
    });
  }

  function me() { return auth.current(); }

  function member(id) { return store.member(id); }

  function memberName(id) {
    var m = store.member(id);
    return m ? m.name : "Sistem";
  }

  function dayLabel(value) {
    if (!value) return "—";
    return ui.date(String(value).length === 10 ? value + "T00:00:00" : value);
  }

  function roleOptions(tierId, selected) {
    var tier = ITC.ref.tier(tierId);
    return tier.roles.map(function (role) {
      return '<option value="' + ui.attr(role) + '"' +
        (role === selected ? " selected" : "") + ">" + ui.esc(role) + "</option>";
    }).join("");
  }

  function deptChecks(selected, name) {
    var list = selected || [];
    return ITC.ref.departments.map(function (d) {
      return '<label class="check"><input type="checkbox" name="' + name + '" value="' + d.id + '"' +
        (list.indexOf(d.id) !== -1 ? " checked" : "") + "><span>" + ui.esc(d.name) + "</span></label>";
    }).join("");
  }

  function tierChecks(selected) {
    var list = selected || [];
    return ITC.ref.tiers.map(function (t) {
      return '<label class="check"><input type="checkbox" name="tiers" value="' + t.id + '"' +
        (list.indexOf(t.id) !== -1 ? " checked" : "") + "><span>T" + t.id + " · " + ui.esc(t.name) + "</span></label>";
    }).join("");
  }

  function field(label, control, hint) {
    return '<label class="field"><span>' + ui.esc(label) + "</span>" + control +
      (hint ? "<small>" + ui.esc(hint) + "</small>" : "") + "</label>";
  }

  function pageHead(title, text, actions) {
    return '<div class="view-head"><div><h1>' + ui.esc(title) + "</h1>" +
      (text ? "<p>" + ui.esc(text) + "</p>" : "") + "</div>" +
      (actions ? '<div class="view-actions">' + actions + "</div>" : "") + "</div>";
  }

  /* ============================================================
     Dashboard
     ============================================================ */
  var dashboard = {
    title: "İcmal",
    render: function () {
      var user = me();
      var stats = store.stats();
      var all = store.all();
      var isStaff = auth.can("inbox.view", user);

      var visibleAnnouncements = all.announcements.filter(function (a) {
        return auth.canSeeAnnouncement(a, user);
      });

      var newApps = all.applications.filter(function (a) { return a.status === "yeni"; })
        .sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });

      var upcoming = all.events.filter(function (e) {
        return e.status === "planlasdirilir" || e.status === "tesdiqlendi";
      }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }).slice(0, 4);

      var latest = visibleAnnouncements.slice(0, 3);

      var tierCounts = ITC.ref.tiers.map(function (t) {
        return {
          tier: t,
          count: all.members.filter(function (m) { return m.tier === t.id && m.status !== "deaktiv"; }).length
        };
      });

      var hour = new Date().getHours();
      var greet = hour < 12 ? "Sabahınız xeyir" : hour < 18 ? "Günortanız xeyir" : "Axşamınız xeyir";

      var html = '<div class="hello">' +
        '<div class="hello-meta">' + ui.tierBadge(user.tier) + '<span class="muted">' + ui.esc(user.role) + "</span></div>" +
        "<h1>" + greet + ", " + ui.esc(user.name.split(" ")[0]) + ".</h1>" +
        "<p>Klubun cari vəziyyəti, gözləyən işlər və yaxın planlar — bir ekranda.</p>" +
        "</div>";

      html += '<div class="stat-row">' +
        statLink("members", stats.members, "Üzv", stats.active + " aktiv", "users") +
        (isStaff
          ? statLink("inbox", stats.newApplications, "Yeni müraciət", stats.openApplications + " açıq", "inbox", stats.newApplications ? "amber" : "")
          : statLink("announcements", visibleAnnouncements.length, "Elan", "Sizə ünvanlanan", "megaphone")) +
        statLink("events", stats.plannedEvents, "Planlaşdırılan tədbir", stats.events + " qeyd", "calendar") +
        statLink("messages", store.unreadCount(user.id), "Oxunmamış mesaj", stats.conversations + " söhbət", "message", store.unreadCount(user.id) ? "accent" : "") +
        "</div>";

      html += '<div class="grid-2">';

      if (isStaff) {
        html += '<section class="panel"><div class="panel-head"><h2>Diqqət tələb edir</h2>' +
          '<button class="text-link" data-nav="inbox">Hamısı ' + ui.icon("arrowRight") + "</button></div>";
        if (!newApps.length) {
          html += '<p class="panel-empty">Yeni müraciət yoxdur. Hər şey nəzarət altındadır.</p>';
        } else {
          html += '<div class="mini-list">' + newApps.slice(0, 4).map(function (a) {
            return '<button class="mini-row" data-nav="inbox" data-select-app="' + a.id + '">' +
              '<span class="mini-cat">' + ui.esc(ITC.ref.category(a.category).name) + "</span>" +
              '<span class="mini-main"><b>' + ui.esc(a.subject) + "</b>" +
              '<span class="muted">' + ui.esc(a.name) + " · " + ui.rel(a.createdAt) + "</span></span>" +
              (a.priority === "yuksek" ? '<span class="prio">prioritet</span>' : "") +
              ui.icon("chevronRight") + "</button>";
          }).join("") + "</div>";
        }
        html += "</section>";
      }

      html += '<section class="panel' + (isStaff ? "" : " panel--wide") + '"><div class="panel-head"><h2>Yaxın tədbirlər</h2>' +
        '<button class="text-link" data-nav="events">Təqvim ' + ui.icon("arrowRight") + "</button></div>";
      if (!upcoming.length) {
        html += '<p class="panel-empty">Planlaşdırılmış tədbir yoxdur.</p>';
      } else {
        html += '<div class="mini-list">' + upcoming.map(function (e) {
          return '<button class="mini-row" data-nav="events" data-select-event="' + e.id + '">' +
            '<span class="date-chip"><b>' + (e.date ? e.date.slice(8, 10) : "—") + "</b><span>" +
            (e.date ? ui.date(e.date + "T00:00:00").split(" ")[1] : "") + "</span></span>" +
            '<span class="mini-main"><b>' + ui.esc(e.title) + "</b>" +
            '<span class="muted">' + ui.esc(e.time || "") + " · " + ui.esc(e.place || "Məkan dəqiqləşir") + "</span></span>" +
            ui.pill(ITC.ref.eventStatus, e.status) + "</button>";
        }).join("") + "</div>";
      }
      html += "</section>";

      html += "</div>";

      html += '<div class="grid-2">';

      html += '<section class="panel"><div class="panel-head"><h2>Son elanlar</h2>' +
        '<button class="text-link" data-nav="announcements">Bütün elanlar ' + ui.icon("arrowRight") + "</button></div>";
      if (!latest.length) {
        html += '<p class="panel-empty">Sizə ünvanlanmış elan yoxdur.</p>';
      } else {
        html += '<div class="note-list">' + latest.map(function (a) {
          return '<button class="note-row" data-nav="announcements">' +
            '<span class="note-top">' + (a.pinned ? ui.icon("pin") : "") +
            "<b>" + ui.esc(a.title) + "</b></span>" +
            '<span class="muted">' + ui.rel(a.createdAt) + " · " + ui.esc(memberName(a.authorId)) + "</span></button>";
        }).join("") + "</div>";
      }
      html += "</section>";

      html += '<section class="panel"><div class="panel-head"><h2>Komanda strukturu</h2>' +
        '<button class="text-link" data-nav="members">Üzvlər ' + ui.icon("arrowRight") + "</button></div>" +
        '<div class="ladder">' + tierCounts.map(function (row) {
          return '<div class="ladder-row ladder-row--' + row.tier.id + '">' +
            '<span class="ladder-n">T' + row.tier.id + "</span>" +
            "<span>" + ui.esc(row.tier.name) + "</span>" +
            '<span class="ladder-count">' + row.count + "</span></div>";
        }).join("") + "</div></section>";

      html += "</div>";

      return html;
    },
    mount: function () {}
  };

  function statLink(nav, value, label, sub, iconName, tone) {
    return '<button class="stat' + (tone ? " stat--" + tone : "") + '" data-nav="' + nav + '">' +
      '<span class="stat-icon">' + ui.icon(iconName) + "</span>" +
      '<span class="stat-value">' + ui.num(value) + "</span>" +
      '<span class="stat-label">' + ui.esc(label) + "</span>" +
      '<span class="stat-sub">' + ui.esc(sub) + "</span>" +
      '<span class="stat-arrow">' + ui.icon("arrowUpRight") + "</span></button>";
  }

  /* ============================================================
     Üzvlər
     ============================================================ */
  var members = {
    title: "Üzvlər",
    render: function () {
      var user = me();
      var all = store.all().members.slice().sort(function (a, b) {
        if (a.tier !== b.tier) return a.tier - b.tier;
        return a.name.localeCompare(b.name, "az");
      });
      var s = uiState.members;

      var html = pageHead("Üzvlər", "Klubun bütün üzvləri, rolları və departamentləri.",
        auth.can("members.create", user)
          ? '<button class="btn btn--primary" data-action="new-member">' + ui.icon("plus") + "Yeni üzv</button>"
          : "");

      html += '<div class="toolbar">' +
        '<label class="search"><span class="sr-only">Üzv axtar</span>' + ui.icon("search") +
        '<input type="search" id="member-search" placeholder="Ad, e-poçt, vəzifə üzrə axtar" value="' + ui.attr(s.q) + '"></label>' +
        '<select id="member-tier" class="tool-select"><option value="">Bütün tierlər</option>' +
        ITC.ref.tiers.map(function (t) {
          return '<option value="' + t.id + '"' + (String(s.tier) === String(t.id) ? " selected" : "") + ">T" + t.id + " · " + ui.esc(t.name) + "</option>";
        }).join("") + "</select>" +
        '<select id="member-dept" class="tool-select"><option value="">Bütün departamentlər</option>' +
        ITC.ref.departments.map(function (d) {
          return '<option value="' + d.id + '"' + (s.dept === d.id ? " selected" : "") + ">" + ui.esc(d.name) + "</option>";
        }).join("") + "</select>" +
        '<select id="member-status" class="tool-select"><option value="">Bütün statuslar</option>' +
        ITC.ref.memberStatus.map(function (st) {
          return '<option value="' + st.id + '"' + (s.status === st.id ? " selected" : "") + ">" + ui.esc(st.name) + "</option>";
        }).join("") + "</select>" +
        '<button class="btn btn--quiet btn--sm" data-action="reset-member-filters">Sıfırla</button>' +
        '<span class="tool-count" id="member-count">' + all.length + " üzv</span>" +
        "</div>";

      html += '<div class="table-wrap"><table class="tbl"><thead><tr>' +
        "<th>Üzv</th><th>Vəzifə</th><th>Departamentlər</th><th>Status</th><th class=\"ta-r\">Əməliyyat</th>" +
        "</tr></thead><tbody>";

      all.forEach(function (m) {
        var searchText = [m.name, m.email, m.role, m.phone].concat(
          (m.departments || []).map(function (d) { return ITC.ref.departmentName(d); })
        ).join(" ").toLowerCase();

        html += '<tr data-member-row data-id="' + m.id + '" data-search="' + ui.attr(searchText) + '"' +
          ' data-tier="' + m.tier + '" data-depts="' + ui.attr((m.departments || []).join(" ")) + '"' +
          ' data-status="' + m.status + '">' +
          '<td><button class="person-cell" data-action="view-member" data-id="' + m.id + '">' +
          ui.avatar(m) + '<span><b>' + ui.esc(m.name) + "</b><small>" + ui.esc(m.email) + "</small></span></button></td>" +
          "<td><span class=\"role-cell\">" + ui.esc(m.role) + "</span>" + ui.tierBadge(m.tier) + "</td>" +
          "<td>" + ui.departments(m.departments, "Ümumi") + "</td>" +
          "<td>" + ui.pill(ITC.ref.memberStatus, m.status) + "</td>" +
          '<td class="ta-r"><div class="row-actions">' +
          '<button class="icon-btn" data-action="view-member" data-id="' + m.id + '" aria-label="Bax">' + ui.icon("eye") + "</button>" +
          (auth.can("members.edit", user) && (user.tier === 1 || m.tier >= 3) ? '<button class="icon-btn" data-action="edit-member" data-id="' + m.id + '" aria-label="Redaktə et">' + ui.icon("edit") + "</button>" : "") +
          (auth.can("members.delete", user) && m.id !== user.id ? '<button class="icon-btn icon-btn--danger" data-action="delete-member" data-id="' + m.id + '" aria-label="Sil">' + ui.icon("trash") + "</button>" : "") +
          "</div></td></tr>";
      });

      html += '</tbody></table><p class="table-empty" id="member-empty" hidden>Bu filtrlə üzv tapılmadı.</p></div>';

      if (user.tier === 4) {
        html += '<p class="hint-line">' + ui.icon("lock") + " Üzvlər siyahısını görə bilərsiniz; redaktə hüququ yalnız rəhbərlikdədir.</p>";
      }

      return html;
    },
    mount: function (root) {
      var s = uiState.members;
      var search = root.querySelector("#member-search");
      var tier = root.querySelector("#member-tier");
      var dept = root.querySelector("#member-dept");
      var status = root.querySelector("#member-status");

      function apply() {
        var q = s.q.toLowerCase();
        var rows = root.querySelectorAll("[data-member-row]");
        var visible = 0;
        rows.forEach(function (row) {
          var ok = true;
          if (q && row.getAttribute("data-search").indexOf(q) === -1) ok = false;
          if (s.tier && row.getAttribute("data-tier") !== String(s.tier)) ok = false;
          if (s.dept && row.getAttribute("data-depts").split(" ").indexOf(s.dept) === -1) ok = false;
          if (s.status && row.getAttribute("data-status") !== s.status) ok = false;
          row.hidden = !ok;
          if (ok) visible += 1;
        });
        var count = root.querySelector("#member-count");
        if (count) count.textContent = visible + " üzv";
        var empty = root.querySelector("#member-empty");
        if (empty) empty.hidden = visible !== 0;
      }

      if (search) search.addEventListener("input", function () { s.q = this.value; apply(); });
      if (tier) tier.addEventListener("change", function () { s.tier = this.value; apply(); });
      if (dept) dept.addEventListener("change", function () { s.dept = this.value; apply(); });
      if (status) status.addEventListener("change", function () { s.status = this.value; apply(); });

      apply();

      ui.delegate(root, "click", "[data-action]", function (e, el) {
        var action = el.getAttribute("data-action");
        var id = el.getAttribute("data-id");

        if (action === "reset-member-filters") {
          s.q = ""; s.tier = ""; s.dept = ""; s.status = "";
          ctx.refresh();
        }
        if (action === "new-member") memberModal(null);
        if (action === "view-member") profileModal(id);
        if (action === "edit-member") memberModal(member(id));
        if (action === "delete-member") {
          var m = member(id);
          ui.confirm({
            title: "Üzvü sil",
            message: m.name + " (" + m.email + ") həm klub siyahısından, həm də giriş hesabından silinəcək. Bu əməliyyat geri qaytarılmır.",
            onConfirm: function () {
              if (!remoteReady()) {
                store.removeMember(id);
                ui.toast("Üzv silindi.", "ok");
                ctx.refresh();
                return;
              }
              ITC.backend.deleteMemberAccount(id).then(function (result) {
                if (!result || !result.ok) {
                  ui.toast((result && result.error) || "Üzv silinmədi.", "error");
                  return;
                }
                store.removeMember(id);
                ui.toast("Üzv və giriş hesabı silindi.", "ok");
                ctx.refresh();
              });
            }
          });
        }
      });
    }
  };

  function memberModal(existing, prefill) {
    var isNew = !existing;
    var source = existing || prefill || {};
    var tier = source.tier || 4;
    var role = source.role || "Üzv";
    var user = me();
    var remote = ITC.config && ITC.config.useSupabase && ITC.config.useSupabase();
    var canManageTiers = user.tier === 1;

    /* RLS ilə eyni məntiq: T2 yalnız T3/T4 üzvləri redaktə edir. */
    if (!isNew && !canManageTiers && Number(source.tier) < 3) {
      ui.toast("T1/T2 üzvün profilini yalnız T1 redaktə edə bilər.", "error");
      return;
    }
    var allowedTiers = ITC.ref.tiers.filter(function (t) {
      return canManageTiers || t.id >= 3;
    });
    var tierAllowed = allowedTiers.some(function (t) { return t.id === tier; });
    if (!tierAllowed) tier = 4;
    var tierLocked = !isNew && !canManageTiers;

    var body =
      '<div class="form-grid">' +
      field("Ad, soyad", '<input name="name" required value="' + ui.attr(source.name || "") + '" placeholder="Ad Soyad">') +
      field("E-poçt", '<input name="email" type="email" required value="' + ui.attr(source.email || "") + '" placeholder="ad@mail.com"' + (remote && !isNew ? " disabled" : "") + ">",
        remote && !isNew ? "Supabase Auth e-poçtunu dəyişmək üçün Supabase Dashboard → Authentication → Users bölməsindən istifadə edin." : "") +
      field("Telefon", '<input name="phone" value="' + ui.attr(source.phone || "") + '" placeholder="+994 ...">') +
      field("Status", '<select name="status">' + ui.options(ITC.ref.memberStatus, source.status || "aktiv") + "</select>") +
      field("Tier", '<select name="tier" data-tier-select' + (tierLocked ? " disabled" : "") + ">" + allowedTiers.map(function (t) {
        return '<option value="' + t.id + '"' + (t.id === tier ? " selected" : "") + ">T" + t.id + " · " + ui.esc(t.name) + "</option>";
      }).join("") + "</select>") +
      field("Vəzifə", '<select name="role" data-role-select' + (tierLocked ? " disabled" : "") + ">" + roleOptions(tier, role) + "</select>") +
      "</div>" +
      '<div class="field"><span>Departamentlər</span><div class="check-grid">' +
      deptChecks(source.departments || [], "departments") + "</div>" +
      '<small>Heç biri seçilməsə, üzv ümumi istiqamətdə sayılır.</small></div>' +
      (!canManageTiers
        ? '<p class="hint-line hint-line--plain">' + ui.icon("lock") +
          " Tier və vəzifəni yalnız T1 (ali rəhbərlik) dəyişə bilər." + "</p>"
        : "") +
      (isNew
        ? field("Giriş şifrəsi", '<input name="password" type="password" required minlength="6" placeholder="Ən azı 6 simvol">',
          "Bu e-poçt üçün Supabase Authentication hesabı yaradılacaq (create-member Edge Function).")
        : '<p class="hint-line hint-line--plain">' + ui.icon("lock") +
          " Şifrə Supabase Authentication-da idarə olunur. Dəyişmək üçün Supabase Dashboard → Authentication → Users bölməsindən istifadə edin.</p>") +
      '<div class="field"><span>Qeyd</span><textarea name="note" rows="3" placeholder="Daxili qeyd (istəyə bağlı)">' + ui.esc(source.note || "") + "</textarea></div>";

    ui.modal({
      title: isNew ? "Yeni üzv" : "Üzvü redaktə et",
      subtitle: isNew ? "Üzv həm paneldən, həm də bazadan yaradıla bilər." : source.name,
      body: body,
      submitLabel: isNew ? "Üzv yarat" : "Yadda saxla",
      onSubmit: function (form) {
        if (!isNew && existing.tier === 1 && user.tier !== 1) {
          ui.toast("T1 üzvün profilini yalnız T1 dəyişə bilər.", "error");
          return false;
        }

        var data = {
          name: form.elements.name.value.trim(),
          email: form.elements.email.value.trim(),
          phone: form.elements.phone.value.trim(),
          status: form.elements.status.value,
          tier: Number(form.elements.tier.value),
          role: form.elements.role.value,
          departments: Array.prototype.map.call(
            form.querySelectorAll('input[name="departments"]:checked'),
            function (el) { return el.value; }
          ),
          password: form.elements.password ? form.elements.password.value : undefined,
          note: form.elements.note.value.trim()
        };

        if (data.name.length < 3) { ui.toast("Ad, soyad ən azı 3 simvol olmalıdır.", "error"); return false; }
        if (data.email.indexOf("@") < 1) { ui.toast("Düzgün e-poçt ünvanı yazın.", "error"); return false; }

        var duplicate = store.memberByEmail(data.email);
        if (duplicate && (!existing || duplicate.id !== existing.id)) {
          ui.toast("Bu e-poçt ilə üzv artıq mövcuddur.", "error");
          return false;
        }

        if (isNew) {
          if (!data.password || data.password.length < 6) {
            ui.toast("Supabase hesabı üçün ən azı 6 simvollu şifrə yazın.", "error");
            return false;
          }

          return ITC.backend.createAuthUser(data.email, data.password, data.name).then(function (result) {
            if (!result.ok) {
              ui.toast(result.error, "error");
              return false;
            }
            data.id = result.uid;
            delete data.password;
            var created = store.addMember(data);
            return ITC.backend.flush(store.all()).then(function (save) {
              if (!save.ok) {
                store.removeMember(created.id);
                ui.toast("Üzv Supabase-ə yazılmadı: " + (save.error || "naməlum xəta"), "error");
                return false;
              }
              ui.toast("Üzv və Supabase hesabı yaradıldı.", "ok");
              ctx.refresh();
              return true;
            });
          });
        }

        delete data.password;
        store.updateMember(existing.id, data);
        ui.toast("Üzv məlumatları yeniləndi.", "ok");
        ctx.refresh();
        return true;
      }
    });

    var modalEl = document.querySelector(".modal");
    if (modalEl) {
      var tierSelect = modalEl.querySelector("[data-tier-select]");
      var roleSelect = modalEl.querySelector("[data-role-select]");
      tierSelect.addEventListener("change", function () {
        roleSelect.innerHTML = roleOptions(this.value, "");
      });
    }
  }

  function profileModal(id) {
    var m = member(id);
    if (!m) return;
    var user = me();

    var body = '<div class="profile-head">' + ui.avatar(m, "lg") +
      "<div><h3>" + ui.esc(m.name) + "</h3><p>" + ui.esc(m.role) + "</p>" +
      '<div class="profile-badges">' + ui.tierBadge(m.tier) + ui.pill(ITC.ref.memberStatus, m.status) + "</div></div></div>" +
      '<dl class="detail-list">' +
      "<div><dt>E-poçt</dt><dd>" + ui.esc(m.email) + "</dd></div>" +
      "<div><dt>Telefon</dt><dd>" + ui.esc(m.phone || "—") + "</dd></div>" +
      "<div><dt>Departamentlər</dt><dd>" + ui.departments(m.departments, "Ümumi") + "</dd></div>" +
      "<div><dt>Qoşulma tarixi</dt><dd>" + dayLabel(m.joinedAt) + "</dd></div>" +
      "<div><dt>Qeyd</dt><dd>" + ui.esc(m.note || "—") + "</dd></div>" +
      "</dl>";

    var actions = '<div class="modal-extra-actions">' +
      (m.id !== user.id ? '<button class="btn btn--ghost btn--sm" type="button" data-msg="' + m.id + '">' + ui.icon("message") + "Mesaj yaz</button>" : "") +
      (auth.can("members.edit", user) && (user.tier === 1 || m.tier !== 1) ? '<button class="btn btn--ghost btn--sm" type="button" data-edit="' + m.id + '">' + ui.icon("edit") + "Redaktə et</button>" : "") +
      "</div>";

    var modal = ui.modal({
      title: "Üzv profili",
      body: body + actions,
      submitLabel: "Bağla",
      cancelLabel: "Bağla",
      onSubmit: function () { return true; }
    });

    modal.el.querySelector("[data-edit]") && modal.el.querySelector("[data-edit]").addEventListener("click", function () {
      modal.close();
      memberModal(m);
    });

    modal.el.querySelector("[data-msg]") && modal.el.querySelector("[data-msg]").addEventListener("click", function () {
      var conv = store.startConversation([user.id, m.id]);
      uiState.messages.selected = conv.id;
      modal.close();
      ctx.navigate("messages");
    });
  }

  /* ============================================================
     Müraciətlər
     ============================================================ */
  var inbox = {
    title: "Müraciətlər",
    render: function () {
      var user = me();
      if (!auth.can("inbox.view", user)) {
        return pageHead("İcazə yoxdur", "Müraciətlər bölməsi yalnız rəhbərlik və koordinatorlar üçün əlçatandır.");
      }
      var s = uiState.inbox;
      var all = store.all().applications.slice().sort(function (a, b) {
        return new Date(b.createdAt) - new Date(a.createdAt);
      });

      var filtered = all.filter(function (a) {
        if (s.category !== "all" && a.category !== s.category) return false;
        if (s.status !== "all" && a.status !== s.status) return false;
        if (s.q) {
          var text = (a.name + " " + a.email + " " + a.subject + " " + a.message).toLowerCase();
          if (text.indexOf(s.q.toLowerCase()) === -1) return false;
        }
        return true;
      });

      if (!filtered.some(function (a) { return a.id === s.selected; })) {
        s.selected = filtered.length ? filtered[0].id : null;
      }

      var counts = {};
      ITC.ref.categories.forEach(function (c) {
        counts[c.id] = all.filter(function (a) { return a.category === c.id; }).length;
      });

      var html = pageHead("Müraciətlər", "Saytdan və paneldən gələn bütün müraciətlər kateqoriyalara görə.",
        '<button class="btn btn--ghost" data-action="import-apps">' + ui.icon("refresh") + "Müraciətləri yenilə</button>");

      html += '<div class="tabs" role="tablist">' +
        tab("all", "Hamısı", all.length, s.category === "all") +
        ITC.ref.categories.map(function (c) {
          return tab(c.id, c.name, counts[c.id], s.category === c.id);
        }).join("") + "</div>";

      html += '<div class="toolbar toolbar--tight">' +
        '<div class="chips">' +
        chip("all", "Bütün statuslar", s.status === "all") +
        ITC.ref.applicationStatus.map(function (st) {
          return chip(st.id, st.name, s.status === st.id);
        }).join("") + "</div>" +
        '<label class="search search--sm">' + ui.icon("search") +
        '<input type="search" id="inbox-search" placeholder="Müraciət axtar" value="' + ui.attr(s.q) + '"></label>' +
        "</div>";

      html += '<div class="inbox-grid">';

      html += '<div class="inbox-list">';
      if (!filtered.length) {
        html += ui.empty("Müraciət tapılmadı", "Bu kateqoriya və status üzrə nəticə yoxdur.");
      } else {
        html += filtered.map(function (a) {
          var st = ITC.ref.status(ITC.ref.applicationStatus, a.status);
          return '<button class="app-row' + (a.id === s.selected ? " is-active" : "") + '" data-app="' + a.id + '">' +
            '<span class="app-row-top"><span class="app-cat">' + ui.esc(ITC.ref.category(a.category).name) + "</span>" +
            '<span class="app-time">' + ui.rel(a.createdAt) + "</span></span>" +
            '<span class="app-subject">' + ui.esc(a.subject) + "</span>" +
            '<span class="app-person">' + ui.esc(a.name) + (a.priority === "yuksek" ? ' <em class="prio-dot">prioritet</em>' : "") + "</span>" +
            '<span class="app-foot"><span class="dot dot--' + st.tone + '"></span>' + ui.esc(st.name) +
            (a.source === "sayt" ? " · sayt" : "") + "</span></button>";
        }).join("");
      }
      html += "</div>";

      html += '<div class="inbox-detail">' + applicationDetail(s.selected, user) + "</div>";
      html += "</div>";

      return html;
    },
    mount: function (root) {
      if (!auth.can("inbox.view", me())) return;
      var s = uiState.inbox;

      if (s.scrollDetail) {
        s.scrollDetail = false;
        var detail = root.querySelector(".inbox-detail");
        if (detail && window.innerWidth <= 1080) {
          window.requestAnimationFrame(function () {
            detail.scrollIntoView({ block: "start" });
            window.scrollBy(0, -70);
          });
        }
      }

      /* Səhifə açılanda müraciətləri Supabase-dən avtomatik çək.
         Beləliklə saytda göndərilən müraciət əl ilə yeniləmədən görünür. */
      if (remoteReady() && Date.now() - inboxLastPull > INBOX_PULL_INTERVAL) {
        pullInbox(function (result) {
          if (result && !result.ok && result.error) ui.toast(result.error, "error");
        });
      }

      var search = root.querySelector("#inbox-search");
      if (search) {
        search.addEventListener("input", function () {
          s.q = this.value;
          ctx.refresh();
          var next = document.querySelector("#inbox-search");
          if (next) { next.focus(); next.setSelectionRange(next.value.length, next.value.length); }
        });
      }

      ui.delegate(root, "click", "[data-tab]", function (e, el) {
        s.category = el.getAttribute("data-tab");
        s.selected = null;
        ctx.refresh();
      });

      ui.delegate(root, "click", "[data-status-filter]", function (e, el) {
        s.status = el.getAttribute("data-status-filter");
        s.selected = null;
        ctx.refresh();
      });

      ui.delegate(root, "click", "[data-app]", function (e, el) {
        s.selected = el.getAttribute("data-app");
        s.scrollDetail = true;
        ctx.refresh();
      });

      ui.delegate(root, "click", "[data-action]", function (e, el) {
        var action = el.getAttribute("data-action");
        var id = s.selected;

        if (action === "import-apps") {
          el.disabled = true;
          pullInbox(function (result) {
            el.disabled = false;
            if (!result || !result.ok) {
              ui.toast((result && result.error) || "Müraciətlər yenilənmədi.", "error");
              return;
            }
            if (result.busy) return;
            if (result.local) {
              ui.toast(result.added ? result.added + " yeni müraciət əlavə edildi." : "Yeni müraciət yoxdur.", result.added ? "ok" : "");
            } else {
              ui.toast(result.added
                ? "Supabase-dən " + result.added + " yeni müraciət gəldi."
                : "Müraciətlər Supabase-dən yeniləndi.", "ok");
            }
          });
          return;
        }

        var app = store.application(id);
        if (!app) return;

        if (action === "app-status") {
          var next = el.getAttribute("data-status");
          store.updateApplication(id, { status: next });
          ui.toast("Müraciətin statusu: " + ITC.ref.status(ITC.ref.applicationStatus, next).name, "ok");
          ctx.refresh();
        }

        if (action === "app-accept") {
          store.updateApplication(id, { status: "qebul" });
          ui.toast("Müraciət qəbul edildi.", "ok");
          ctx.refresh();
        }

        if (action === "app-reject") {
          store.updateApplication(id, { status: "red" });
          ui.toast("Müraciət rədd edildi.", "");
          ctx.refresh();
        }

        if (action === "app-delete") {
          ui.confirm({
            title: "Müraciəti sil",
            message: "\"" + app.subject + "\" müraciəti həmişəlik silinəcək.",
            onConfirm: function () {
              store.removeApplication(id);
              s.selected = null;
              ui.toast("Müraciət silindi.", "ok");
              ctx.refresh();
            }
          });
        }

        if (action === "app-to-member") {
          memberModal(null, { name: app.name, email: app.email, tier: 4, role: "Üzv", status: "aktiv", note: "Müraciət əsasında əlavə edilib: " + app.subject });
        }
      });

      var assignee = root.querySelector("#app-assignee");
      if (assignee) {
        assignee.addEventListener("change", function () {
          store.updateApplication(s.selected, { assignee: this.value || null });
          ui.toast("Məsul şəxs yeniləndi.", "ok");
          ctx.refresh();
        });
      }

      var priority = root.querySelector("#app-priority");
      if (priority) {
        priority.addEventListener("change", function () {
          store.updateApplication(s.selected, { priority: this.value });
          ctx.refresh();
        });
      }

      var noteForm = root.querySelector("#note-form");
      if (noteForm) {
        noteForm.addEventListener("submit", function (e) {
          e.preventDefault();
          var input = noteForm.querySelector("textarea");
          if (!input.value.trim()) return;
          store.addApplicationNote(s.selected, me().id, input.value);
          ui.toast("Qeyd əlavə edildi.", "ok");
          ctx.refresh();
        });
      }
    }
  };

  function tab(id, label, count, active) {
    return '<button class="tab' + (active ? " is-active" : "") + '" data-tab="' + id + '" role="tab" aria-selected="' + (active ? "true" : "false") + '">' +
      ui.esc(label) + '<span class="tab-count">' + count + "</span></button>";
  }

  function chip(id, label, active) {
    return '<button class="chip' + (active ? " is-active" : "") + '" data-status-filter="' + id + '">' + ui.esc(label) + "</button>";
  }

  function applicationDetail(id, user) {
    var app = id ? store.application(id) : null;
    if (!app) {
      return ui.empty("Müraciət seçin", "Soldakı siyahıdan müraciət seçin və ya yeni müraciət gəlməsini gözləyin.");
    }

    var st = ITC.ref.status(ITC.ref.applicationStatus, app.status);
    var cat = ITC.ref.category(app.category);
    var canDecide = auth.can("inbox.decide", user);
    var canNote = auth.can("inbox.note", user);
    var canAssign = auth.can("inbox.assign", user);

    var html = '<div class="detail-head">' +
      '<div class="detail-kicker"><span class="app-cat">' + ui.esc(cat.name) + "</span>" +
      '<span class="dot dot--' + st.tone + '"></span><span>' + ui.esc(st.name) + "</span>" +
      (app.priority === "yuksek" ? '<span class="prio">yüksək prioritet</span>' : "") + "</div>" +
      "<h2>" + ui.esc(app.subject) + "</h2>" +
      '<div class="detail-meta">' +
      "<span>" + ui.icon("mail") + ui.esc(app.name) + " · " + ui.esc(app.email) + "</span>" +
      "<span>" + ui.icon("clock") + ui.dateLong(app.createdAt) + ", " + ui.time(app.createdAt) + "</span>" +
      "<span>" + ui.icon("panel") + (app.source === "sayt" ? "Sayt forması" : "Panel") + "</span>" +
      "</div></div>";

    html += '<div class="detail-body">' + ui.esc(app.message).replace(/\n/g, "<br>") + "</div>";

    html += '<div class="detail-controls">' +
      '<div class="control-row"><span class="control-label">Məsul şəxs</span>' +
      (canAssign
        ? '<select id="app-assignee" class="tool-select">' + '<option value="">Təyin edilməyib</option>' +
          store.all().members.filter(function (m) { return m.tier <= 3 && m.status === "aktiv"; }).map(function (m) {
            return '<option value="' + m.id + '"' + (app.assignee === m.id ? " selected" : "") + ">" + ui.esc(m.name) + " · " + ui.esc(m.role) + "</option>";
          }).join("") + "</select>"
        : '<span class="muted">' + ui.esc(app.assignee ? memberName(app.assignee) : "Təyin edilməyib") + "</span>") +
      "</div>" +
      '<div class="control-row"><span class="control-label">Prioritet</span>' +
      (canDecide
        ? '<select id="app-priority" class="tool-select"><option value="asagi"' + (app.priority === "asagi" ? " selected" : "") + ">Aşağı</option>" +
          '<option value="normal"' + (app.priority === "normal" ? " selected" : "") + ">Normal</option>" +
          '<option value="yuksek"' + (app.priority === "yuksek" ? " selected" : "") + ">Yüksək</option></select>"
        : '<span class="muted">' + ui.esc(app.priority || "normal") + "</span>") +
      "</div></div>";

    if (canDecide) {
      html += '<div class="detail-actions">' +
        '<button class="btn btn--sm ' + (app.status === "qebul" ? "btn--primary" : "btn--ghost") + '" data-action="app-accept">' + ui.icon("check") + "Qəbul et</button>" +
        '<button class="btn btn--sm btn--ghost" data-action="app-status" data-status="baxilir">' + ui.icon("eye") + "Baxışda</button>" +
        '<button class="btn btn--sm btn--ghost" data-action="app-reject">' + ui.icon("x") + "Rədd et</button>" +
        (app.category === "qeydiyyat" && app.status === "qebul"
          ? '<button class="btn btn--sm btn--primary" data-action="app-to-member">' + ui.icon("userPlus") + "Üzv kimi əlavə et</button>" : "") +
        (auth.can("inbox.delete", user)
          ? '<button class="btn btn--sm btn--danger-quiet" data-action="app-delete">' + ui.icon("trash") + "Sil</button>" : "") +
        "</div>";
    }

    html += '<div class="notes"><div class="notes-head"><h3>Daxili qeydlər</h3><span class="muted">' + (app.notes || []).length + " qeyd</span></div>";
    if ((app.notes || []).length) {
      html += '<div class="note-timeline">' + app.notes.map(function (n) {
        var author = member(n.authorId);
        return '<div class="note-item">' + ui.avatar(author, "sm") +
          '<div><div class="note-meta"><b>' + ui.esc(author ? author.name : "Sistem") + "</b><span>" + ui.rel(n.at) + "</span></div>" +
          "<p>" + ui.esc(n.body) + "</p></div></div>";
      }).join("") + "</div>";
    } else {
      html += '<p class="muted small">Hələ qeyd yoxdur.</p>';
    }

    if (canNote) {
      html += '<form id="note-form" class="note-form"><textarea name="note" rows="2" placeholder="Daxili qeyd yaz... (müraciət edən görməyəcək)"></textarea>' +
        '<button class="btn btn--sm btn--ghost" type="submit">' + ui.icon("plus") + "Əlavə et</button></form>";
    }
    html += "</div>";

    return html;
  }

  /* ============================================================
     Tədbirlər
     ============================================================ */
  var events = {
    title: "Tədbirlər",
    render: function () {
      var user = me();
      var s = uiState.events;
      var all = store.all().events.slice().sort(function (a, b) {
        return String(a.date).localeCompare(String(b.date));
      });
      var filtered = all.filter(function (e) {
        if (s.status !== "all" && e.status !== s.status) return false;
        if (s.type && e.type !== s.type) return false;
        return true;
      });

      var html = pageHead("Tədbirlər", "Planlaşdırılan tədbirlər, məşğələlər və komanda işləri.",
        auth.can("events.create", user)
          ? '<button class="btn btn--primary" data-action="new-event">' + ui.icon("plus") + "Yeni tədbir</button>"
          : "");

      html += '<div class="toolbar toolbar--tight"><div class="chips">' +
        chipEvent("all", "Hamısı", s.status === "all") +
        ITC.ref.eventStatus.map(function (st) {
          return chipEvent(st.id, st.name, s.status === st.id);
        }).join("") + "</div>" +
        '<select id="event-type" class="tool-select"><option value="">Bütün növlər</option>' +
        ITC.ref.eventTypes.map(function (t) {
          return '<option value="' + t.id + '"' + (s.type === t.id ? " selected" : "") + ">" + ui.esc(t.name) + "</option>";
        }).join("") + "</select></div>";

      html += '<div class="event-list">';
      if (!filtered.length) {
        html += ui.empty("Tədbir yoxdur", "Bu filtr üzrə tədbir tapılmadı.");
      } else {
        filtered.forEach(function (e) {
          var type = ITC.ref.status(ITC.ref.eventTypes, e.type);
          var canEdit = auth.canEditEvent(e, user);
          html += '<article class="event-row">' +
            '<div class="event-date"><b>' + (e.date ? e.date.slice(8, 10) : "—") + "</b><span>" +
            (e.date ? ui.date(e.date + "T00:00:00").split(" ")[1] : "") + "</span><em>" +
            (e.date ? e.date.slice(0, 4) : "") + "</em></div>" +
            '<div class="event-main"><div class="event-top"><span class="app-cat">' + ui.esc(type.name) + "</span>" +
            ui.pill(ITC.ref.eventStatus, e.status) + "</div>" +
            "<h3>" + ui.esc(e.title) + "</h3>" +
            '<p class="event-meta">' + ui.icon("clock") + ui.esc(e.time || "Vaxt dəqiqləşir") +
            ui.icon("building") + ui.esc(e.place || "Məkan dəqiqləşir") +
            '<span class="muted">' + (e.capacity ? e.capacity + " yer" : "") + "</span></p>" +
            '<div class="tag-row">' + ui.departments(e.departments, "Bütün departamentlər") + "</div>" +
            (e.description ? '<p class="event-desc">' + ui.esc(e.description) + "</p>" : "") +
            "</div>" +
            (canEdit
              ? '<div class="event-actions">' +
                '<button class="icon-btn" data-action="edit-event" data-id="' + e.id + '" aria-label="Redaktə et">' + ui.icon("edit") + "</button>" +
                (auth.can("events.delete", user)
                  ? '<button class="icon-btn icon-btn--danger" data-action="delete-event" data-id="' + e.id + '" aria-label="Sil">' + ui.icon("trash") + "</button>" : "") +
                "</div>"
              : "") +
            "</article>";
        });
      }
      html += "</div>";

      if (user.tier === 3) {
        html += '<p class="hint-line">' + ui.icon("lock") + " Koordinator yalnız öz departamentinin və ya özünün yaratdığı tədbirləri redaktə edə bilər.</p>";
      }

      return html;
    },
    mount: function (root) {
      var s = uiState.events;
      var type = root.querySelector("#event-type");
      if (type) type.addEventListener("change", function () { s.type = this.value; ctx.refresh(); });

      ui.delegate(root, "click", "[data-status-filter]", function (e, el) {
        s.status = el.getAttribute("data-status-filter");
        ctx.refresh();
      });

      ui.delegate(root, "click", "[data-action]", function (e, el) {
        var action = el.getAttribute("data-action");
        var id = el.getAttribute("data-id");
        if (action === "new-event") eventModal(null);
        if (action === "edit-event") eventModal(store.event(id));
        if (action === "delete-event") {
          var ev = store.event(id);
          ui.confirm({
            title: "Tədbiri sil",
            message: "\"" + ev.title + "\" tədbiri həmişəlik silinəcək.",
            onConfirm: function () {
              store.removeEvent(id);
              ui.toast("Tədbir silindi.", "ok");
              ctx.refresh();
            }
          });
        }
      });
    }
  };

  function chipEvent(id, label, active) {
    return '<button class="chip' + (active ? " is-active" : "") + '" data-status-filter="' + id + '">' + ui.esc(label) + "</button>";
  }

  function eventModal(existing) {
    var isNew = !existing;
    var e = existing || {};
    var user = me();
    var body = '<div class="form-grid">' +
      '<label class="field field--wide"><span>Tədbirin adı</span><input name="title" required value="' + ui.attr(e.title || "") + '" placeholder="Məsələn: Proqramlaşdırmaya ilk addım"></label>' +
      field("Növ", '<select name="type">' + ui.options(ITC.ref.eventTypes, e.type || "telim") + "</select>") +
      field("Status", '<select name="status">' + ui.options(ITC.ref.eventStatus, e.status || "planlasdirilir") + "</select>") +
      field("Tarix", '<input name="date" type="date" required value="' + ui.attr(e.date || "") + '">') +
      field("Saat", '<input name="time" type="time" value="' + ui.attr(e.time || "") + '">') +
      field("Məkan", '<input name="place" value="' + ui.attr(e.place || "") + '" placeholder="Laboratoriya, zal...">') +
      field("Yer sayı", '<input name="capacity" type="number" min="1" value="' + ui.attr(e.capacity || 20) + '">') +
      "</div>" +
      '<div class="field"><span>Departamentlər</span><div class="check-grid">' +
      deptChecks(e.departments || [], "departments") + "</div><small>Heç biri seçilməsə, tədbir bütün klub üçün sayılır.</small></div>" +
      '<div class="field"><span>Təsvir</span><textarea name="description" rows="4" placeholder="Tədbirin məqsədi və formatı">' + ui.esc(e.description || "") + "</textarea></div>";

    ui.modal({
      title: isNew ? "Yeni tədbir" : "Tədbiri redaktə et",
      subtitle: isNew ? "Tədbir paneldə dərhal görünəcək." : e.title,
      body: body,
      submitLabel: isNew ? "Tədbir yarat" : "Yadda saxla",
      onSubmit: function (form) {
        var data = {
          title: form.elements.title.value.trim(),
          type: form.elements.type.value,
          status: form.elements.status.value,
          date: form.elements.date.value,
          time: form.elements.time.value,
          place: form.elements.place.value.trim(),
          capacity: Number(form.elements.capacity.value) || 0,
          departments: Array.prototype.map.call(
            form.querySelectorAll('input[name="departments"]:checked'),
            function (el) { return el.value; }
          ),
          description: form.elements.description.value.trim()
        };

        if (data.title.length < 4) { ui.toast("Tədbirin adı ən azı 4 simvol olmalıdır.", "error"); return false; }
        if (!data.date) { ui.toast("Tarix seçin.", "error"); return false; }

        if (isNew) {
          data.authorId = user.id;
          store.addEvent(data);
          ui.toast("Tədbir yaradıldı.", "ok");
        } else {
          store.updateEvent(existing.id, data);
          ui.toast("Tədbir yeniləndi.", "ok");
        }
        ctx.refresh();
        return true;
      }
    });
  }

  /* ============================================================
     Elanlar
     ============================================================ */
  var announcements = {
    title: "Elanlar",
    render: function () {
      var user = me();
      var all = store.all().announcements.filter(function (a) {
        return auth.canSeeAnnouncement(a, user);
      }).sort(function (a, b) {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });

      var html = pageHead("Elanlar", "Klub üzvlərinə ünvanlanmış daxili elanlar.",
        auth.can("announcements.create", user)
          ? '<button class="btn btn--primary" data-action="new-announcement">' + ui.icon("plus") + "Yeni elan</button>"
          : "");

      if (user.tier <= 2) {
        html += '<p class="hint-line hint-line--plain">' + ui.icon("shield") +
          " Rəhbərlik bütün elanları görür. Digər üzvlər yalnız öz tierinə və departamentinə uyğun elanları görür.</p>";
      }

      if (!all.length) {
        html += ui.empty("Elan yoxdur", "Sizə ünvanlanmış elan hələ yoxdur.");
      } else {
        html += '<div class="announce-list">' + all.map(function (a) {
          var canEdit = auth.can("announcements.edit", user);
          return '<article class="announce' + (a.pinned ? " is-pinned" : "") + '">' +
            '<div class="announce-head">' +
            "<div>" + (a.pinned ? '<span class="pin-mark">' + ui.icon("pin") + "Sabitlənmiş</span>" : "") +
            "<h2>" + ui.esc(a.title) + "</h2>" +
            '<div class="announce-meta">' + ui.esc(memberName(a.authorId)) + " · " + ui.rel(a.createdAt) +
            " · " + ui.esc(ui.audience(a)) + "</div></div>" +
            (canEdit ? '<div class="row-actions">' +
              '<button class="icon-btn" data-action="pin-announcement" data-id="' + a.id + '" aria-label="Sabitlə">' + ui.icon("pin") + "</button>" +
              '<button class="icon-btn" data-action="edit-announcement" data-id="' + a.id + '" aria-label="Redaktə et">' + ui.icon("edit") + "</button>" +
              '<button class="icon-btn icon-btn--danger" data-action="delete-announcement" data-id="' + a.id + '" aria-label="Sil">' + ui.icon("trash") + "</button>" +
              "</div>" : "") +
            "</div>" +
            '<div class="announce-body">' + ui.esc(a.body).replace(/\n/g, "<br>") + "</div>" +
            "</article>";
        }).join("") + "</div>";
      }

      return html;
    },
    mount: function (root) {
      ui.delegate(root, "click", "[data-action]", function (e, el) {
        var action = el.getAttribute("data-action");
        var id = el.getAttribute("data-id");
        if (action === "new-announcement") announcementModal(null);
        if (action === "edit-announcement") announcementModal(store.announcement(id));
        if (action === "pin-announcement") {
          var a = store.announcement(id);
          store.updateAnnouncement(id, { pinned: !a.pinned });
          ui.toast(a.pinned ? "Elan sabitlikdən çıxarıldı." : "Elan sabitləndi.", "ok");
          ctx.refresh();
        }
        if (action === "delete-announcement") {
          var item = store.announcement(id);
          ui.confirm({
            title: "Elanı sil",
            message: "\"" + item.title + "\" elanı həmişəlik silinəcək.",
            onConfirm: function () {
              store.removeAnnouncement(id);
              ui.toast("Elan silindi.", "ok");
              ctx.refresh();
            }
          });
        }
      });
    }
  };

  function announcementModal(existing) {
    var isNew = !existing;
    var a = existing || {};
    var body = field("Başlıq", '<input name="title" required value="' + ui.attr(a.title || "") + '" placeholder="Elanın başlığı">') +
      '<div class="field"><span>Mətn</span><textarea name="body" rows="6" required placeholder="Elanın məzmunu">' + ui.esc(a.body || "") + "</textarea></div>" +
      '<div class="field"><span>Kimə görünəcək — tierlər</span><div class="check-grid check-grid--tiers">' +
      tierChecks(a.tiers || []) + "</div><small>Heç biri seçilməsə, bütün tierlər görəcək.</small></div>" +
      '<div class="field"><span>Departamentlər</span><div class="check-grid">' +
      deptChecks(a.departments || [], "departments") + "</div><small>Heç biri seçilməsə, bütün departamentlər görəcək.</small></div>" +
      '<label class="check check--single"><input type="checkbox" name="pinned"' + (a.pinned ? " checked" : "") + "><span>Yuxarıda sabitlə</span></label>";

    ui.modal({
      title: isNew ? "Yeni elan" : "Elanı redaktə et",
      subtitle: isNew ? "Elan seçilmiş tier və departamentlərə göstəriləcək." : a.title,
      body: body,
      submitLabel: isNew ? "Elanı yayımla" : "Yadda saxla",
      onSubmit: function (form) {
        var data = {
          title: form.elements.title.value.trim(),
          body: form.elements.body.value.trim(),
          tiers: Array.prototype.map.call(form.querySelectorAll('input[name="tiers"]:checked'), function (el) { return Number(el.value); }),
          departments: Array.prototype.map.call(form.querySelectorAll('input[name="departments"]:checked'), function (el) { return el.value; }),
          pinned: form.elements.pinned.checked
        };
        if (data.title.length < 4) { ui.toast("Başlıq ən azı 4 simvol olmalıdır.", "error"); return false; }
        if (data.body.length < 10) { ui.toast("Elan mətni ən azı 10 simvol olmalıdır.", "error"); return false; }

        if (isNew) {
          data.authorId = me().id;
          store.addAnnouncement(data);
          ui.toast("Elan yayımlandı.", "ok");
        } else {
          store.updateAnnouncement(existing.id, data);
          ui.toast("Elan yeniləndi.", "ok");
        }
        ctx.refresh();
        return true;
      }
    });
  }

  /* ============================================================
     Mesajlar
     ============================================================ */
  var messages = {
    title: "Mesajlar",
    render: function () {
      var user = me();
      var convs = store.conversationsFor(user.id);
      var s = uiState.messages;

      if (!convs.some(function (c) { return c.id === s.selected; })) {
        s.selected = convs.length ? convs[0].id : null;
      }

      var html = pageHead("Mesajlar", "Klub üzvləri ilə birbaşa yazışma.",
        '<button class="btn btn--primary" data-action="new-conversation">' + ui.icon("plus") + "Yeni söhbət</button>");

      html += '<div class="msg-grid"><div class="conv-list">';
      if (!convs.length) {
        html += '<p class="panel-empty">Hələ söhbət yoxdur.</p>';
      } else {
        html += convs.map(function (c) {
          var other = member(c.participants.filter(function (p) { return p !== user.id; })[0]);
          var last = store.lastMessage(c);
          var unread = store.unreadIn(c, user.id);
          return '<button class="conv' + (c.id === s.selected ? " is-active" : "") + '" data-conv="' + c.id + '">' +
            ui.avatar(other) +
            '<span class="conv-main"><span class="conv-top"><b>' + ui.esc(other ? other.name : "Naməlum") + "</b>" +
            '<span class="conv-time">' + (last ? ui.rel(last.at) : "") + "</span></span>" +
            '<span class="conv-last">' + ui.esc(last ? last.body : "Söhbətə başlayın") + "</span></span>" +
            (unread ? '<span class="unread">' + unread + "</span>" : "") +
            "</button>";
        }).join("");
      }
      html += "</div>";

      html += '<div class="thread">' + thread(s.selected, user) + "</div></div>";
      return html;
    },
    mount: function (root) {
      var user = me();
      var s = uiState.messages;

      if (s.selected) store.markRead(s.selected, user.id);

      var activeUnread = root.querySelector(".conv.is-active .unread");
      if (activeUnread) activeUnread.remove();
      ctx.badges();

      ui.delegate(root, "click", "[data-conv]", function (e, el) {
        s.selected = el.getAttribute("data-conv");
        ctx.refresh();
      });

      ui.delegate(root, "click", "[data-action='new-conversation']", function () {
        var others = store.all().members.filter(function (m) {
          return m.id !== user.id && m.status === "aktiv";
        });
        ui.modal({
          title: "Yeni söhbət",
          subtitle: "Bir üzv seçin — yazışma dərhal açılacaq.",
          body: field("Üzv", '<select name="member" required><option value="">Seçin...</option>' +
            others.map(function (m) {
              return '<option value="' + m.id + '">' + ui.esc(m.name) + " · " + ui.esc(m.role) + "</option>";
            }).join("") + "</select>"),
          submitLabel: "Söhbətə başla",
          onSubmit: function (form) {
            var id = form.elements.member.value;
            if (!id) { ui.toast("Üzv seçin.", "error"); return false; }
            var conv = store.startConversation([user.id, id]);
            s.selected = conv.id;
            ctx.refresh();
            return true;
          }
        });
      });

      var form = root.querySelector("#message-form");
      if (form) {
        var textarea = form.querySelector("textarea");
        form.addEventListener("submit", function (e) {
          e.preventDefault();
          if (!textarea.value.trim()) return;
          store.sendMessage(s.selected, user.id, textarea.value);
          textarea.value = "";
          ctx.refresh();
        });
        textarea.addEventListener("keydown", function (e) {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            form.requestSubmit();
          }
        });
        textarea.focus({ preventScroll: true });
      }

      var body = root.querySelector(".thread-body");
      if (body) body.scrollTop = body.scrollHeight;
    }
  };

  function thread(convId, user) {
    var conv = convId ? store.conversation(convId) : null;
    if (!conv) {
      return ui.empty("Söhbət seçin", "Soldakı siyahıdan söhbət seçin və ya yeni söhbət başladın.");
    }

    var other = member(conv.participants.filter(function (p) { return p !== user.id; })[0]);
    var html = '<div class="thread-head">' + ui.avatar(other) +
      '<div><b>' + ui.esc(other ? other.name : "Naməlum") + "</b><span>" +
      ui.esc(other ? other.role : "") + (other && other.departments && other.departments.length
        ? " · " + ui.esc(other.departments.map(function (d) { return ITC.ref.departmentName(d); }).join(", ")) : "") +
      "</span></div></div>";

    html += '<div class="thread-body">';
    if (!conv.messages.length) {
      html += '<p class="thread-empty">Bu söhbətdə hələ mesaj yoxdur. Aşağıdan ilk mesajı yazın.</p>';
    } else {
      html += conv.messages.map(function (m) {
        var author = member(m.from);
        var mine = m.from === user.id;
        return '<div class="bubble' + (mine ? " bubble--mine" : "") + '">' +
          (mine ? "" : ui.avatar(author, "sm")) +
          '<div class="bubble-main"><div class="bubble-meta"><b>' + (mine ? "Siz" : ui.esc(author ? author.name : "Naməlum")) +
          "</b><span>" + ui.date(m.at) + ", " + ui.time(m.at) + "</span></div>" +
          '<p class="bubble-body">' + ui.esc(m.body).replace(/\n/g, "<br>") + "</p></div></div>";
      }).join("");
    }
    html += "</div>";

    html += '<form id="message-form" class="composer"><textarea name="message" rows="2" placeholder="Mesaj yaz... (Enter — göndər, Shift+Enter — yeni sətir)"></textarea>' +
      '<button class="btn btn--primary" type="submit" aria-label="Göndər">' + ui.icon("send") + "Göndər</button></form>";

    return html;
  }

  /* ============================================================
     Parametrlər
     ============================================================ */
  var settings = {
    title: "Parametrlər",
    render: function () {
      var user = me();
      var stats = store.stats();
      var configured = ITC.config && ITC.config.isConfigured && ITC.config.isConfigured();
      var isStaff = auth.can("inbox.view", user);

      var html = pageHead("Parametrlər", "Profil, məlumat qatı və giriş sistemi.");

      html += '<div class="settings-grid">';

      html += '<section class="panel"><div class="panel-head"><h2>Profil</h2></div>' +
        '<form id="profile-form" class="stack">' +
        field("Ad, soyad", '<input name="name" value="' + ui.attr(user.name) + '">') +
        field("E-poçt", '<input value="' + ui.attr(user.email) + '" disabled>', "E-poçt dəyişmək üçün rəhbərliyə müraciət edin.") +
        field("Telefon", '<input name="phone" value="' + ui.attr(user.phone || "") + '">') +
        '<p class="hint-line hint-line--plain">' + ui.icon("lock") +
          " Şifrə Supabase Authentication-da idarə olunur. Dəyişmək üçün rəhbərliyə müraciət edin." +
        "</p>" +
        '<button class="btn btn--primary" type="submit">' + ui.icon("check") + "Yadda saxla</button>" +
        "</form></section>";

      html += '<section class="panel"><div class="panel-head"><h2>Məlumat qatı</h2></div>' +
        '<dl class="detail-list detail-list--compact">' +
        "<div><dt>Rejim</dt><dd><span class=\"pill pill--" + (configured ? "green" : "amber") + "\"><i></i>" +
        (configured ? "Supabase · PostgreSQL" : "Supabase konfiqurasiyası gözləyir") + "</span></dd></div>" +
        "<div><dt>Üzvlər</dt><dd>" + stats.members + " qeyd</dd></div>" +
        "<div><dt>Müraciətlər</dt><dd>" + stats.applications + " qeyd</dd></div>" +
        "<div><dt>Tədbirlər</dt><dd>" + stats.events + " qeyd</dd></div>" +
        "<div><dt>Elanlar</dt><dd>" + stats.announcements + " qeyd</dd></div>" +
        "</dl>" +
        '<div class="btn-row">' +
        '<button class="btn btn--ghost btn--sm" data-action="export">' + ui.icon("download") + "JSON ixrac et</button>" +
        (isStaff ? '<button class="btn btn--ghost btn--sm" data-action="import">' + ui.icon("refresh") + "Sayt müraciətlərini gətir</button>" : "") +
        '<button class="btn btn--ghost btn--sm" data-action="pull-remote">' + ui.icon("refresh") + "Supabase-dən yenilə</button>" +
        "</div>" +
        '<p class="hint-line">' + ui.icon("lock") +
        " Məlumat Supabase PostgreSQL bazasında saxlanılır və Row Level Security ilə qorunur." +
        "</p>" +
        "</section>";

      html += '<section class="panel panel--wide"><div class="panel-head"><h2>Supabase bağlantısı</h2>' +
        '<span class="pill pill--' + (configured ? "green" : "amber") + '"><i></i>' +
        (configured ? "Aktiv" : "Konfiqurasiya gözləyir") + "</span></div>" +
        '<p class="muted">Authentication, cədvəllər və RLS üçün <code>app/js/config.js</code> faylında layihənin URL və anon açarını yazın. Sxem və təhlükəsizlik siyasətləri <code>supabase/schema.sql</code> faylındadır.</p>' +
        '<div class="code-block"><span>app/js/config.js</span><pre>window.ITC_CONFIG = {\n  SUPABASE_URL: "https://&lt;layihə&gt;.supabase.co",\n  SUPABASE_ANON_KEY: "&lt;anon-key&gt;"\n};</pre></div>' +
        '<p class="muted small">Service role açarı brauzerdə saxlanılmır. Yeni üzv hesabları <code>create-member</code> Edge Function vasitəsilə yaradılır.</p>' +
        "</section>";

      html += '<section class="panel panel--wide"><div class="panel-head"><h2>Tier və icazələr</h2></div>' +
        '<div class="perm-table">' +
        '<div class="perm-row perm-row--head"><span>Tier</span><span>Rollar</span><span>Panel imkanları</span></div>' +
        '<div class="perm-row"><span><b>T1</b> Ali rəhbərlik</span><span>Klubun sədri, kollec üzrə təmsilçi</span><span>Bütün bölmələr, üzv silmə, parametrlər</span></div>' +
        '<div class="perm-row"><span><b>T2</b> Rəhbərlik</span><span>Sədr müavini, baş katib, kurator</span><span>Üzvlər, müraciətlər, tədbirlər, elanlar</span></div>' +
        '<div class="perm-row"><span><b>T3</b> Koordinatorlar</span><span>Departament koordinatoru</span><span>Öz departamenti üzrə tədbirlər, müraciətlərə qeyd</span></div>' +
        '<div class="perm-row"><span><b>T4</b> Üzvlər</span><span>Üzv</span><span>Elanlar, tədbirlər, mesajlar, üzv kataloqu</span></div>' +
        "</div></section>";

      html += '<section class="panel"><div class="panel-head"><h2>Hesab</h2></div>' +
        '<p class="muted">' + ui.esc(user.name) + " · " + ui.esc(user.role) + "</p>" +
        '<div class="btn-row"><button class="btn btn--ghost btn--sm" data-action="logout">' + ui.icon("logout") + "Hesabdan çıx</button></div>" +
        "</section>";

      html += "</div>";
      return html;
    },
    mount: function (root) {
      var user = me();
      var isStaff = auth.can("inbox.view", user);

      var profile = root.querySelector("#profile-form");
      if (profile) {
        profile.addEventListener("submit", function (e) {
          e.preventDefault();
          var data = {
            name: profile.elements.name.value.trim(),
            phone: profile.elements.phone.value.trim()
          };
          if (data.name.length < 3) { ui.toast("Ad ən azı 3 simvol olmalıdır.", "error"); return; }
          store.updateMember(user.id, data);
          ui.toast("Profil yeniləndi.", "ok");
          ctx.refresh();
        });
      }

      ui.delegate(root, "click", "[data-action]", function (e, el) {
        var action = el.getAttribute("data-action");

        if (action === "export") {
          ui.download("itclub-melumat-" + new Date().toISOString().slice(0, 10) + ".json", store.exportJSON());
          ui.toast("JSON faylı yükləndi.", "ok");
        }

        if (action === "import") {
          if (!isStaff) { ui.toast("Sayt müraciətlərini yalnız rəhbərlik görə bilər.", "error"); return; }
          var added = store.importSiteApplications();
          ui.toast(added ? added + " müraciət gətirildi." : "Yeni müraciət yoxdur.", added ? "ok" : "");
          ctx.refresh();
        }

        if (action === "pull-remote") {
          if (!ITC.backend || !ITC.backend.isEnabled()) {
            ui.toast("Supabase aktiv deyil. Konfiqurasiyanı yoxlayın.", "error");
            return;
          }
          el.disabled = true;
          ITC.backend.pull().then(function (result) {
            el.disabled = false;
            if (!result.ok) { ui.toast(result.error || "Supabase oxunmadı.", "error"); return; }
            store.hydrate(result.data);
            ui.toast("Supabase məlumatı yeniləndi.", "ok");
            ctx.refresh();
          }).catch(function (err) {
            el.disabled = false;
            ui.toast((err && err.message) || "Supabase oxunmadı.", "error");
          });
        }

        if (action === "logout") {
          Promise.resolve(auth.logout()).then(function () {
            window.location.hash = "";
            ctx.navigate("login");
          });
        }
      });
    }
  };

  return {
    init: function (context) { ctx = context; },
    state: uiState,
    dashboard: dashboard,
    members: members,
    inbox: inbox,
    events: events,
    announcements: announcements,
    messages: messages,
    settings: settings
  };
})();
