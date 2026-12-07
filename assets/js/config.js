/* ============================================================
   IT CLUB — sayt konfiqurasiyası
   ------------------------------------------------------------
   Rəsmi əlaqə kanalları təsdiqləndikdən sonra bu faylı doldurun.
   Boş qalan sahələr saytda göstərilmir və ya "təyin edilməyib"
   kimi davranır.
   ============================================================ */

window.ITCLUB_CONFIG = {
  /* Rəsmi e-poçt ünvanı. Doldurulduqda əlaqə səhifəsində link kimi göstərilir.
     Nümunə: "itclub@example.edu.az" */
  email: "stkitclub@gmail.com",

  /* Rəsmi sosial media hesabları (yalnız mövcud olanları yazın).
     Nümunə: "https://www.instagram.com/itclub" */
  instagram: "https://www.instagram.com/stk.itclub/",
  linkedin: "",
  github: "https://github.com/stkitclub",

  /* Təşkilati əlaqə üçün əlavə məlumat (istəyə bağlı). */
  phone: "+994 55 360 3372",

  /* Firebase — public əlaqə formasının müraciəti birbaşa Firestore-a yazması üçün.
     Bu dəyərlər brauzer üçün nəzərdə tutulub və public ola bilər.
     Boş (və ya silinmiş) olduqda forma yalnız brauzer yaddaşına yazır.
     Panelin öz konfiqurasiyası: app/js/config.js */
  firebase: {
    apiKey: "AIzaSyAtbr9SCY8NJ99de81vDRa2ZvmsTOrubb4",
    authDomain: "stkitclub-site.firebaseapp.com",
    projectId: "stkitclub-site",
    storageBucket: "stkitclub-site.firebasestorage.app",
    messagingSenderId: "291545070201",
    appId: "1:291545070201:web:fc4ed100db08091aa7f2a8"
  }
};
