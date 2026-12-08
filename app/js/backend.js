/* IT CLUB paneli — Supabase adapteri
   Cədvəllər: members, applications, events, announcements, conversations
   Auth: e-poçt + şifrə (Supabase Authentication)

   Hər cədvəldə `id` (text) və `data` (jsonb) sütunu var. Tətbiq qeydi
   olduğu kimi `data` daxilində saxlayır; icazələr Row Level Security ilə
   idarə olunur. Sxem və siyasətlər: supabase/schema.sql */
window.ITC = window.ITC || {};

ITC.backend = (function () {
  "use strict";

  var COLLECTIONS = ["members", "applications", "events", "announcements", "conversations"];

  var client = null;
  var enabled = false;
  var lastError = null;
  var cachedUser = null;

  var baseline = null;
  var generation = 0;
  var saveTimer = null;
  var saving = false;
  var saveAgain = false;
  var pendingSave = false;

  var errorListeners = [];
  var lastNotified = "";

  /* Supabase cavab vermədikdə girişin əbədi gözləməsinin qarşısını alır. */
  var REQUEST_TIMEOUT = 15000;

  function withTimeout(promise, ms, message) {
    return Promise.race([
      promise,
      new Promise(function (resolve, reject) {
        window.setTimeout(function () {
          reject({ code: "deadline-exceeded", message: message });
        }, ms);
      })
    ]);
  }

  function notifyError(message) {
    if (!message || message === lastNotified) return;
    lastNotified = message;
    errorListeners.forEach(function (fn) {
      try { fn(message); } catch (err) { /* səssiz */ }
    });
  }

  function onError(fn) {
    if (typeof fn !== "function") return function () {};
    errorListeners.push(fn);
    return function () {
      errorListeners = errorListeners.filter(function (item) { return item !== fn; });
    };
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value || {}));
  }

  function normalizeUser(user) {
    if (!user) return null;
    var meta = user.user_metadata || {};
    return {
      uid: user.id,
      id: user.id,
      email: user.email || "",
      displayName: meta.name || meta.full_name || ""
    };
  }

  /* Supabase / PostgREST xətalarını istifadəçi üçün anlaşılan mesaja çevirir. */
  function describeError(err) {
    var code = err && err.code ? String(err.code) : "";
    var message = err && err.message ? String(err.message) : "";

    if (code === "42501" || /row-level security|permission denied/i.test(message)) {
      return "Supabase icazəsi yoxdur (RLS). supabase/schema.sql faylındakı " +
        "cədvəl və siyasətlərin Supabase SQL Editor-da tətbiq edildiyini yoxlayın.";
    }
    if (code === "42P01" || /relation .* does not exist|Could not find the table|schema cache/i.test(message)) {
      return "Supabase cədvəlləri tapılmadı. supabase/schema.sql faylını " +
        "Supabase Dashboard → SQL Editor bölməsində işə salın (⚠️ bu fayl hər şeyi, " +
        "o cümlədən Auth hesablarını sıfırlayır).";
    }
    if (code === "PGRST301" || /JWT expired|invalid claim|token is expired/i.test(message)) {
      return "Supabase sessiyası bitib. Yenidən daxil olun.";
    }
    if (code === "23505" || /duplicate key/i.test(message)) {
      return "Bu ID ilə qeyd artıq mövcuddur.";
    }
    if (code === "23503" || /foreign key/i.test(message)) {
      return "Əlaqəli qeyd tapılmadı (foreign key xətası).";
    }
    if (/paused/i.test(message)) {
      return "Supabase layihəsi dayandırılıb (paused). Supabase Dashboard-da " +
        "layihəni bərpa edin və bir az sonra yenidən cəhd edin.";
    }
    if (/Failed to fetch|NetworkError|fetch failed|network error/i.test(message)) {
      return "Supabase-ə qoşulmaq mümkün olmadı. İnterneti və layihənin aktiv " +
        "olduğunu yoxlayın.";
    }
    if (code.indexOf("deadline-exceeded") !== -1) {
      return "Supabase cavab vermədi (" + Math.round(REQUEST_TIMEOUT / 1000) + " saniyə gözləmə bitdi). " +
        "Layihənin dayandırılmadığını (paused), cədvəllərin yaradıldığını və " +
        "internet bağlantısını yoxlayın.";
    }
    return message || "Supabase əməliyyatı alınmadı.";
  }

  function init() {
    if (!ITC.config || !ITC.config.isConfigured()) {
      lastError = "Supabase konfiqurasiyası doldurulmayıb. app/js/config.js faylına " +
        "SUPABASE_URL və SUPABASE_ANON_KEY dəyərlərini yazın.";
      return false;
    }
    if (!window.supabase || !window.supabase.createClient) {
      lastError = "Supabase JS kitabxanası yüklənmədi. İnternet bağlantısını yoxlayın.";
      return false;
    }

    try {
      var cfg = ITC.config.supabaseConfig();
      client = window.supabase.createClient(cfg.url, cfg.anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false
        }
      });
      client.auth.onAuthStateChange(function (event, session) {
        cachedUser = session ? normalizeUser(session.user) : null;
      });
      enabled = true;
      lastError = null;
      if (!baseline) baseline = normalize({});
      return true;
    } catch (err) {
      lastError = (err && err.message) || "Supabase başladılmadı.";
      return false;
    }
  }

  /* Şifrə heç vaxt bazaya yazılmır. */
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

  function rowsToItems(rows) {
    return (rows || []).map(function (row) {
      return Object.assign({ id: row.id }, row.data || {});
    });
  }

  /* Supabase-dən yalnız istifadəçinin görməyə hüququ olan məlumatı çəkir.
     RLS səviyyəsində T4 üçün applications ümumiyyətlə qaytarılmır. */
  async function pull() {
    if (!enabled) {
      return { ok: false, error: lastError || "Supabase konfiqurasiya olunmayıb." };
    }

    try {
      var sessionRes = await client.auth.getSession();
      var session = sessionRes && sessionRes.data ? sessionRes.data.session : null;
      if (!session || !session.user) {
        return { ok: false, error: "Supabase oxumaq üçün giriş tələb olunur." };
      }
      var uid = session.user.id;

      var ownRes = await withTimeout(
        client.from("members").select("data").eq("id", uid).maybeSingle(),
        REQUEST_TIMEOUT,
        "Supabase profil sorğusu vaxtında cavab vermədi."
      );
      if (ownRes.error) throw ownRes.error;

      var own = ownRes.data ? ownRes.data.data : null;
      var tier = own && own.tier ? Number(own.tier) : 0;
      var canReadInbox = tier >= 1 && tier <= 3;

      var jobs = [
        { name: "members", promise: client.from("members").select("data") },
        { name: "events", promise: client.from("events").select("data") },
        { name: "announcements", promise: client.from("announcements").select("data") },
        {
          name: "conversations",
          promise: client.from("conversations")
            .select("data")
            .contains("data", { participants: [uid] })
        }
      ];

      if (canReadInbox) {
        jobs.push({ name: "applications", promise: client.from("applications").select("data") });
      }

      var snapshots = await withTimeout(
        Promise.all(jobs.map(function (job) { return job.promise; })),
        REQUEST_TIMEOUT,
        "Supabase sorğusu vaxtında cavab vermədi."
      );

      var data = {};
      jobs.forEach(function (job, index) {
        var result = snapshots[index];
        if (result && result.error) throw result.error;
        data[job.name] = result ? rowsToItems(result.data) : [];
      });

      return { ok: true, data: normalize(data) };
    } catch (err) {
      lastError = describeError(err);
      return { ok: false, error: lastError, code: err && err.code ? String(err.code) : "" };
    }
  }

  /* Yalnız dəyişmiş sənədləri yazır.
     Yeni sənədlər INSERT, mövcudlar UPDATE ilə yazılır: `upsert` hər iki RLS
     siyasətini tələb etdiyi üçün bu ayrım zəruridir. */
  function diff(state) {
    var source = baseline || normalize({});
    var out = {};

    COLLECTIONS.forEach(function (name) {
      var previous = source[name] || [];
      var next = state[name] || [];
      var previousMap = {};
      var nextMap = {};
      var inserts = [];
      var updates = [];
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
        if (!before) {
          inserts.push(item);
        } else if (JSON.stringify(clean(before)) !== JSON.stringify(clean(item))) {
          updates.push(item);
        }
      });

      previous.forEach(function (item) {
        if (item && item.id && !nextMap[item.id]) deletes.push(item.id);
      });

      out[name] = { inserts: inserts, updates: updates, deletes: deletes };
    });

    return out;
  }

  async function writeState(state) {
    if (!enabled) {
      return { ok: false, error: lastError || "Supabase konfiqurasiya olunmayıb." };
    }

    var snapshot = clone(state);
    var changes = diff(snapshot);
    var nextBaseline = clone(normalize(snapshot));
    var activeGeneration = generation;
    var errors = [];

    for (var i = 0; i < COLLECTIONS.length; i += 1) {
      var name = COLLECTIONS[i];
      var change = changes[name];

      if (!change.inserts.length && !change.updates.length && !change.deletes.length) continue;

      try {
        if (change.inserts.length) {
          var newRows = change.inserts.map(function (item) {
            return {
              id: item.id,
              data: clean(item),
              updated_at: new Date().toISOString()
            };
          });
          var ins = await client.from(name).insert(newRows);
          if (ins.error) throw ins.error;
        }

        for (var u = 0; u < change.updates.length; u += 1) {
          var item = change.updates[u];
          var upd = await client.from(name)
            .update({ data: clean(item), updated_at: new Date().toISOString() })
            .eq("id", item.id);
          if (upd.error) throw upd.error;
        }

        if (change.deletes.length) {
          var del = await client.from(name).delete().in("id", change.deletes);
          if (del.error) throw del.error;
        }
        if (baseline && activeGeneration === generation) baseline[name] = nextBaseline[name];
      } catch (err) {
        errors.push(name + ": " + describeError(err));
      }
    }

    if (errors.length) {
      lastError = errors.join("; ");
      notifyError(lastError);
      return { ok: false, error: lastError };
    }

    if (activeGeneration === generation) baseline = nextBaseline;
    lastNotified = "";
    return { ok: true };
  }

  /* Dəyişiklikləri 700 ms gecikmə ilə bir dəfə yazır. */
  function queueSave(state) {
    if (!enabled) return;
    pendingSave = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      flush(state);
    }, 700);
  }

  function flush(state) {
    if (!enabled) {
      return Promise.resolve({ ok: false, error: lastError || "Supabase konfiqurasiya olunmayıb." });
    }

    if (saving) {
      saveAgain = true;
      pendingSave = true;
      return Promise.resolve({ ok: true, queued: true });
    }

    pendingSave = false;
    saving = true;
    return withTimeout(
      writeState(state),
      REQUEST_TIMEOUT,
      "Supabase yazma sorğusu vaxtında cavab vermədi."
    ).then(function (result) {
      saving = false;
      if (saveAgain) {
        saveAgain = false;
        queueSave(state);
      }
      return result;
    }).catch(function (err) {
      saving = false;
      pendingSave = false;
      lastError = describeError(err);
      notifyError(lastError);
      return { ok: false, error: lastError };
    });
  }

  async function waitForUser() {
    if (!enabled) return null;
    try {
      var result = await client.auth.getSession();
      var session = result && result.data ? result.data.session : null;
      cachedUser = session ? normalizeUser(session.user) : null;
      return cachedUser;
    } catch (err) {
      return null;
    }
  }

  async function signIn(email, password) {
    if (!enabled) throw new Error("Supabase konfiqurasiya olunmayıb.");
    var result = await withTimeout(
      client.auth.signInWithPassword({
        email: String(email || "").trim(),
        password: String(password || "")
      }),
      REQUEST_TIMEOUT,
      "Giriş sorğusu vaxtında cavab vermədi. İnterneti və Supabase layihəsinin aktiv olduğunu yoxlayın."
    );
    if (result.error) throw result.error;
    cachedUser = normalizeUser(result.data.user);
    return { user: cachedUser, session: result.data.session };
  }

  function signOut() {
    if (!enabled) return Promise.resolve();
    cachedUser = null;
    return client.auth.signOut().then(function (result) {
      if (result && result.error && !/session/i.test(String(result.error.message || ""))) {
        throw result.error;
      }
    }).catch(function (err) {
      /* Sessiya artıq yoxdursa, çıxış uğurlu sayılır. */
      if (/session/i.test(String((err && err.message) || ""))) return;
      throw err;
    });
  }

  /* Yeni üzvün Authentication hesabını Supabase Edge Function yaradır
     (service_role açarı brauzerdə saxlanıla bilməz).
     Funksiya: supabase/functions/create-member */
  async function createAuthUser(email, password, name) {
    if (!enabled) {
      return { ok: false, error: lastError || "Supabase konfiqurasiya olunmayıb." };
    }

    var result;
    try {
      result = await withTimeout(
        client.functions.invoke("create-member", {
          body: {
            email: String(email || "").trim(),
            password: String(password || ""),
            name: String(name || "").trim()
          }
        }),
        REQUEST_TIMEOUT,
        "create-member funksiyası vaxtında cavab vermədi."
      );
    } catch (err) {
      return {
        ok: false,
        code: "network",
        error: (err && err.message) || "Supabase funksiyasına qoşulmaq mümkün olmadı."
      };
    }

    if (!result.error) {
      var payload = result.data || {};
      if (!payload.uid) {
        return { ok: false, error: "create-member funksiyası istifadəçi ID-si qaytarmadı." };
      }
      return { ok: true, uid: payload.uid };
    }

    var status = 0;
    var body = null;
    try {
      if (result.error.context && result.error.context.status) {
        status = result.error.context.status;
      }
      if (result.error.context && result.error.context.json) {
        body = await result.error.context.json();
      }
    } catch (err) { /* cavab JSON deyil */ }

    var message = body && body.error ? String(body.error) : "";
    var raw = String(result.error.message || "");

    if (status === 404 || /not found|failed to send a request/i.test(raw)) {
      return {
        ok: false,
        code: "function-not-deployed",
        error: "create-member Edge Function deploy edilməyib. " +
          "supabase/functions/create-member funksiyasını deploy edin və ya üzvü " +
          "Supabase Dashboard → Authentication → Users bölməsindən yaradın."
      };
    }
    if (status === 409) {
      return {
        ok: false,
        code: "email-exists",
        error: message || "Bu e-poçt artıq Supabase Authentication-da mövcuddur."
      };
    }
    if (status === 403) {
      return { ok: false, code: "forbidden", error: message || "Bu əməliyyat üçün icazəniz yoxdur." };
    }
    if (status === 400) {
      return { ok: false, code: "invalid", error: message || "E-poçt və ya şifrə düzgün deyil." };
    }
    if (!status && /fetch|network/i.test(raw)) {
      return { ok: false, code: "network", error: "Şəbəkə bağlantısı yoxdur. İnterneti yoxlayın." };
    }
    return {
      ok: false,
      code: "unknown",
      error: message || raw || "Supabase hesabı yaradılmadı."
    };
  }

  /* Üzvün həm Auth hesabını, həm profilini silir.
     service_role yalnız serverdə işləyir: supabase/functions/delete-member */
  async function deleteMemberAccount(id) {
    if (!enabled) {
      return { ok: false, error: lastError || "Supabase konfiqurasiya olunmayıb." };
    }
    if (!id) {
      return { ok: false, error: "Silinəcək üzvün ID-si verilməyib." };
    }

    var result;
    try {
      result = await withTimeout(
        client.functions.invoke("delete-member", { body: { id: String(id) } }),
        REQUEST_TIMEOUT,
        "delete-member funksiyası vaxtında cavab vermədi."
      );
    } catch (err) {
      return {
        ok: false,
        code: "network",
        error: (err && err.message) || "Supabase funksiyasına qoşulmaq mümkün olmadı."
      };
    }

    if (!result.error) {
      return { ok: true, id: id };
    }

    var status = 0;
    var body = null;
    try {
      if (result.error.context && result.error.context.status) {
        status = result.error.context.status;
      }
      if (result.error.context && result.error.context.json) {
        body = await result.error.context.json();
      }
    } catch (err) { /* cavab JSON deyil */ }

    var message = body && body.error ? String(body.error) : "";
    var raw = String(result.error.message || "");

    if (status === 404 || /not found|failed to send a request/i.test(raw)) {
      return {
        ok: false,
        code: "function-not-deployed",
        error: "delete-member Edge Function deploy edilməyib. " +
          "supabase/functions/delete-member funksiyasını deploy edin və ya hesabı " +
          "Supabase Dashboard → Authentication → Users bölməsindən silin."
      };
    }
    if (status === 403) {
      return { ok: false, code: "forbidden", error: message || "Bu əməliyyat üçün icazəniz yoxdur." };
    }
    if (status === 400) {
      return { ok: false, code: "invalid", error: message || "Bu üzv silinə bilməz." };
    }
    if (!status && /fetch|network/i.test(raw)) {
      return { ok: false, code: "network", error: "Şəbəkə bağlantısı yoxdur. İnterneti yoxlayın." };
    }
    return {
      ok: false,
      code: "unknown",
      error: message || raw || "Üzv silinmədi."
    };
  }

  return {
    init: init,
    pull: pull,
    flush: flush,
    queueSave: queueSave,
    setBaseline: setBaseline,
    createAuthUser: createAuthUser,
    deleteMemberAccount: deleteMemberAccount,
    waitForUser: waitForUser,
    signIn: signIn,
    signOut: signOut,
    describeError: describeError,
    onError: onError,
    isEnabled: function () { return enabled; },
    isBusy: function () { return pendingSave || saving || saveAgain; },
    error: function () { return lastError; },
    currentUser: function () { return cachedUser; },
    client: function () { return client; }
  };
})();
