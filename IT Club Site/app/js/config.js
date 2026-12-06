/* IT CLUB paneli — Firebase konfiqurasiyası
   Real rejim üçün Firebase layihəsinin aşağıdakı dəyərlərini doldurun.
   Boş qaldıqda panel demo (localStorage) rejimində işləyir.
   Təhlükəsizlik qaydaları: app/firebase/firestore.rules */
window.ITC = window.ITC || {};

window.ITC_CONFIG = {
  FIREBASE_API_KEY: "AIzaSyBH2Moq84JwSuF4k0Rm5ZH_qMfhj2DJGMc",
  FIREBASE_AUTH_DOMAIN: "itclub-site.firebaseapp.com",
  FIREBASE_PROJECT_ID: "itclub-site",
  FIREBASE_STORAGE_BUCKET: "itclub-site.firebasestorage.app",
  FIREBASE_MESSAGING_SENDER_ID: "460737158374",
  FIREBASE_APP_ID: "1:460737158374:web:9a1d6cae506117b8296f27"
};

ITC.config = {
  isConfigured: function () {
    var apiKey = String(window.ITC_CONFIG.FIREBASE_API_KEY || "").trim();
    var projectId = String(window.ITC_CONFIG.FIREBASE_PROJECT_ID || "").trim();
    var appId = String(window.ITC_CONFIG.FIREBASE_APP_ID || "").trim();
    return apiKey.length > 10 && projectId.length > 0 && appId.length > 0;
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
    return this.isConfigured() ? "firebase" : "demo";
  }
};