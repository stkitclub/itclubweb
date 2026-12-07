/* IT CLUB paneli — Firebase konfiqurasiyası
   Real rejim üçün Firebase layihəsinin aşağıdakı dəyərlərini doldurun.
   Boş qaldıqda panel demo (localStorage) rejimində işləyir.
   Təhlükəsizlik qaydaları: app/firebase/firestore.rules

   Rejim keçidi:
   - app/index.html?mode=demo      → Firebase konfiqurasiyası olsa da demo rejimi
   - app/index.html?mode=firebase  → yenidən Firebase rejimi
   - Giriş ekranındakı "Demo rejimində aç" düyməsi də eyni işi görür. */
window.ITC = window.ITC || {};

(function () {
  "use strict";

  var LOCAL_KEY = "itclub.localmode.v1";

  function readLocal() {
    try {
      return window.localStorage.getItem(LOCAL_KEY) === "1";
    } catch (err) {
      return false;
    }
  }

  function writeLocal(value) {
    try {
      if (value) window.localStorage.setItem(LOCAL_KEY, "1");
      else window.localStorage.removeItem(LOCAL_KEY);
    } catch (err) { /* səssiz */ }
  }

  /* ?mode=... parametrini bir dəfə tətbiq et və ünvandan sil. */
  (function applyModeParam() {
    var requested = null;
    try {
      var params = new URLSearchParams(window.location.search);
      requested = params.get("mode");
      if (!requested) return;
      if (requested === "demo" || requested === "local") writeLocal(true);
      if (requested === "firebase" || requested === "remote") writeLocal(false);
      params.delete("mode");
      var query = params.toString();
      window.history.replaceState({}, "", window.location.pathname +
        (query ? "?" + query : "") + window.location.hash);
    } catch (err) { /* köhnə brauzer — parametr sadəcə nəzərə alınmır */ }
  })();

  window.ITC_CONFIG = {
    FIREBASE_API_KEY: "AIzaSyAtbr9SCY8NJ99de81vDRa2ZvmsTOrubb4",
    FIREBASE_AUTH_DOMAIN: "stkitclub-site.firebaseapp.com",
    FIREBASE_PROJECT_ID: "stkitclub-site",
    FIREBASE_STORAGE_BUCKET: "stkitclub-site.firebasestorage.app",
    FIREBASE_MESSAGING_SENDER_ID: "291545070201",
    FIREBASE_APP_ID: "1:291545070201:web:fc4ed100db08091aa7f2a8"
  };

  ITC.config = {
    /* Firebase açarı doldurulub? (texniki konfiqurasiya) */
    isConfigured: function () {
      var apiKey = String(window.ITC_CONFIG.FIREBASE_API_KEY || "").trim();
      var projectId = String(window.ITC_CONFIG.FIREBASE_PROJECT_ID || "").trim();
      var appId = String(window.ITC_CONFIG.FIREBASE_APP_ID || "").trim();
      return apiKey.length > 10 && projectId.length > 0 && appId.length > 0;
    },

    /* İstifadəçi əl ilə demo rejimini seçib? */
    forcedLocal: readLocal,

    setLocalMode: writeLocal,

    /* Panel həqiqətən Firebase ilə işləyəcək? */
    useFirebase: function () {
      return this.isConfigured() && !this.forcedLocal();
    },

    firebaseConfig: function () {
      return {
        apiKey: window.ITC_CONFIG.FIREBASE_API_KEY,
        authDomain: window.ITC_CONFIG.FIREBASE_AUTH_DOMAIN,
        projectId: window.ITC_CONFIG.FIREBASE_PROJECT_ID,
        storageBucket: window.ITC_CONFIG.FIREBASE_STORAGE_BUCKET,
        messagingSenderId: window.ITC_CONFIG.FIREBASE_MESSAGING_SENDER_ID,
        appId: window.ITC_CONFIG.FIREBASE_APP_ID
      };
    },

    mode: function () {
      return this.useFirebase() ? "firebase" : "demo";
    }
  };
})();
