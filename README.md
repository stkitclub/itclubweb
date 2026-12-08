# IT CLUB — rəsmi sayt və klub paneli

Sənaye və Texnologiya Kolleci (ADNSU) nəzdində fəaliyyət göstərən **IT CLUB** üçün
sayt və daxili idarəetmə paneli. Layihə build aləti tələb etmir — bütün fayllar
birbaşa brauzerdə və ya istənilən statik hostinqdə işləyir.

## Nə var?

**Public sayt** — klubun tanıtımı, fəaliyyət istiqamətləri, tədbir formatları,
komanda və əlaqə formu.

**Klub paneli** (`app/`) — üzv idarəetməsi, müraciət inbox-u, tədbirlər, elanlar,
birbaşa mesajlaşma və parametrlər. Panel 4 səviyyəli icazə sistemi ilə işləyir.

Panel **Supabase** üzərində işləyir:

- **Giriş** — Supabase Authentication (e-poçt + şifrə, e-poçt təsdiqi tələb olunmur).
- **Məlumat** — Supabase PostgreSQL: `members`, `applications`, `events`,
  `announcements`, `conversations`.
- **İcazələr** — Row Level Security (RLS) siyasətləri (`supabase/schema.sql`).
- **Yeni üzv hesabı** — `create-member` Edge Function (service_role açarı brauzerdə
  saxlanmır).
- **Üzv/hesab silmə** — `delete-member` Edge Function; yalnız T1 üzvün həm profilini,
  həm də giriş hesabını silir (service_role serverdə qalır).

Demo rejimi və ya lokal baza yoxdur: `app/js/config.js` doldurulmayıbsa panel
giriş ekranında konfiqurasiya xətası göstərir.

## Səhifələr

| Fayl | Səhifə |
|------|--------|
| `index.html` | Ana səhifə |
| `haqqimizda.html` | Klub, missiya, auditoriya, rəhbərlik |
| `faaliyyet.html` | Fəaliyyət istiqamətləri və iş prosesi |
| `tedbirler.html` | Tədbir formatları |
| `komanda.html` | Rəhbərlik və komandaya qoşulma |
| `elaqe.html` | Əlaqə məlumatları və müraciət formu |
| `app/index.html` | Klub paneli (giriş + idarəetmə) |

## Struktur

```
.
├── index.html
├── haqqimizda.html
├── faaliyyet.html
├── tedbirler.html
├── komanda.html
├── elaqe.html
├── UNSLOP.md                 # dizayn istiqaməti və qaydalar
├── assets
│   ├── css/style.css        # public saytın dizaynı
│   ├── js/config.js         # əlaqə məlumatları + Supabase (public forma)
│   ├── js/main.js           # drawer menyu, animasiya, forma
│   └── img/                 # loqo, favicon və brend materialları (SVG/PNG)
├── app
│   ├── index.html           # panel girişi və tətbiq qabığı
│   ├── app.css              # panel dizayn sistemi
│   └── js
│       ├── config.js        # Supabase URL + anon açar
│       ├── ref.js           # tier/departament/status siyahıları
│       ├── store.js         # məlumat qatı (Supabase keşi + sessiya)
│       ├── auth.js          # giriş, sessiya və icazə matrisi
│       ├── backend.js       # Supabase Auth + PostgreSQL adapteri
│       ├── ui.js            # modal, toast, ikon, format köməkçiləri
│       ├── views.js         # panel ekranları
│       └── app.js           # boot, marşrutlama, sidebar
└── supabase
    ├── schema.sql           # tam sıfırlama + cədvəllər, RLS, funksiyalar
    └── functions
        ├── create-member
        │   └── index.ts     # yeni Auth istifadəçisi yaradan Edge Function
        └── delete-member
            └── index.ts     # T1 üçün profil + Auth hesabı silən Edge Function
```

## Necə açmaq

`index.html` faylını brauzerdə açmaq kifayətdir. Panel üçün `app/index.html`
faylını açın və ya saytın yuxarı sağ küncündəki **Menyu → Klub paneli** linkindən keçin.

> **Vacib:** Supabase-in Auth və REST sorğuları `file://` ünvanından da işləyə
> bilər, lakin tam funksionallıq üçün saytı lokal HTTP server və ya statik
> hostinq üzərindən açmaq tövsiyə olunur. Supabase Dashboard → Authentication →
> URL Configuration bölməsində **Site URL** olaraq saytın real ünvanını yazın.

Lokal server tövsiyə olunur:

```powershell
python -m http.server 8000
```

Sonra `http://localhost:8000` ünvanını aç.

## Panel — Supabase rejimi

Panelin işləməsi üçün `app/js/config.js` faylında Supabase layihəsinin URL və
anon açarı doldurulmalıdır. Konfiqurasiya yoxdursa giriş ekranı bunu aydın bildirir.

### İlk giriş

1. Supabase Dashboard → **Authentication → Users → Add user** ilə ilk hesabı
   yaradın (e-poçt + şifrə, **Auto Confirm User** seçin).
2. Panelə həmin hesabla girin. `members` cədvəli boşdursa, ilk giriş avtomatik
   **T1** profilini yaradır.
3. Qalan üzvləri **Üzvlər → Yeni üzv** ilə əlavə edin — panel həm Supabase
   profilini, həm də Auth hesabını yaradır.

> Profili olmayan Auth istifadəçisi panelə buraxılmır. Ona görə üzvləri paneldən
> və ya T1/T2 tərəfindən yaratmaq lazımdır.

#### Profili əl ilə yaratmaq (lazım olarsa)

İlk avtomatik T1 profili yaradıla bilmirsə (məsələn, `members` cədvəlində artıq
başqa sətir var), hesabın UID-ni **Authentication → Users** bölməsindən götürün
və SQL Editor-da bu sorğunu işə salın:

```sql
insert into public.members (id, data)
values (
  '<AUTH_UID>',
  '{"name":"Ad Soyad","email":"ad@mail.com","tier":1,"role":"Klubun sədri",
    "status":"aktiv","departments":[],"joinedAt":"2026-01-01","note":""}'::jsonb
)
on conflict (id) do update set data = excluded.data, updated_at = now();
```

`tier` dəyərini uyğun səviyyə ilə dəyişin (1–4).

### Tier və icazələr

| Tier | Kimlər | İmkanlar |
|------|--------|----------|
| T1 | Sədr, kollec üzrə təmsilçi | Bütün bölmələr, üzv silmə, parametrlər, müraciət silmə |
| T2 | Sədr müavini, baş katib, kurator | Üzvlər, müraciətlər, tədbirlər, elanlar |
| T3 | Departament koordinatorları | Öz departamenti üzrə tədbirlər, müraciətlərə qeyd və təyinat |
| T4 | Üzvlər | Elanlar, tədbirlər, mesajlar, üzv kataloqu |

Üzvlər bir və ya bir neçə departamentdə ola bilər; departament seçilmədikdə
ümumi üzv sayılır. T4 üzvləri müraciətlər bölməsini və müraciət statistikasını
görmür — bu həm interfeysdə, həm də RLS siyasətlərində məhdudlaşdırılıb.

### Müraciət axını

Public saytdakı əlaqə formu müraciəti həmişə brauzerin
`itclub.applications.v1` açarına yazır. Əgər `assets/js/config.js` faylında
`supabase` bloku doldurulubsa, forma eyni müraciəti `applications` cədvəlinə də
göndərir (girişsiz, yalnız yoxlanılmış `source: "sayt"` sənədləri üçün).

- Onlayn yazma uğurlu olarsa, müraciət bütün cihazlarda panelin inbox-una düşür.
- Onlayn yazma alınmazsa, forma bunu istifadəçiyə bildirir və rəsmi e-poçt ilə
  əlaqə saxlamağı təklif edir.
- Panelə rəhbərlik/koordinator hesabı ilə girəndə brauzerdə qalan müraciətlər
  də inbox-a gətirilir (eyni brauzerdə göndərilibsə).

Panelin inbox bölməsində müraciətə baxmaq, status vermək (yeni → baxılır →
qəbul / rədd), məsul şəxs təyin etmək, daxili qeyd yazmaq və müraciəti üzvə
çevirmək mümkündür.

## Supabase ilə işləmə

### Quraşdırma

1. [supabase.com](https://supabase.com) üzərində yeni layihə yaradın. Region olaraq
   Azərbaycana ən yaxın variantı seçin (`eu-central-1` Frankfurt və ya
   `eu-west-1` İrlandiya). Verilənlər bazası şifrəsini yadda saxlayın.
2. Supabase Dashboard → **SQL Editor** → `supabase/schema.sql` faylının bütün
   məzmununu yapışdırıb **Run** edin. Bu fayl **hər işə salınanda tam sıfırlama
   edir**: `public` sxemindəki bütün cədvəlləri, view-ları, funksiyaları, tipləri,
   `private` sxemini və **bütün Auth istifadəçilərini** silir, sonra klub sxemini
   (cədvəllər, indekslər, köməkçi funksiyalar, RLS siyasətləri) sıfırdan yaradır.
   Ona görə bu faylı yalnız layihəni sıfırlamaq və ya ilk quraşdırma üçün işə
   salın — mövcud məlumatı siləcək.
3. **Authentication → Providers → Email** aktiv olsun. **Confirm email** seçimini
   söndürə bilərsiniz — panel yeni üzvləri artıq təsdiqlənmiş kimi yaradır.
   **“Allow new users to sign up” seçimini söndürün** və ya **Disable signup**
   aktiv edin: anon açar public olduğu üçün açıq qeydiyyat istənilməyən Auth
   hesabları yarada bilər. Hesabları yalnız rəhbərlik (Dashboard və ya
   `create-member`) yaratmalıdır.
4. **Authentication → URL Configuration → Site URL** bölməsinə saytın ünvanını
   yazın (məsələn `https://istifadeci.github.io/repo-adı/`).
5. **Project Settings → API** bölməsindən **Project URL** və **anon public**
   açarını kopyalayın.
6. `app/js/config.js` faylını doldurun (panel üçün):

```js
window.ITC_CONFIG = {
  SUPABASE_URL: "https://<layihə>.supabase.co",
  SUPABASE_ANON_KEY: "<anon-public-key>"
};
```

   Public əlaqə formasının birbaşa bazaya yazması üçün eyni dəyərləri
   `assets/js/config.js` faylındakı `supabase` blokuna da yazın:

```js
supabase: {
  url: "https://<layihə>.supabase.co",
  anonKey: "<anon-public-key>"
}
```

7. **`create-member` Edge Function-u deploy edin.** Panel yeni üzvün Auth hesabını
   bu funksiya ilə yaradır, çünki `service_role` açarı brauzerdə saxlanıla bilməz.

   Supabase CLI ilə:

   ```powershell
   supabase login
   supabase link --project-ref <project-ref>
   supabase functions deploy create-member
   ```

   CLI olmadan: Dashboard → **Edge Functions → Create function**, adı
   `create-member`, kodu `supabase/functions/create-member/index.ts` faylından
   yapışdırın və deploy edin. **Verify JWT** aktiv qalsın.

   Eyni qayda ilə **`delete-member`** funksiyasını da deploy edin:

   ```powershell
   supabase functions deploy delete-member
   ```

   Bu funksiya T1 istifadəçinin istənilən üzvü həm `auth.users`, həm `members`
   cədvəlindən silməsinə imkan verir. Deploy edilməyibsə panel bunu aydın bildirir.

8. **Authentication → Users → Add user** ilə ilk hesabı yaradın (e-poçt + şifrə,
   **Auto Confirm User** seçin).
9. Panelə həmin hesabla girin. `members` cədvəli boşdursa, ilk giriş avtomatik
   **T1** profili yaradır.
10. Qalan üzvləri paneldən **Üzvlər → Yeni üzv** ilə əlavə edin. Edge Function
    deploy edilməyibsə panel bunu aydın bildirir; o halda üzvləri Dashboard →
    Authentication → Users bölməsindən yaradıb profilini əl ilə əlavə etmək olar.

> İlk T1 profili yaradıldıqdan sonra profili olmayan başqa Auth istifadəçisi
> panelə buraxılmır. Ona görə üzvləri paneldən və ya T1/T2 tərəfindən yaratmaq
> lazımdır.

### Tam sıfırlama (nuclear reset)

Ayrıca reset faylı yoxdur: **`supabase/schema.sql` faylı hər işə salınanda tam
sıfırlama edir.** Supabase **SQL Editor**-da onun bütün məzmununu yapışdırıb
**Run** edin.

- `public` sxemindəki **bütün** obyektlər silinir: cədvəllər, view-lar,
  materialized view-lar, funksiyalar, tiplər, sequence-lar, trigger-lər,
  indekslər, RLS siyasətləri.
- `private` sxemi və onun bütün köməkçi funksiyaları silinir.
- **Bütün Auth istifadəçiləri, sessiyaları və identity-ləri silinir**
  (`auth.users` təmizlənir).
- Sonra klub sxemi (5 cədvəl, indekslər, funksiyalar, RLS) sıfırdan yaradılır.
- Hamısı bir tranzaksiyadadır: xəta olarsa, heç nə dəyişmir.

> ⚠️ Bu əməliyyat **geri qaytarıla bilməz**. Əvvəlcə lazım olan məlumatı
> paneldən JSON kimi ixrac edin (Parametrlər → JSON ixrac et).
>
> Sıfırlamadan sonra heç bir hesab qalmır. Panelə girmək üçün Dashboard →
> **Authentication → Users → Add user** ilə yeni hesab yaradın (Auto Confirm
> User seçin). İlk giriş avtomatik **T1** profili yaradacaq.
>
> `create-member` Edge Function SQL ilə silinmir. Onu da silmək üçün Dashboard
> → **Edge Functions → create-member → Delete** edin.
>
> Yalnız klub məlumatını təmizləmək (sxem və hesablar qalsın) üçün
> `schema.sql`-i işə salmayın; yerinə bu sorğunu istifadə edin:
>
> ```sql
> truncate table public.members,
>                public.applications,
>                public.events,
>                public.announcements,
>                public.conversations;
> ```

### Giriş xətaları və diaqnostika

Panel Supabase xətalarını Azərbaycan dilində, səbəb və həll yolu ilə göstərir.
Ən çox rast gəlinənlər:

| Xəta / mesaj | Səbəb | Həll |
|--------------|-------|------|
| `Invalid login credentials` | E-poçt və ya şifrə yanlışdır | Yenidən yoxlayın; hesabın Dashboard → Authentication → Users bölməsində olduğuna əmin olun |
| `Email not confirmed` | İstifadəçi təsdiqlənməyib | Dashboard → Authentication → Users → istifadəçi → **Confirm email** |
| `Invalid API key` | `config.js`-də URL/anon açar səhvdir | Project Settings → API bölməsindən dəyərləri yenidən köçürün |
| `relation "..." does not exist` | `schema.sql` tətbiq edilməyib | SQL Editor-da `supabase/schema.sql` faylını işə salın (⚠️ bu, hər şeyi sıfırlayır — aşağıdakı “Tam sıfırlama” bölməsinə baxın) |
| `new row violates row-level security policy` | RLS siyasəti əməliyyata icazə vermir | Əvvəlcə tier və sahiblik qaydalarını yoxlayın; sxem köhnədirsə `schema.sql`-i yalnız məlumatı ixrac etdikdən sonra işə salın (⚠️ tam sıfırlama) |
| `create-member` funksiyası tapılmadı (404) | Edge Function deploy edilməyib | `supabase functions deploy create-member` |
| `Failed to fetch` | Şəbəkə yoxdur və ya layihə dayandırılıb | İnterneti yoxlayın; Supabase Dashboard-da layihənin **Active** olduğuna baxın |
| Layihə `paused` | Free plan uzun müddət istifadə olunmayıb | Dashboard → **Restore project** |
| “Supabase cavab vermədi (15 saniyə)” | Sorğu cavab vermir | Layihə statusunu, cədvəlləri və interneti yoxlayın |

### Cədvəllər

Hər cədvəldə `id` (text, primary key) və `data` (jsonb) sütunu var. Tətbiq qeydi
olduğu kimi `data` daxilində saxlayır; `id` sütunu sorğu və RLS üçün istifadə
olunur.

| Cədvəl | Məzmun |
|--------|--------|
| `members` | Üzvlər; `id` Supabase Auth UID ilə eynidir |
| `applications` | Müraciətlər və daxili qeydlər |
| `events` | Tədbirlər |
| `announcements` | Elanlar |
| `conversations` | Söhbətlər və mesajlar (`participants` massivi ilə) |

### Təhlükəsizlik siyasətləri (RLS)

`supabase/schema.sql` faylı:

- Giriş etmiş istifadəçilərə üzv kataloqunu, tədbirləri və elanları oxumağa icazə verir.
- Müraciətləri yalnız T1–T3 oxuyur; T4 üçün bu cədvəl ümumiyyətlə qaytarılmır.
- Public əlaqə forması girişsiz müraciət yarada bilər, lakin yalnız
  `source: "sayt"`, `status: "yeni"` və uzunluq yoxlamalarından keçən sənədlər
  üçün. Müraciətləri dəyişmək/silmək yenə də T1–T3 ilə məhdudlaşır.
- Üzv yaratmağı T1/T2-yə, silməyi yalnız T1-ə icazə verir.
- T2-nin tier və vəzifə dəyişməsini məhdudlaşdırır.
- T3-ün müraciət statusunu dəyişməsini, T4-ün isə tədbir/elan yazmasını bloklayır.
- T3-ün yalnız öz tədbirini və ya öz departamentinin tədbirini dəyişməsinə icazə verir.
- Söhbətləri yalnız iştirakçılara açır.
- Köməkçi funksiyalar `private` sxemindədir və PostgREST tərəfindən RPC kimi
  açıqlanmır.

### Vacib məhdudiyyətlər

- Üzv panel tərəfindən silinəndə onun Supabase Authentication hesabı avtomatik
  silinmir. Hesabı **Supabase Dashboard → Authentication → Users** bölməsindən
  əl ilə silin.
- Şifrə sıfırlama interfeysi yoxdur. Şifrəni dəyişmək üçün Supabase Dashboard
  → Authentication → Users → istifadəçi → **Reset password** istifadə edin və
  ya istifadəçiyə yeni şifrə təyin edin.
- Eyni məlumatı iki istifadəçi eyni anda dəyişsə, son yazma qalib gəlir.
  Cədvəllər arası əməliyyatlar atomik deyil (hər cədvəl ayrıca yazılır).
- Elanların tier/departament auditoriyası interfeysdə filtrlənir; RLS səviyyəsində
  bütün giriş etmiş üzvlər elanları oxuya bilər. Gizli elanlar lazımdırsa,
  siyasətləri genişləndirmək tələb olunur.
- Əlaqə forması onlayn çatdırıla bilmədikdə müraciəti yalnız göndərənin
  brauzerində saxlayır və bunu istifadəçiyə bildirir. Belə halda rəsmi e-poçt
  ilə əlaqə saxlanmalıdır.
- Supabase yazma xətaları səssiz udulmur: panel sağ aşağı küncdə toast
  bildirişi göstərir.
- Supabase **free plan**ında layihə uzun müddət aktivlik olmadıqda dayandırıla
  bilər (paused). Canlı sayt üçün bunu nəzərə alın.

## Dizayn

Dərin naviy fon, ağ mürəkkəb və loqodan gələn parlaq mavi vurğu. Tam istiqamət,
tokenlər, imza elementləri və qaydalar: **[UNSLOP.md](UNSLOP.md)**.

```css
--bg:      #000b26;  /* əsas fon */
--surface: #04122e;  /* səth */
--text:    #f7f8fc;  /* əsas mətn */
--text-3:  #7e8da9;  /* mono qeydlər */
--accent:  #0071fe;  /* brend mavisi */
```

- Şriftlər: **IBM Plex Sans** (mətn) və **IBM Plex Mono** (rəqəm, kod, kənar qeydlər).
- Kənarlar hairline (1px); qradiyent, glow və backdrop-blur yoxdur.
- Hamburger menyu yoxdur: dar ekranda **Menyu** düyməsi sağdan açılan drawer-i idarə edir.
- Hero-nun sağında kodla çəkilmiş **iş vərəqi** (öyrən → sına → qur) və title block.
- Haqqımızda səhifəsində rəsmi brend banneri çərçivəli lövhə kimi göstərilir.
- Animasiyalar məqsədlidir (hero stagger, scroll reveal, modal/toast keçidləri) və
  `prefers-reduced-motion` seçimi nəzərə alınır.

Public saytın rəngləri `assets/css/style.css`, panelin rəngləri isə `app/app.css`
faylının əvvəlindəki `:root` blokundadır. Yeni səhifə və ya komponent əlavə etməzdən
əvvəl `UNSLOP.md` checklist-ini tətbiq edin.

## Nəyi redaktə etmək lazımdır

### Əlaqə məlumatları — `assets/js/config.js`

```js
window.ITCLUB_CONFIG = {
  email: "",        // rəsmi e-poçt ünvanı
  instagram: "",    // rəsmi hesab linki
  linkedin: "",
  github: "",
  phone: "",
  supabase: {       // public forma üçün (panel: app/js/config.js)
    url: "https://<layihə>.supabase.co",
    anonKey: "<anon-public-key>"
  }
};
```

`email` boş qaldığı müddətcə əlaqə səhifəsində e-poçt linki göstərilmir. Form isə
müraciəti həmişə brauzer yaddaşına, `supabase` bloku doldurulduqda isə
`applications` cədvəlinə də yazır. `email` doldurulduqda əlaqə məlumatları
siyahısına rəsmi e-poçt linki əlavə olunur və onlayn çatdırılma alınmadıqda
istifadəçiyə həmin ünvan təklif olunur.

### Mətnlər

Mətnlər birbaşa HTML fayllarındadır. Hər səhifənin strukturu eynidir:
`<header>` → `<main>` → `<footer>`.

## Vacib prinsiplər

- Klubun adı həmişə **IT CLUB** kimi yazılır.
- Klub **TGT** ilə əlaqələndirilmir.
- **TGT STK** nəzdində fəaliyyət hər yerdə düzgün qeyd olunur.
- Planlaşdırılan fəaliyyətlər "planlaşdırılır" / "üzərində işlənilir" kimi göstərilir,
  tamamlanmış iş kimi təqdim edilmir.
- Təsdiqlənməmiş layihə, nailiyyət və tərəfdaşlıq əlavə edilmir.

## Yerləşdirmə (deploy)

Sayt və panel statik olduğu üçün aşağıdakılardan biri ilə yayımlana bilər:

- **GitHub Pages** — repo-ya yüklə, `Settings → Pages` bölməsindən aktiv et.
- **Netlify / Vercel** — qovluğu sürüşdür və ya repo-nu qoş; build əmri lazım deyil.
- **Kollecin serveri** — faylları birbaşa `public_html` qovluğuna kopyala.

Panel `app/` alt qovluğunda olduğu üçün ayrıca deploy tələb etmir.

### GitHub Pages addımları

1. Bütün layihə fayllarını repo-nun **kökünə** yüklə (`index.html`, `assets/`,
   `app/`, `README.md`). Alt qovluğa yalnız saytı qoyma — panel də kökə nisbətən
   `app/` yolunda olmalıdır.
2. Repo → **Settings → Pages** → **Source: Deploy from a branch** →
   branch `main`, qovluq `/ (root)` → **Save**.
3. 1–2 dəqiqə sonra sayt bu ünvanda açılır:

   ```
   https://<istifadəçi-adı>.github.io/<repo-adı>/
   ```

   Panel: `https://<istifadəçi-adı>.github.io/<repo-adı>/app/`

   Əgər repo adı `<istifadəçi-adı>.github.io`-dursa, ünvan kökdə olur:
   `https://<istifadəçi-adı>.github.io/` və panel `/app/`.

4. Supabase Dashboard → **Authentication → URL Configuration** bölməsində
   **Site URL** olaraq yayımlanan ünvanı yazın:

   | Sahə | Nümunə |
   |------|--------|
   | Site URL | `https://<istifadəçi-adı>.github.io/<repo-adı>/` |
   | Redirect URLs (əlavə) | `https://<istifadəçi-adı>.github.io/<repo-adı>/app/` |

   Öz domeniniz varsa, həmin domeni də əlavə edin.

5. Repo → **Settings → Pages → Custom domain** ilə öz domeni qoşursansa, repo-ya
   `CNAME` faylı əlavə olunur; yeni domeni Supabase **Site URL** bölməsinə də yaz.
6. GitHub Pages **HTTPS** verir, ona görə Supabase Auth və REST sorğuları
   problemsiz işləyir.

Qeyd: GitHub Pages yalnız statik fayllar verir; Supabase Auth/PostgreSQL sorğuları
birbaşa brauzerdən Supabase-ə gedir. Yeni üzv yaratmaq üçün `create-member`
Edge Function bir dəfə deploy edilməlidir — bu, statik hostinqə mane olmur.
Layihədə Jekyll-ə aid `_` ilə başlayan qovluq yoxdur, ona görə `.nojekyll` faylı
vacib deyil (istəsəniz əlavə etmək zərərsizdir).

**Vacib:** Supabase **anon (public)** açarı brauzer üçün nəzərdə tutulub və public
ola bilər. Təhlükəsizliyi açar deyil, `supabase/schema.sql` faylındakı **RLS
siyasətləri** təmin edir. Ona görə sxemi mütləq tətbiq edin və `config.js`-də
**service_role** açarını heç vaxt saxlamayın.

## Brauzer dəstəyi

Müasir Chrome, Edge, Firefox və Safari. JavaScript söndürüldükdə public saytın
bütün məzmunu görünür — yalnız animasiyalar və panel işləmir.
