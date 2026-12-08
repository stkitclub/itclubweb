/* IT CLUB — create-member Edge Function
 *
 * Nə üçün lazımdır:
 *   Supabase-də yeni Auth istifadəçisi yaratmaq üçün service_role açarı
 *   tələb olunur. Bu açar brauzerə qoyula bilməz, ona görə hesab yaratma
 *   əməliyyatı bu server funksiyası vasitəsilə aparılır.
 *
 * Deploy:
 *   supabase functions deploy create-member
 *   (və ya Supabase Dashboard → Edge Functions → create-member)
 *
 * Tələb olunan mühit dəyişənləri Supabase tərəfindən avtomatik verilir:
 *   SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json({ error: "Yalnız POST sorğusu qəbul edilir." }, 405);
  }

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!url || !anonKey || !serviceKey) {
    return json({ error: "Server konfiqurasiyası natamamdır." }, 500);
  }

  const authHeader = req.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return json({ error: "Giriş tələb olunur." }, 401);
  }

  /* 1) Çağıran istifadəçini onun öz JWT-si ilə yoxla. */
  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false }
  });

  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) {
    return json({ error: "Sessiya etibarsızdır. Yenidən daxil olun." }, 401);
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  /* 2) Çağıranın tier-ini yoxla — yalnız T1/T2 üzv yarada bilər. */
  const { data: profile, error: profileError } = await admin
    .from("members")
    .select("data")
    .eq("id", userData.user.id)
    .maybeSingle();

  if (profileError) {
    return json({ error: "Profil oxunmadı: " + profileError.message }, 500);
  }

  const tier = profile && profile.data ? Number(profile.data.tier) : 99;
  if (tier !== 1 && tier !== 2) {
    return json({ error: "Bu əməliyyat üçün T1/T2 icazəsi lazımdır." }, 403);
  }

  /* 3) Giriş məlumatlarını yoxla. */
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Sorğu gövvdəsi düzgün JSON deyil." }, 400);
  }

  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const name = String(body.name || "").trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: "E-poçt ünvanı düzgün deyil." }, 400);
  }
  if (password.length < 6) {
    return json({ error: "Şifrə ən azı 6 simvol olmalıdır." }, 400);
  }

  /* 4) Auth istifadəçisini yarat (e-poçt artıq təsdiqlənmiş sayılır). */
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name }
  });

  if (error) {
    const message = String(error.message || "");
    if (/already.*registered|already.*exist|email.*exist/i.test(message)) {
      return json({ error: "Bu e-poçt artıq Supabase Authentication-da mövcuddur." }, 409);
    }
    if (/password/i.test(message)) {
      return json({ error: "Şifrə tələblərə uyğun deyil: " + message }, 400);
    }
    const status = Number(error.status) || 400;
    return json({ error: message || "İstifadəçi yaradılmadı." }, status);
  }

  return json({ uid: data.user.id, email: data.user.email }, 200);
});
