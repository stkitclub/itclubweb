/* IT CLUB paneli — Firebase adapteri
   Firestore: members, applications, events, announcements, conversations
   Auth: e-poçt + şifrə (Email/Password provider)

   Bu fayl yalnız config.js-də Firebase layihəsi doldurulduqda aktivləşir.
   Təhlükəsizlik qaydaları: app/firebase/firestore.rules */
window.ITC = window.ITC || {};

ITC.firebase = (function () {
  "use strict";

  var COLLECTIONS = ["members", "applications", "events", "announcements", "conversations"];

  var app = null;
  var db = null;
  var auth = null;
  var enabled = false;
  var lastError = null;

  var baseline = null;
  var generation = 0;
  var saveTimer = null;
  var saving = false;
  var saveAgain = false;

  function clone(value) {
    return JSON.parse(JSON.stringify(value || {}));
  }

  function init() {
    if (!ITC.config || !ITC.config.isConfigured()) return false;
    if (!window.firebase || !window.firebase.initializeApp) {
      lastError = "Firebase JS kitabxanası yüklənmədi. İnternet bağlantısını yoxlayın.";
      return false;
    }

    try {
      app = window.firebase.apps && window.firebase.apps.length
        ? window.firebase.app()
        : window.firebase.initializeApp(ITC.config.firebaseConfig());
      db = window.firebase.firestore();
      auth = window.firebase.auth();
      enabled = true;
      lastError = null;
      if (!baseline) baseline = normalize({});
      return true;
    } catch (err) {
      lastError = err.message || "Firebase başladılmadı.";
      return false;
    }
  }

  /* Şifrə heç vaxt Firestore-a yazılmır. */
  function clean(item) {
    var copy = clone(item);
    delete copy.password;
    return copy;
  }

  function normalize(data) {
    var out = { version: 1 };
    COLLECTIONS.forEach(function (name) {
      out[name] = data && Array.isArray(data[name]) ? data[name] : [];
    });
    return out;
  }

  function setBaseline(data) {
    baseline = clone(normalize(data));
    generation += 1;
    /* Hydrate zamanı gözləyən köhnə yazma planını ləğv et. */
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
  }

  /* Firestore-dan yalnız istifadəçinin görməyə hüququ olan məlumatı çəkir. */
  async function pull() {
    if (!enabled) {
      return { ok: false, error: lastError || "Firebase konfiqurasiya olunmayıb." };
    }

    var user = auth.currentUser;
    if (!user) return { ok: false, error: "Firestore oxumaq üçün giriş tələb olunur." };

    try {
      var ownSnap = await db.collection("members").doc(user.uid).get();
      var own = ownSnap.exists ? ownSnap.data() : null;
      var tier = own && own.tier ? Number(own.tier) : 0;
      var canReadInbox = tier >= 1 && tier <= 3;

      var jobs = [
        { name: "members", promise: db.collection("members").get() },
        { name: "applications", promise: canReadInbox ? db.collection("applications").get() : Promise.resolve(null) },
        { name: "events", promise: db.collection("events").get() },
        { name: "announcements", promise: db.collection("announcements").get() },
        {
          name: "conversations",
          promise: db.collection("conversations")
            .where("participants", "array-contains", user.uid)
            .get()
        }
      ];

      var snapshots = await Promise.all(jobs.map(function (job) { return job.promise; }));
      var data = {};

      jobs.forEach(function (job, index) {
        var snapshot = snapshots[index];
        data[job.name] = snapshot
          ? snapshot.docs.map(function (doc) {
            return Object.assign({ id: doc.id }, doc.data());
          })
          : [];
      });

      return { ok: true, data: normalize(data) };
    } catch (err) {
      lastError = err.message;
      return { ok: false, error: err.message };
    }
  }

  /* Yalnız dəyişmiş sənədləri yazır. */
  function diff(state) {
    var source = baseline || normalize({});
    var out = {};

    COLLECTIONS.forEach(function (name) {
      var previous = source[name] || [];
      var next = state[name] || [];
      var previousMap = {};
      var nextMap = {};
      var upserts = [];
      var deletes = [];

      previous.forEach(function (item) {
        if (item && item.id) previousMap[item.id] = item;
      });
      next.forEach(function (item) {
        if (item && item.id) nextMap[item.id] = item;
      });

      next.forEach(function (item) {
        if (!item || !item.id) return;
        var before = previousMap[item.id];
        if (!before || JSON.stringify(clean(before)) !== JSON.stringify(clean(item))) {
          upserts.push(item);
        }
      });

      previous.forEach(function (item) {
        if (item && item.id && !nextMap[item.id]) deletes.push(item.id);
      });

      out[name] = { upserts: upserts, deletes: deletes };
    });

    return out;
  }

  async function writeState(state) {
    if (!enabled) {
      return { ok: false, error: lastError || "Firebase konfiqurasiya olunmayıb." };
    }

    var snapshot = clone(state);
    var changes = diff(snapshot);
    var nextBaseline = clone(normalize(snapshot));
    var activeGeneration = generation;
    var errors = [];

    for (var i = 0; i < COLLECTIONS.length; i += 1) {
      var name = COLLECTIONS[i];
      var change = changes[name];

      if (!change.upserts.length && !change.deletes.length) continue;

      try {
        var batch = db.batch();
        change.upserts.forEach(function (item) {
          batch.set(db.collection(name).doc(item.id), clean(item));
        });
        change.deletes.forEach(function (id) {
          batch.delete(db.collection(name).doc(id));
        });
        await batch.commit();
        if (baseline && activeGeneration === generation) baseline[name] = nextBaseline[name];
      } catch (err) {
        errors.push(name + ": " + (err.message || "yazma alınmadı"));
      }
    }

    if (errors.length) {
      lastError = errors.join("; ");
      return { ok: false, error: lastError };
    }

    if (activeGeneration === generation) baseline = nextBaseline;
    return { ok: true };
  }

  /* Dəyişiklikləri 700 ms gecikmə ilə bir dəfə yazır. */
  function queueSave(state) {
    if (!enabled) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      flush(state);
    }, 700);
  }

  function flush(state) {
    if (!enabled) {
      return Promise.resolve({ ok: false, error: lastError || "Firebase konfiqurasiya olunmayıb." });
    }

    if (saving) {
      saveAgain = true;
      return Promise.resolve({ ok: true, queued: true });
    }

    saving = true;
    return writeState(state).then(function (result) {
      saving = false;
      if (saveAgain) {
        saveAgain = false;
        queueSave(state);
      }
      return result;
    }).catch(function (err) {
      saving = false;
      lastError = err.message || "Firestore yazma xətası.";
      return { ok: false, error: lastError };
    });
  }

  function waitForUser() {
    if (!enabled) return Promise.resolve(null);

    return new Promise(function (resolve) {
      var settled = false;
      var unsubscribe = auth.onAuthStateChanged(function (user) {
        if (settled) return;
        settled = true;
        unsubscribe();
        resolve(user || null);
      }, function () {
        if (settled) return;
        settled = true;
        unsubscribe();
        resolve(null);
      });
    });
  }

  function signIn(email, password) {
    if (!enabled) return Promise.reject(new Error("Firebase konfiqurasiya olunmayıb."));
    return auth.signInWithEmailAndPassword(String(email || "").trim(), String(password || ""));
  }

  function signOut() {
    if (!enabled) return Promise.resolve();
    return auth.signOut();
  }

  /* Panelin özü Firebase Auth istifadəçisi yaradır. Əsas admin sessiyası pozulmur:
     yaratma əməliyyatı ayrı (secondary) Firebase tətbiqi üzərində aparılır. */
  async function createAuthUser(email, password) {
    if (!enabled) {
      return { ok: false, error: lastError || "Firebase konfiqurasiya olunmayıb." };
    }

    var name = "itc-create-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6);
    var secondary = null;

    try {
      secondary = window.firebase.initializeApp(ITC.config.firebaseConfig(), name);
      var credential = await secondary.auth().createUserWithEmailAndPassword(
        String(email || "").trim(),
        String(password || "")
      );
      var uid = credential.user.uid;
      await secondary.auth().signOut();
      return { ok: true, uid: uid };
    } catch (err) {
      var code = err && err.code ? err.code : "";

      if (code.indexOf("email-already-in-use") !== -1) {
        return {
          ok: false,
          code: code,
          error: "Bu e-poçt Firebase Authentication-da artıq mövcuddur. Mövcud hesabla davam edin və ya başqa e-poçt yazın."
        };
      }
      if (code.indexOf("weak-password") !== -1) {
        return { ok: false, code: code, error: "Şifrə ən azı 6 simvol olmalıdır." };
      }
      if (code.indexOf("operation-not-allowed") !== -1) {
        return { ok: false, code: code, error: "Firebase layihəsində Email/Password giriş üsulu aktiv deyil." };
      }
      if (code.indexOf("invalid-email") !== -1) {
        return { ok: false, code: code, error: "E-poçt ünvanı düzgün deyil." };
      }

      return { ok: false, code: code, error: (err && err.message) || "Firebase hesabı yaradılmadı." };
    } finally {
      if (secondary) {
        try { await secondary.delete(); } catch (err) { /* səssiz */ }
      }
    }
  }

  return {
    init: init,
    pull: pull,
    flush: flush,
    queueSave: queueSave,
    setBaseline: setBaseline,
    createAuthUser: createAuthUser,
    waitForUser: waitForUser,
    signIn: signIn,
    signOut: signOut,
    isEnabled: function () { return enabled; },
    error: function () { return lastError; },
    currentUser: function () { return auth ? auth.currentUser : null; },
    db: function () { return db; }
  };
})();
