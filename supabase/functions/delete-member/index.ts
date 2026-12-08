/* IT CLUB — delete-member Edge Function
 *
 * Nə üçün lazımdır:
 *   Supabase Auth istifadəçisini silmək üçün service_role açarı tələb olunur.
 *   Bu açar brauzerə qoyula bilməz, ona görə silmə əməliyyatı bu server
 *   funksiyası vasitəsilə aparılır. Funksiya yalnız T1 istifadəçilərə icazə verir.
 *
 * Nə edir:
 *   1) Çağıranın JWT-sini yoxlayır.
 *   2) Çağıranın `members` profilindəki tier-ini yoxlayır (yalnız T1).
 *   3) Hədəf üzvü Auth (`auth.users`) və `members` cədvəlindən silir.
 *   4) Son T1 hesabının silinməsinin qarşısını alır (panel kilidlənməsin).
 *
 * Deploy:
 *   supabase functions deploy delete-member
 *   (və ya Supabase Dashboard → Edge Functions → delete-member)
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

  const callerId = userData.user.id;

  /* 2) Sorğu gövvdəsini oxu. */
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Sorğu gövvdəsi düzgün JSON deyil." }, 400);
  }

  const targetId = String(body.id || "").trim();
  if (!targetId) {
    return json({ error: "Silinəcək üzvün ID-si verilməyib." }, 400);
  }
  if (targetId === callerId) {
    return json({ error: "Öz hesabınızı bu paneldən silə bilməzsiniz." }, 400);
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  /* 3) Çağıranın profilini və tier-ini yoxla — yalnız T1 silə bilər. */
  const { data: callerProfile, error: callerError } = await admin
    .from("members")
    .select("data")
    .eq("id", callerId)
    .maybeSingle();

  if (callerError) {
    return json({ error: "Profil oxunmadı: " + callerError.message }, 500);
  }

  const callerTier = callerProfile && callerProfile.data
    ? Number(callerProfile.data.tier)
    : 99;
  if (callerTier !== 1) {
    return json({ error: "Bu əməliyyat üçün yalnız T1 (sədr) icazəsi var." }, 403);
  }

  /* 4) Hədəf üzvün mövcudluğunu və tier-ini yoxla. */
  const { data: targetProfile, error: targetError } = await admin
    .from("members")
    .select("data")
    .eq("id", targetId)
    .maybeSingle();

  if (targetError) {
    return json({ error: "Hədəf profil oxunmadı: " + targetError.message }, 500);
  }
  if (!targetProfile) {
    return json({ error: "Bu ID ilə üzv profili tapılmadı." }, 404);
  }

  const targetTier = targetProfile.data ? Number(targetProfile.data.tier) : 99;

  /* Son T1 hesabı silinməsin — əks halda panel idarəetməsiz qalar. */
  if (targetTier === 1) {
    const { data: t1Rows, error: countError } = await admin
      .from("members")
      .select("id, data");

    if (countError) {
      return json({ error: "T1 sayı yoxlanmadı: " + countError.message }, 500);
    }
    const t1Count = (t1Rows || []).filter(
      (row: { data?: { tier?: unknown } }) => Number(row.data?.tier) === 1
    ).length;
    if (t1Count <= 1) {
      return json({ error: "Son T1 hesabı silinə bilməz. Əvvəlcə başqa T1 təyin edin." }, 400);
    }
  }

  /* 5) Auth istifadəçisini sil. Profil sətri ayrıca silinir. */
  const authResult = await admin.auth.admin.deleteUser(targetId);
  if (authResult.error) {
    const message = String(authResult.error.message || "");
    /* Profil var, amma Auth hesabı yoxdursa, davam et. */
    if (!/user not found|not found/i.test(message)) {
      return json({ error: "Auth hesabı silinmədi: " + message }, 500);
    }
  }

  /* 6) Profil sətrini sil. */
  const { error: deleteError } = await admin
    .from("members")
    .delete()
    .eq("id", targetId);

  if (deleteError) {
    return json({ error: "Profil silinmədi: " + deleteError.message }, 500);
  }

  return json({ ok: true, id: targetId }, 200);
});
