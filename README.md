# IT CLUB — rəsmi sayt və klub paneli

Sənaye və Texnologiya Kolleci (ADNSU) nəzdində fəaliyyət göstərən **IT CLUB** üçün
sayt və daxili idarəetmə paneli. Layihə build aləti tələb etmir — bütün fayllar
birbaşa brauzerdə və ya istənilən statik hostinqdə işləyir.

## Nə var?

**Public sayt** — klubun tanıtımı, fəaliyyət istiqamətləri, tədbir formatları,
komanda və əlaqə formu.

**Klub paneli** (`app/`) — üzv idarəetməsi, müraciət inbox-u, tədbirlər, elanlar,
birbaşa mesajlaşma və parametrlər. Panel 4 səviyyəli icazə sistemi ilə işləyir.

Panel iki rejimdə çalışır:

- **Demo rejimi** — Firebase konfiqurasiyası boş olduqda və ya istifadəçi əl ilə
  demo seçdikdə. Məlumat brauzerin `localStorage`-ında saxlanılır və hazır demo
  baza ilə açılır.
- **Firebase rejimi** — `app/js/config.js` doldurulduqda. Giriş Firebase
  Authentication, məlumat isə Firestore ilə işləyir.

Rejimlər arasında keçid:

- Giriş ekranında **“Demo rejimində aç”** / **“Firebase rejiminə qayıt”** düymələri.
- **Parametrlər → Məlumat qatı** bölməsindəki eyni adlı düymələr.
- Ünvan sətri: `app/index.html?mode=demo` və ya `app/index.html?mode=firebase`.
  Seçim `localStorage`-da saxlanılır; parametr tətbiq olunduqdan sonra ünvandan
  silinir.

Demo və Firebase keşi ayrı açarlarda saxlanılır (`itclub.panel.v1` və
`itclub.panel.remote.v1`), ona görə bir rejimin məlumatı digərinə qarışmır.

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
├── assets
│   ├── css/style.css        # public saytın dizaynı
│   ├── js/config.js         # əlaqə məlumatları (redaktə edilməli)
│   ├── js/main.js           # drawer menyu, animasiya, forma
│   └── img/                 # loqo və favicon (SVG)
└── app
    ├── index.html           # panel girişi və tətbiq qabığı
    ├── app.css              # panel dizayn sistemi
    ├── js
    │   ├── config.js        # Firebase konfiqurasiyası
    │   ├── seed.js          # tier/departament siyahıları + demo baza
    │   ├── store.js         # məlumat qatı (localStorage / Firestore keşi)
    │   ├── auth.js          # giriş, Firebase sessiyası və icazə matrisi
    │   ├── firebase.js      # Firebase Auth + Firestore adapteri
    │   ├── ui.js            # modal, toast, ikon, format köməkçiləri
    │   ├── views.js         # panel ekranları
    │   └── app.js           # boot, marşrutlama, sidebar
    └── firebase
        └── firestore.rules  # Firestore təhlükəsizlik qaydaları
```

## Necə açmaq

`index.html` faylını brauzerdə açmaq kifayətdir. Panel üçün `app/index.html`
faylını açın və ya saytın yuxarı sağ küncündəki **Menyu → Klub paneli** linkindən keçin.

> **Vacib:** Firebase Authentication `file://` ünvanında işləmir. Real girişi
> yoxlamaq üçün saytı lokal HTTP server və ya statik hostinq üzərindən açın və
> həmin domeni Firebase Console → Authentication → Settings → Authorized domains
> bölməsinə əlavə edin.

Lokal server tövsiyə olunur:

```powershell
python -m http.server 8000
```

Sonra `http://localhost:8000` ünvanını aç.

## Panel — demo rejimi

`app/js/config.js` boş olduqda panel **demo rejimində** işləyir: bütün məlumat
brauzerin `localStorage`-ında saxlanılır və səhifə yenilənəndə qalır.

### Demo hesablar

| E-poçt | Şifrə | Tier | Rol |
|--------|-------|------|-----|
| `sedr@itclub.demo` | `demo1234` | T1 | Klubun sədri |
| `muavin@itclub.demo` | `demo1234` | T2 | Sədr müavini |
| `koordinator@itclub.demo` | `demo1234` | T3 | Departament koordinatoru |
| `leyla@itclub.demo` | `demo1234` | T4 | Üzv |

Demo məlumatını sıfırlamaq üçün **Parametrlər → Demo məlumatı sıfırla**.

### Tier və icazələr

| Tier | Kimlər | İmkanlar |
|------|--------|----------|
| T1 | Sədr, kollec üzrə təmsilçi | Bütün bölmələr, üzv silmə, parametrlər, müraciət silmə |
| T2 | Sədr müavini, baş katib, kurator | Üzvlər, müraciətlər, tədbirlər, elanlar |
| T3 | Departament koordinatorları | Öz departamenti üzrə tədbirlər, müraciətlərə qeyd və təyinat |
| T4 | Üzvlər | Elanlar, tədbirlər, mesajlar, üzv kataloqu |

Üzvlər bir və ya bir neçə departamentdə ola bilər; departament seçilmədikdə
ümumi üzv sayılır. T4 üzvləri müraciətlər bölməsini və müraciət statistikasını
görmür — bu həm interfeysdə, həm də Firestore oxuma qaydalarında məhdudlaşdırılıb.

### Müraciət axını

Public saytdakı əlaqə formu müraciəti həmişə brauzerin
`itclub.applications.v1` açarına yazır. Əgər `assets/js/config.js` faylında
`firebase` bloku doldurulubsa, forma eyni müraciəti Firestore-un
`applications` kolleksiyasına da göndərir (girişsiz, anonim yazma).

- Onlayn yazma uğurlu olarsa, müraciət bütün cihazlarda panelin inbox-una düşür.
- Onlayn yazma alınmazsa, forma bunu istifadəçiyə bildirir və rəsmi e-poçt ilə
  əlaqə saxlamağı təklif edir.
- Panelə rəhbərlik/koordinator hesabı ilə girəndə brauzerdə qalan müraciətlər
  də inbox-a gətirilir (eyni brauzerdə göndərilibsə).

Panelin inbox bölməsində müraciətə baxmaq, status vermək (yeni → baxılır →
qəbul / rədd), məsul şəxs təyin etmək, daxili qeyd yazmaq və müraciəti üzvə
çevirmək mümkündür.

## Firebase ilə real rejim

### Demo məlumat bazaya köçür? (qısa cavab)

**Xeyr.** `app/js/config.js` doldurulub Firebase aktivləşəndə panel demo məlumatı
yükləmir və `localStorage`-dakı köhnə demo bazanı Firestore-a yazmır. Demo
məlumat yalnız demo rejimində (konfiqurasiya boş olduqda və ya əl ilə demo
seçildikdə) görünür. Əlavə əl ilə silmək lazım deyil; istəsəniz brauzer
yaddaşını təmizləyə bilərsiniz, amma bu vacib deyil.

Firebase rejimində panelin yaratdığı real üzv/tədbir/elan/mesaj məlumatları
Firestore-a yazılır. Public əlaqə forması isə yalnız `assets/js/config.js`
faylında `firebase` bloku doldurulduqda Firestore-a birbaşa yazır.

### Quraşdırma

1. [console.firebase.google.com](https://console.firebase.google.com) üzərində
   layihə yaradın.
2. Layihəyə **Web app** əlavə edin və verilən konfiqurasiyanı götürün.
3. **Authentication → Get started** edin və **Sign-in method → Email/Password**
   bölməsini aktivləşdirin. **Authentication → Settings → Authorized domains**
   bölməsinə `localhost` və saytın real domenini əlavə edin. GitHub Pages
   istifadə edirsinizsə, orada **yalnız host** yazılır: `istifadeci.github.io`
   (repo adı, `/app/` yolu və `https://` olmadan).
4. **Firestore Database** yaradın (production mode).
5. **Firestore Database → Rules** bölməsinə `app/firebase/firestore.rules`
   faylının məzmununu yapışdırıb publish edin.
6. `app/js/config.js` faylını doldurun (panel üçün):

```js
window.ITC_CONFIG = {
  FIREBASE_API_KEY: "<api-key>",
  FIREBASE_AUTH_DOMAIN: "<layihə>.firebaseapp.com",
  FIREBASE_PROJECT_ID: "<layihə>",
  FIREBASE_STORAGE_BUCKET: "<layihə>.appspot.com",
  FIREBASE_MESSAGING_SENDER_ID: "<sender-id>",
  FIREBASE_APP_ID: "<app-id>"
};
```

   Public əlaqə formasının birbaşa Firestore-a yazması üçün eyni dəyərləri
   `assets/js/config.js` faylındakı `firebase` blokuna da yazın:

```js
firebase: {
  apiKey: "<api-key>",
  authDomain: "<layihə>.firebaseapp.com",
  projectId: "<layihə>",
  storageBucket: "<layihə>.appspot.com",
  messagingSenderId: "<sender-id>",
  appId: "<app-id>"
}
```

7. **Authentication → Users → Add user** ilə ilk idarəçi hesabını yaradın
   (e-poçt + şifrə).
8. Panelə həmin hesabla girin. Firestore-da heç bir üzv profili yoxdursa, ilk
   giriş avtomatik **T1** profili yaradır.
9. Qalan üzvləri paneldən **Üzvlər → Yeni üzv** ilə əlavə edin. Panel həm
   Firestore profilini, həm də Firebase Authentication hesabını yaradır.

> İlk T1 profili yaradıldıqdan sonra profili olmayan başqa Firebase Auth
> istifadəçisi panelə buraxılmır. Ona görə üzvləri paneldən və ya T1/T2
> tərəfindən yaratmaq lazımdır.

### Giriş xətaları və diaqnostika

Panel Firebase xətalarını Azərbaycan dilində, səbəb və həll yolu ilə göstərir.
Ən çox rast gəlinənlər:

| Xəta | Səbəb | Həll |
|------|-------|------|
| `auth/permission-denied-on-the-service` (HTTP 403, `ACCESS_DENIED`) | Firebase/Google Cloud layihəsi dayandırılıb, silinib və ya Identity Toolkit API söndürülüb | Firebase Console → Authentication bölməsini açın; Google Cloud Console → APIs & Services → Identity Toolkit API-ni aktivləşdirin; API açarının məhdudiyyətlərini yoxlayın |
| `auth/unauthorized-domain` | Panelin açıldığı domen icazəli deyil | Firebase Console → Authentication → Settings → Authorized domains bölməsinə domeni əlavə edin (lokal test üçün `localhost`) |
| `auth/configuration-not-found` | Layihədə Authentication hələ qurulmayıb | Firebase Console → Authentication → **Get started** → Email/Password aktivləşdirin |
| `auth/invalid-api-key` / `api-key-not-valid` | `config.js`-dəki açar səhvdir | Firebase Console → Project settings → Web app konfiqurasiyasını yenidən köçürün |
| `auth/operation-not-allowed` | Email/Password girişi aktiv deyil | Authentication → Sign-in method → Email/Password → Enable |
| `auth/internal-error` | Müvəqqəti Firebase xətası | Bir az sonra yenidən cəhd edin |
| Firestore `permission-denied` | Qaydalar publish edilməyib və ya Firestore API əlçatan deyil | `app/firebase/firestore.rules` faylını publish edin; Google Cloud Console → Firestore API-ni yoxlayın |
| Firestore `failed-precondition` | Baza yaradılmayıb və ya indeks tələb olunur | Firebase Console → Firestore Database yaradın / indeksləri qurun |
| Firestore `deadline-exceeded` / “cavab vermədi” | Baza yoxdur, qaydalar publish edilməyib və ya şəbəkə cavab vermir | Firestore Database yaradın, qaydaları publish edin; giriş maksimum 12 saniyə gözləyir |

Qeyd: hazırkı `stkitclub-site` konfiqurasiyası ilə **Authentication artıq
əlçatandır**, lakin Firestore `The database (default) does not exist for project
stkitclub-site` xətası qaytarır. Yəni girişin tam işləməsi üçün:

1. Firebase Console → **Firestore Database → Create database** (production mode).
2. `app/firebase/firestore.rules` qaydalarını publish edin.
3. **Authentication → Users → Add user** ilə ilk hesabı yaradın.

Bundan sonra panelə həmin hesabla daxil olun; ilk giriş avtomatik T1 profili
yaradacaq. Əvvəlki `itclub-site` layihəsi isə `403 ACCESS_DENIED` verirdi
(layihə bloklanmışdı) və frontend kodu ilə düzəldilə bilməzdi.

### Firestore kolleksiyaları

| Kolleksiya | Məzmun |
|------------|--------|
| `members` | Üzvlər; sənəd ID-si Firebase Auth UID ilə eynidir |
| `applications` | Müraciətlər və daxili qeydlər |
| `events` | Tədbirlər |
| `announcements` | Elanlar |
| `conversations` | Söhbətlər və mesajlar (`participants` massivi ilə) |

Bütün kolleksiyalar ilk yazma zamanı avtomatik yaranır. Ayrıca SQL və ya
migrasiya faylı lazım deyil.

### Təhlükəsizlik qaydaları

`app/firebase/firestore.rules` faylı:

- Giriş etmiş istifadəçilərə üzv kataloqunu, tədbirləri və elanları oxumağa icazə verir.
- Müraciətləri yalnız T1–T3 oxuyur; T4 üçün bu kolleksiya ümumiyyətlə çəkilmir.
- Public əlaqə forması girişsiz müraciət yarada bilər, lakin yalnız
  `source: "sayt"`, `status: "yeni"` və uzunluq yoxlamalarından keçən sənədlər
  üçün. Müraciətləri dəyişmək/silmək yenə də T1–T3 ilə məhdudlaşır.
- Üzv yaratmağı T1/T2-yə, silməyi yalnız T1-ə icazə verir.
- T2-nin tier və vəzifə dəyişməsini məhdudlaşdırır.
- T3-ün müraciət statusunu dəyişməsini, T4-ün isə tədbir/elan yazmasını bloklayır.
- Söhbətləri yalnız iştirakçılara açır.

### Vacib məhdudiyyətlər

- Üzv panel tərəfindən silinəndə onun Firebase Authentication hesabı avtomatik
  silinmir (brauzerdən Auth istifadəçisi silmək mümkün deyil). Hesabı
  **Firebase Console → Authentication → Users** bölməsindən əl ilə silin.
- E-poçt və şifrə Firebase Authentication-da idarə olunur. Paneldə e-poçt
  dəyişdirilmir; Firebase rejimində giriş ekranındakı **“Şifrəmi unutdum”**
  düyməsi sıfırlama linki göndərir.
- Eyni məlumatı iki istifadəçi eyni anda dəyişsə, son yazma qalib gəlir.
- Elanların tier/departament auditoriyası interfeysdə filtrlənir; Firestore
  səviyyəsində bütün giriş etmiş üzvlər elanları oxuya bilər. Gizli elanlar
  lazımdırsa, qaydaları genişləndirmək tələb olunur.
- Əlaqə forması onlayn çatdırıla bilmədikdə müraciəti yalnız göndərənin
  brauzerində saxlayır və bunu istifadəçiyə bildirir. Belə halda rəsmi e-poçt
  ilə əlaqə saxlanmalıdır.
- Firestore yazma xətaları artıq səssiz udulmur: panel sağ aşağı küncdə toast
  bildirişi göstərir.

## Dizayn

Tünd gecə fonu, isti off-white mətn və tək cyan vurğu:

```css
--bg: #070b13;        /* əsas fon */
--surface: #0b1018;   /* kart səthi */
--text: #f0ece3;      /* əsas mətn */
--accent: #3fd0e0;    /* vurğu rəngi */
--amber: #e0a458;     /* nadir diqqət rəngi */
```

- Şriftlər: **Inter** (mətn) və **JetBrains Mono** (rəqəm, akronim, kod).
- Kənarlar hairline (1px, mətn rənginin 8%-i); qradiyent-qlow effektləri yoxdur.
- Hamburger menyu yoxdur: hər ölçüdə **Menyu** düyməsi sağdan açılan drawer-i idarə edir.
- Animasiyalar məqsədlidir (hero stagger, scroll reveal, modal/toast keçidləri) və
  `prefers-reduced-motion` seçimi nəzərə alınır.

Public saytın rəngləri `assets/css/style.css`, panelin rəngləri isə `app/app.css`
faylının əvvəlindəki `:root` blokundadır.

## Nəyi redaktə etmək lazımdır

### Əlaqə məlumatları — `assets/js/config.js`

```js
window.ITCLUB_CONFIG = {
  email: "",        // rəsmi e-poçt ünvanı
  instagram: "",    // rəsmi hesab linki
  linkedin: "",
  github: "",
  phone: ""
};
```

`email` boş qaldığı müddətcə əlaqə səhifəsində e-poçt linki göstərilmir. Form isə
müraciəti həmişə brauzer yaddaşına, Firebase konfiqurasiyası olduqda isə
Firestore-a da yazır. `email` doldurulduqda əlaqə məlumatları siyahısına rəsmi
e-poçt linki əlavə olunur və onlayn çatdırılma alınmadıqda istifadəçiyə həmin
ünvan təklif olunur.

### Mətnlər

Mətnlər birbaşa HTML fayllarındadır. Hər səhifənin strukturu eynidir:
`<header>` → `<main>` → `<footer>`.

## Vacib prinsiplər

- Klubun adı həmişə **IT CLUB** kimi yazılır.
- Klub **TGT** ilə əlaqələndirilmir.
- **AZEDEV** dəstəyi hər yerdə düzgün qeyd olunur.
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

4. **Firebase Console → Authentication → Settings → Authorized domains**
   bölməsinə **domeni** əlavə et:

   | Nə əlavə etmək lazımdır | Nümunə |
   |-------------------------|--------|
   | Yalnız host (repo adı və yol olmadan) | `stkitclub.github.io` |
   | Öz domeniniz varsa (`CNAME`) | `itclub.example.az` |

   `https://` və repo adını yazmaq lazım deyil — Firebase yalnız domeni yoxlayır.

5. Repo → **Settings → Pages → Custom domain** ilə öz domeni qoşursansa, repo-ya
   `CNAME` faylı əlavə olunur; həmin domeni də yuxarıdaki siyahıya əlavə et.
6. GitHub Pages **HTTPS** verir, ona görə Firebase Authentication `file://`
   problemi burada yaranmır.

Qeyd: GitHub Pages yalnız statik fayllar verir; Firestore/Auth sorğuları birbaşa
brauzerdən Firebase-ə gedir, buna görə server tərəfli kod lazım deyil. Layihədə
Jekyll-ə aid `_` ilə başlayan qovluq yoxdur, ona görə `.nojekyll` faylı vacib
deyil (istəsəniz əlavə etmək zərərsizdir).

**Vacib:** Firebase API açarı brauzer üçün nəzərdə tutulub və public ola bilər.
Təhlükəsizliyi API açarı deyil, `firestore.rules` qaydaları təmin edir. Ona görə
qaydaları mütləq publish edin və `config.js`-də service account açarı saxlamayın.

## Brauzer dəstəyi

Müasir Chrome, Edge, Firefox və Safari. JavaScript söndürüldükdə public saytın
bütün məzmunu görünür — yalnız animasiyalar və panel işləmir.
