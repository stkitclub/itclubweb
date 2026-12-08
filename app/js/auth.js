/* IT CLUB paneli — giriş və icazələr (Supabase Authentication) */
window.ITC = window.ITC || {};

ITC.auth = (function () {
  "use strict";

  var MATRIX = {
    1: ["*"],
    2: [
      "members.view", "members.create", "members.edit",
      "inbox.view", "inbox.decide", "inbox.assign", "inbox.note",
      "events.view", "events.create", "events.edit", "events.delete",
      "announcements.view", "announcements.create", "announcements.edit", "announcements.delete",
      "messages.use", "settings.view"
    ],
    3: [
      "members.view",
      "inbox.view", "inbox.assign", "inbox.note",
      "events.view", "events.create", "events.edit",
      "announcements.view",
      "messages.use", "settings.view"
    ],
    4: [
      "members.view", "events.view", "announcements.view",
      "messages.use", "settings.view"
    ]
  };

  function current() {
    var session = ITC.store.session();
    if (!session || !session.memberId) return null;
    var member = ITC.store.member(session.memberId);
    if (!member || member.status === "deaktiv") {
      ITC.store.setSession(null);
      return null;
    }
    member.tier = Number(member.tier) || 4;
    return member;
  }

  function mapAuthError(err) {
    var code = (err && (err.code || err.errorCode)) ? String(err.code || err.errorCode) : "";
    var message = err && err.message ? String(err.message) : "";
    var lower = message.toLowerCase();

    if (code.indexOf("invalid_credentials") !== -1 ||
        lower.indexOf("invalid login credentials") !== -1 ||
        lower.indexOf("invalid email or password") !== -1) {
      return "E-poçt və ya şifrə yanlışdır.";
    }
    if (code.indexOf("email_not_confirmed") !== -1 || lower.indexOf("email not confirmed") !== -1) {
      return "E-poçt təsdiqlənməyib. Supabase Dashboard → Authentication → Users " +
        "bölməsindən istifadəçini təsdiqləyin.";
    }
    if (code.indexOf("invalid_api_key") !== -1 ||
        lower.indexOf("invalid api key") !== -1 ||
        lower.indexOf("no api key") !== -1) {
      return "Supabase konfiqurasiyası düzgün deyil. app/js/config.js faylındakı " +
        "SUPABASE_URL və SUPABASE_ANON_KEY dəyərlərini yoxlayın.";
    }
    if (lower.indexOf("signups not allowed") !== -1 || lower.indexOf("signup is disabled") !== -1) {
      return "Supabase layihəsində yeni qeydiyyat söndürülüb. Üzv hesabını rəhbərlik yaratmalıdır.";
    }
    if (code.indexOf("user_not_found") !== -1 || lower.indexOf("user not found") !== -1) {
      return "Bu e-poçt ilə istifadəçi tapılmadı.";
    }
    if (lower.indexOf("user is banned") !== -1 || lower.indexOf("user banned") !== -1) {
      return "Bu hesab bloklanıb. Rəhbərliklə əlaqə saxlayın.";
    }
    if (lower.indexOf("rate limit") !== -1 ||
        lower.indexOf("too many requests") !== -1 ||
        code.indexOf("over_request_rate_limit") !== -1 ||
        code.indexOf("over_email_send_rate_limit") !== -1) {
      return "Çox sayda cəhddən sonra müvəqqəti limit tətbiq olunub. Bir az sonra yenidən yoxlayın.";
    }
    if (lower.indexOf("failed to fetch") !== -1 || lower.indexOf("network") !== -1) {
      return "Supabase-ə qoşulmaq mümkün olmadı. İnterneti və layihənin aktiv olduğunu yoxlayın.";
    }
    if (code === "session_not_found" || lower.indexOf("session missing") !== -1) {
      return "Sessiya tapılmadı. Yenidən daxil olun.";
    }
    return message || "Giriş alınmadı.";
  }

  async function prepareSession(user, data) {
    ITC.store.hydrate(data);

    var member = ITC.store.member(user.uid);

    /* İlk quraşdırma: members cədvəlində heç bir profil yoxdursa, ilk Supabase
       Auth istifadəçisi T1 (ali rəhbərlik) profili ilə başlayır. */
    if (!member && (!data.members || data.members.length === 0)) {
      member = ITC.store.addMember({
        id: user.uid,
        name: user.displayName || String(user.email).split("@")[0],
        email: user.email,
        tier: 1,
        role: "Klubun sədri",
        status: "aktiv",
        departments: [],
        joinedAt: new Date().toISOString().slice(0, 10),
        note: "Supabase Auth ilə ilk giriş zamanı avtomatik yaradıldı."
      });
      var firstSave = await ITC.backend.flush(ITC.store.all());
      if (!firstSave.ok) {
        ITC.store.removeMember(member.id);
        await ITC.backend.signOut();
        return {
          ok: false,
          error: "Bu hesab üçün klub profili yaradıla bilmədi. İlk T1 profili " +
            "artıq başqa hesabla yaradılıbsa, rəhbərlik üzv profilini panelə " +
            "əlavə etməlidir. (" + (firstSave.error || "naməlum xəta") + ")"
        };
      }

      /* Profil yaranandan sonra müraciətləri də oxumaq üçün yenidən çək. */
      var refreshed = await ITC.backend.pull();
      if (refreshed.ok) {
        ITC.store.hydrate(refreshed.data);
        member = ITC.store.member(user.uid) || member;
      }
    }

    if (!member) {
      await ITC.backend.signOut();
      return {
        ok: false,
        error: "Bu hesab üçün klub profili tapılmadı. Rəhbərlik üzv profilini panelə əlavə etməlidir."
      };
    }

    if (member.status === "deaktiv") {
      await ITC.backend.signOut();
      return {
        ok: false,
        error: "Bu hesab deaktivdir. Klub rəhbərliyi ilə əlaqə saxlayın."
      };
    }

    if (member.tier <= 3) {
      var added = ITC.store.importSiteApplications();
      if (added) await ITC.backend.flush(ITC.store.all());
    }
    ITC.store.setSession(member.id);
    return { ok: true, member: member };
  }

  async function remoteLogin(email, password) {
    try {
      var credential = await ITC.backend.signIn(email, password);
      var pulled = await ITC.backend.pull();
      if (!pulled.ok) {
        await ITC.backend.signOut();
        return { ok: false, error: pulled.error };
      }
      return await prepareSession(credential.user, pulled.data);
    } catch (err) {
      return { ok: false, error: mapAuthError(err) };
    }
  }

  function login(email, password) {
    if (!ITC.backend || !ITC.backend.isEnabled()) {
      return Promise.resolve({
        ok: false,
        error: "Supabase başladılmadı. app/js/config.js konfiqurasiyasını yoxlayın."
      });
    }
    return remoteLogin(email, password);
  }

  async function restore() {
    if (!ITC.backend || !ITC.backend.isEnabled()) {
      return { ok: false, error: ITC.backend ? ITC.backend.error() : "Supabase başladılmadı." };
    }

    var user = await ITC.backend.waitForUser();
    if (!user) return { ok: false };

    var pulled = await ITC.backend.pull();
    if (!pulled.ok) return { ok: false, error: pulled.error };

    return prepareSession(user, pulled.data);
  }

  function logout() {
    ITC.store.setSession(null);
    if (ITC.backend && ITC.backend.isEnabled()) {
      return ITC.backend.signOut().catch(function () { /* səssiz */ });
    }
    return Promise.resolve();
  }

  function can(action, member) {
    var user = member || current();
    if (!user) return false;
    var allowed = MATRIX[user.tier] || MATRIX[4];
    if (allowed.indexOf("*") !== -1) return true;
    if (action === "members.delete" || action === "settings.manage" || action === "inbox.delete") {
      return false;
    }
    return allowed.indexOf(action) !== -1;
  }

  function canEditEvent(event, member) {
    var user = member || current();
    if (!user || !event) return false;
    if (can("events.edit", user)) {
      if (user.tier <= 2) return true;
      if (event.authorId === user.id) return true;
      var depts = event.departments || [];
      return depts.some(function (d) { return (user.departments || []).indexOf(d) !== -1; });
    }
    return false;
  }

  function canSeeAnnouncement(item, member) {
    var user = member || current();
    if (!user || !item) return false;
    if (user.tier <= 2) return true;

    var tiers = item.tiers || [];
    if (tiers.length && tiers.indexOf(user.tier) === -1) return false;

    var depts = item.departments || [];
    if (depts.length) {
      var mine = user.departments || [];
      if (!mine.length) return false;
      return depts.some(function (d) { return mine.indexOf(d) !== -1; });
    }
    return true;
  }

  function isSelf(member) {
    var user = current();
    return !!user && !!member && user.id === member.id;
  }

  return {
    current: current,
    login: login,
    restore: restore,
    logout: logout,
    can: can,
    canEditEvent: canEditEvent,
    canSeeAnnouncement: canSeeAnnouncement,
    isSelf: isSelf,
    mapAuthError: mapAuthError
  };
})();
