/* IT CLUB paneli — giriş və icazələr */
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

  function remoteMode() {
    return !!(ITC.config && ITC.config.useFirebase && ITC.config.useFirebase());
  }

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

  function localLogin(email, password) {
    var member = ITC.store.memberByEmail(email);
    if (!member) {
      return { ok: false, error: "Bu e-poçt ilə üzv tapılmadı. Demo hesablardan birini seçin." };
    }
    if (member.status === "deaktiv") {
      return { ok: false, error: "Bu hesab deaktivdir. Klub rəhbərliyi ilə əlaqə saxlayın." };
    }
    if (String(member.password || "") !== String(password || "")) {
      return { ok: false, error: "Şifrə yanlışdır." };
    }
    ITC.store.setSession(member.id);
    if (member.tier <= 3) ITC.store.importSiteApplications();
    return { ok: true, member: member };
  }

  function mapAuthError(err) {
    var code = (err && (err.code || err.errorCode)) ? String(err.code || err.errorCode) : "";
    var message = err && err.message ? String(err.message) : "";

    if (code.indexOf("invalid-credential") !== -1 || code.indexOf("wrong-password") !== -1 ||
        code.indexOf("user-not-found") !== -1 || code.indexOf("invalid-login") !== -1) {
      return "E-poçt və ya şifrə yanlışdır.";
    }
    if (code.indexOf("permission-denied-on-the-service") !== -1 ||
        code.indexOf("permission-denied") !== -1 ||
        message.indexOf("Permission denied on the service") !== -1) {
      return "Firebase Authentication xidməti bu layihədə əlçatan deyil (403, ACCESS_DENIED). " +
        "Bu, adətən layihənin dayandırılması/silinməsi, Identity Toolkit API-nin söndürülməsi " +
        "və ya API açarı məhdudiyyəti deməkdir. Firebase Console → Authentication bölməsini və " +
        "Google Cloud Console → APIs & Services → Credentials açarını yoxlayın. " +
        "Xidmət bərpa olunana qədər aşağıdakı “Demo rejimində aç” düyməsindən istifadə edə bilərsiniz.";
    }
    if (code.indexOf("configuration-not-found") !== -1) {
      return "Firebase Authentication bu layihədə hələ qurulmayıb (CONFIGURATION_NOT_FOUND). " +
        "Firebase Console → Authentication bölməsini açıb “Get started” edin və " +
        "Sign-in method → Email/Password girişini aktivləşdirin.";
    }
    if (code.indexOf("invalid-api-key") !== -1 || code.indexOf("api-key-not-valid") !== -1) {
      return "Firebase konfiqurasiyası düzgün deyil. API açarını, layihə ID-sini və app ID-ni yoxlayın.";
    }
    if (code.indexOf("unauthorized-domain") !== -1) {
      return "Bu domen Firebase Authentication üçün icazəli deyil. Firebase Console → " +
        "Authentication → Settings → Authorized domains bölməsinə domeni əlavə edin.";
    }
    if (code.indexOf("app-not-authorized") !== -1) {
      return "Bu tətbiq Firebase layihəsi üçün icazəli deyil. Firebase Console-da Web app " +
        "konfiqurasiyasını yoxlayın.";
    }
    if (code.indexOf("operation-not-allowed") !== -1 ||
        code.indexOf("admin-restricted-operation") !== -1) {
      return "Firebase layihəsində Email/Password girişi aktiv deyil. " +
        "Firebase Console → Authentication → Sign-in method bölməsindən aktivləşdirin.";
    }
    if (code.indexOf("too-many-requests") !== -1) {
      return "Çox sayda cəhddən sonra hesab müvəqqəti bağlanıb. Bir az sonra yenidən yoxlayın.";
    }
    if (code.indexOf("user-disabled") !== -1) {
      return "Bu Firebase hesabı söndürülüb. Rəhbərliklə əlaqə saxlayın.";
    }
    if (code.indexOf("network-request-failed") !== -1) {
      return "Şəbəkə bağlantısı yoxdur. İnterneti yoxlayın.";
    }
    if (code.indexOf("quota-exceeded") !== -1) {
      return "Firebase sorğu limiti aşılıb. Bir az sonra yenidən cəhd edin.";
    }
    if (code.indexOf("internal-error") !== -1) {
      return "Firebase daxili xətası. Bir az sonra yenidən cəhd edin.";
    }
    return message || "Giriş alınmadı.";
  }

  async function prepareSession(user, data) {
    ITC.store.hydrate(data);

    var member = ITC.store.member(user.uid);

    /* İlk quraşdırma: Firestore-da heç bir profil yoxdursa, ilk Firebase Auth
       istifadəçisi T1 (ali rəhbərlik) profili ilə başlayır. */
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
        note: "Firebase Auth ilə ilk giriş zamanı avtomatik yaradıldı."
      });
      var firstSave = await ITC.firebase.flush(ITC.store.all());
      if (!firstSave.ok) {
        ITC.store.removeMember(member.id);
        await ITC.firebase.signOut();
        return {
          ok: false,
          error: "İlk T1 profili Firestore-a yazılmadı: " +
            (firstSave.error || "naməlum xəta") +
            " Firestore qaydalarını (app/firebase/firestore.rules) publish edin."
        };
      }

      /* Profil yaranandan sonra müraciətləri də oxumaq üçün yenidən çək. */
      var refreshed = await ITC.firebase.pull();
      if (refreshed.ok) {
        ITC.store.hydrate(refreshed.data);
        member = ITC.store.member(user.uid) || member;
      }
    }

    if (!member) {
      await ITC.firebase.signOut();
      return {
        ok: false,
        error: "Bu hesab üçün klub profili tapılmadı. Rəhbərlik üzv profilini panelə əlavə etməlidir."
      };
    }

    if (member.status === "deaktiv") {
      await ITC.firebase.signOut();
      return {
        ok: false,
        error: "Bu hesab deaktivdir. Klub rəhbərliyi ilə əlaqə saxlayın."
      };
    }

    if (member.tier <= 3) {
      var added = ITC.store.importSiteApplications();
      if (added) await ITC.firebase.flush(ITC.store.all());
    }
    ITC.store.setSession(member.id);
    return { ok: true, member: member };
  }

  async function remoteLogin(email, password) {
    try {
      var credential = await ITC.firebase.signIn(email, password);
      var pulled = await ITC.firebase.pull();
      if (!pulled.ok) {
        await ITC.firebase.signOut();
        return { ok: false, error: pulled.error };
      }
      return await prepareSession(credential.user, pulled.data);
    } catch (err) {
      return { ok: false, error: mapAuthError(err) };
    }
  }

  function login(email, password) {
    if (remoteMode()) {
      if (!ITC.firebase || !ITC.firebase.isEnabled()) {
        return Promise.resolve({ ok: false, error: "Firebase başladılmadı. Konfiqurasiyanı yoxlayın." });
      }
      return remoteLogin(email, password);
    }
    return Promise.resolve(localLogin(email, password));
  }

  async function restore() {
    if (!remoteMode()) {
      return { ok: !!current() };
    }
    if (!ITC.firebase || !ITC.firebase.isEnabled()) {
      return { ok: false, error: ITC.firebase ? ITC.firebase.error() : "Firebase başladılmadı." };
    }

    var user = await ITC.firebase.waitForUser();
    if (!user) return { ok: false };

    var pulled = await ITC.firebase.pull();
    if (!pulled.ok) return { ok: false, error: pulled.error };

    return prepareSession(user, pulled.data);
  }

  function logout() {
    ITC.store.setSession(null);
    if (remoteMode() && ITC.firebase) {
      return ITC.firebase.signOut();
    }
    return Promise.resolve();
  }

  function resetPassword(email) {
    var value = String(email || "").trim();
    if (!value || value.indexOf("@") < 1) {
      return Promise.resolve({ ok: false, error: "Əvvəlcə düzgün e-poçt ünvanı yazın." });
    }
    if (!remoteMode()) {
      return Promise.resolve({
        ok: false,
        error: "Demo rejimində şifrə sıfırlama yoxdur. Demo hesabların şifrəsi: demo1234."
      });
    }
    if (!ITC.firebase || !ITC.firebase.isEnabled()) {
      return Promise.resolve({ ok: false, error: "Firebase başladılmadı. Konfiqurasiyanı yoxlayın." });
    }
    return ITC.firebase.sendPasswordReset(value).then(function () {
      return {
        ok: true,
        message: "Şifrə sıfırlama linki " + value + " ünvanına göndərildi. Poçtunuzu yoxlayın."
      };
    }).catch(function (err) {
      return { ok: false, error: mapAuthError(err) };
    });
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
    resetPassword: resetPassword,
    can: can,
    canEditEvent: canEditEvent,
    canSeeAnnouncement: canSeeAnnouncement,
    isSelf: isSelf,
    mapAuthError: mapAuthError
  };
})();
