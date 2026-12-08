/* IT CLUB paneli — Supabase konfiqurasiyası
   Real rejim üçün Supabase layihəsinin URL və anon (public) açarını yazın.
   Boş qaldıqda panel giriş ekranında konfiqurasiya xətası göstərir.

   Təhlükəsizlik: anon açar brauzer üçün nəzərdə tutulub və public ola bilər.
   Məlumatı qoruyan əsas qat Supabase Row Level Security siyasətləridir.
   Sxem və siyasətlər: supabase/schema.sql

   Vacib: service_role açarını HEÇ VAXT bu fayla yazmayın. */
window.ITC = window.ITC || {};

(function () {
  "use strict";

  window.ITC_CONFIG = {
    /* Nümunə: https://abcdefghijklmno.supabase.co */
    SUPABASE_URL: "https://zxfdxjhzgquljmswjtwu.supabase.co",
    /* Nümunə: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9... (anon / publishable) */
    SUPABASE_ANON_KEY: "sb_publishable_tICzD944o8ogzoUaYKtzBQ_X4GibXqH"
  };

  function url() {
    return String(window.ITC_CONFIG.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  }

  function anonKey() {
    return String(window.ITC_CONFIG.SUPABASE_ANON_KEY || "").trim();
  }

  ITC.config = {
    /* Supabase açarları doldurulub? */
    isConfigured: function () {
      return /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url()) && anonKey().length > 40;
    },

    /* Panel Supabase ilə işləyəcək? (artıq demo rejimi yoxdur) */
    useSupabase: function () {
      return this.isConfigured();
    },

    supabaseConfig: function () {
      return {
        url: url(),
        anonKey: anonKey()
      };
    },

    mode: function () {
      return this.isConfigured() ? "supabase" : "unconfigured";
    }
  };
})();
