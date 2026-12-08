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

  /* Supabase — public əlaqə formasının müraciəti birbaşa bazaya yazması üçün.
     Bu dəyərlər brauzer üçün nəzərdə tutulub və public ola bilər.
     Boş (və ya silinmiş) olduqda forma onlayn göndərə bilməz və istifadəçini
     rəsmi e-poçtla əlaqə saxlamağa yönləndirir. localStorage istifadə olunmur.
     Panelin öz konfiqurasiyası: app/js/config.js
     Vacib: burada service_role açarı deyil, yalnız anon (public) açar yazılır. */
  supabase: {
    url: "https://zxfdxjhzgquljmswjtwu.supabase.co",
    anonKey: "sb_publishable_tICzD944o8ogzoUaYKtzBQ_X4GibXqH"
  }
};
