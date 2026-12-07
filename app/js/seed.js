/* IT CLUB paneli — istinad məlumatları və demo baza */
window.ITC = window.ITC || {};

ITC.ref = {
  tiers: [
    { id: 1, name: "Ali rəhbərlik", roles: ["Klubun sədri", "Kollec üzrə təmsilçi"] },
    { id: 2, name: "Rəhbərlik", roles: ["Sədr müavini", "Baş katib", "Kurator müəllim"] },
    { id: 3, name: "Koordinatorlar", roles: ["Departament koordinatoru"] },
    { id: 4, name: "Üzvlər", roles: ["Üzv"] }
  ],

  departments: [
    { id: "proqramlashdirma", name: "Proqramlaşdırma" },
    { id: "dizayn", name: "Dizayn" },
    { id: "sebeke", name: "Şəbəkə və sistemlər" },
    { id: "kiber", name: "Kibertəhlükəsizlik" },
    { id: "medya", name: "Media və kontent" },
    { id: "teskilat", name: "Təşkilat və tədbirlər" }
  ],

  categories: [
    { id: "qeydiyyat", name: "Qeydiyyat" },
    { id: "tedbir", name: "Tədbir təklifi" },
    { id: "layihe", name: "Layihə ideyası" },
    { id: "emekdasliq", name: "Əməkdaşlıq" },
    { id: "diger", name: "Digər" }
  ],

  applicationStatus: [
    { id: "yeni", name: "Yeni", tone: "amber" },
    { id: "baxilir", name: "Baxılır", tone: "accent" },
    { id: "qebul", name: "Qəbul edildi", tone: "green" },
    { id: "red", name: "Rədd edildi", tone: "red" }
  ],

  eventStatus: [
    { id: "planlasdirilir", name: "Planlaşdırılır", tone: "amber" },
    { id: "tesdiqlendi", name: "Təsdiqləndi", tone: "green" },
    { id: "kecirildi", name: "Keçirildi", tone: "muted" },
    { id: "legv", name: "Ləğv edildi", tone: "red" }
  ],

  eventTypes: [
    { id: "telim", name: "Təlim" },
    { id: "gorus", name: "Görüş" },
    { id: "layihe", name: "Layihə işi" },
    { id: "icma", name: "İcma" }
  ],

  memberStatus: [
    { id: "aktiv", name: "Aktiv", tone: "green" },
    { id: "gozlemede", name: "Gözləmədə", tone: "amber" },
    { id: "deaktiv", name: "Deaktiv", tone: "muted" }
  ],

  tier: function (id) {
    return ITC.ref.tiers.filter(function (t) { return t.id === Number(id); })[0] || ITC.ref.tiers[3];
  },

  department: function (id) {
    return ITC.ref.departments.filter(function (d) { return d.id === id; })[0] || null;
  },

  departmentName: function (id) {
    var d = ITC.ref.department(id);
    return d ? d.name : "Ümumi";
  },

  category: function (id) {
    return ITC.ref.categories.filter(function (c) { return c.id === id; })[0] || ITC.ref.categories[4];
  },

  status: function (list, id) {
    return list.filter(function (s) { return s.id === id; })[0] || list[0];
  }
};

ITC.seed = {
  build: function () {
    var now = new Date();
    var day = 86400000;

    function ago(days, hours) {
      return new Date(now.getTime() - days * day - (hours || 0) * 3600000).toISOString();
    }

    function ahead(days) {
      var d = new Date(now.getTime() + days * day);
      return d.toISOString().slice(0, 10);
    }

    var members = [
      {
        id: "m1", name: "Aysel Quliyeva", email: "sedr@itclub.demo", password: "demo1234",
        phone: "+994 50 000 00 01", tier: 1, role: "Klubun sədri",
        departments: ["teskilat", "proqramlashdirma"], status: "aktiv",
        joinedAt: "2025-09-15", note: "Klubun ümumi koordinasiyası və rəhbərliyi."
      },
      {
        id: "m2", name: "Kamran Əliyev", email: "temsilci@itclub.demo", password: "demo1234",
        phone: "+994 50 000 00 02", tier: 1, role: "Kollec üzrə təmsilçi",
        departments: ["teskilat"], status: "aktiv",
        joinedAt: "2025-09-15", note: "Kollecdaxili təmsilçilik və rəsmi əlaqələr."
      },
      {
        id: "m3", name: "Nərmin Hüseynova", email: "muavin@itclub.demo", password: "demo1234",
        phone: "+994 50 000 00 03", tier: 2, role: "Sədr müavini",
        departments: ["teskilat", "medya"], status: "aktiv",
        joinedAt: "2025-10-02", note: "Tədbirlərin planlaşdırılması və komanda işinin əlaqələndirilməsi."
      },
      {
        id: "m4", name: "Tural Məmmədov", email: "katib@itclub.demo", password: "demo1234",
        phone: "+994 50 000 00 04", tier: 2, role: "Baş katib",
        departments: ["teskilat"], status: "aktiv",
        joinedAt: "2025-10-02", note: "Sənədləşmə, qeydiyyat və daxili kommunikasiya."
      },
      {
        id: "m5", name: "Səbinə Rzayeva", email: "kurator@itclub.demo", password: "demo1234",
        phone: "+994 50 000 00 05", tier: 2, role: "Kurator müəllim",
        departments: ["teskilat"], status: "aktiv",
        joinedAt: "2025-09-20", note: "Klubun tədris fəaliyyətinə kurator dəstəyi."
      },
      {
        id: "m6", name: "Elvin Cəfərov", email: "koordinator@itclub.demo", password: "demo1234",
        phone: "+994 50 000 00 06", tier: 3, role: "Departament koordinatoru",
        departments: ["proqramlashdirma"], status: "aktiv",
        joinedAt: "2025-11-10", note: "Proqramlaşdırma istiqaməti üzrə məşğələlər."
      },
      {
        id: "m7", name: "Aytac İsmayılova", email: "aytac@itclub.demo", password: "demo1234",
        phone: "+994 50 000 00 07", tier: 3, role: "Departament koordinatoru",
        departments: ["dizayn", "medya"], status: "aktiv",
        joinedAt: "2025-11-10", note: "Dizayn istiqaməti və vizual materiallar."
      },
      {
        id: "m8", name: "Rəşad Nəbiyev", email: "resad@itclub.demo", password: "demo1234",
        phone: "+994 50 000 00 08", tier: 3, role: "Departament koordinatoru",
        departments: ["kiber", "sebeke"], status: "aktiv",
        joinedAt: "2026-01-14", note: "Şəbəkə və kibertəhlükəsizlik üzrə praktiki məşğələlər."
      },
      {
        id: "m9", name: "Leyla Səfərova", email: "leyla@itclub.demo", password: "demo1234",
        phone: "+994 50 000 00 09", tier: 4, role: "Üzv",
        departments: ["proqramlashdirma", "dizayn"], status: "aktiv",
        joinedAt: "2026-02-03", note: ""
      },
      {
        id: "m10", name: "Orxan Vəliyev", email: "orxan@itclub.demo", password: "demo1234",
        phone: "+994 50 000 00 10", tier: 4, role: "Üzv",
        departments: ["sebeke"], status: "aktiv",
        joinedAt: "2026-02-17", note: ""
      },
      {
        id: "m11", name: "Gülnar Əhmədova", email: "gulnar@itclub.demo", password: "demo1234",
        phone: "+994 50 000 00 11", tier: 4, role: "Üzv",
        departments: ["medya"], status: "aktiv",
        joinedAt: "2026-03-05", note: ""
      },
      {
        id: "m12", name: "Murad Xəlilov", email: "murad@itclub.demo", password: "demo1234",
        phone: "+994 50 000 00 12", tier: 4, role: "Üzv",
        departments: [], status: "aktiv",
        joinedAt: "2026-03-22", note: "Ümumi istiqamət üzrə iştirak edir."
      },
      {
        id: "m13", name: "Zəhra Abbasova", email: "zehre@itclub.demo", password: "demo1234",
        phone: "+994 50 000 00 13", tier: 4, role: "Üzv",
        departments: ["proqramlashdirma", "kiber"], status: "aktiv",
        joinedAt: "2026-04-08", note: ""
      },
      {
        id: "m14", name: "Fərid Qasımov", email: "ferid@itclub.demo", password: "demo1234",
        phone: "+994 50 000 00 14", tier: 4, role: "Üzv",
        departments: ["teskilat"], status: "gozlemede",
        joinedAt: "2026-11-28", note: "Müraciət əsasında əlavə edilib, təsdiq gözləyir."
      }
    ];

    var applications = [
      {
        id: "a1", category: "qeydiyyat", name: "Nihad Rüstəmov", email: "nihad.rustemov@mail.example",
        subject: "Kluba üzv olmaq istəyirəm", message:
          "Salam. 2-ci kurs tələbəsiyəm, proqramlaşdırma ilə 6 aydır məşğulam. Klubun praktiki məşğələlərində iştirak etmək istəyirəm. Boş yer varsa, qoşulmaq istərdim.",
        status: "yeni", priority: "yuksek", source: "sayt", createdAt: ago(0, 3),
        assignee: null, notes: []
      },
      {
        id: "a2", category: "tedbir", name: "Aysu Kərimova", email: "aysu.kerimova@mail.example",
        subject: "UI/UX üzrə praktiki görüş təklifi", message:
          "Klubda Figma ilə interfeys dizaynı üzrə qısa praktiki görüş keçirməyi təklif edirəm. Mövzunu 2 saatlıq formatda hazırlaya bilərəm. Tarix və məkanı birlikdə müəyyənləşdirə bilərik.",
        status: "baxilir", priority: "normal", source: "sayt", createdAt: ago(1, 5),
        assignee: "m3", notes: [
          { id: "n1", authorId: "m3", body: "Mövzu uyğundur. Aytac ilə formatı dəqiqləşdirmək lazımdır.", at: ago(1, 2) }
        ]
      },
      {
        id: "a3", category: "layihe", name: "Cavid Əliyev", email: "cavid.aliyev@mail.example",
        subject: "Kollecdaxili dərs cədvəli ideyası", message:
          "Tələbələr üçün qrup cədvəllərini bir yerdə göstərən sadə veb tətbiq ideyam var. Klub komandası ilə birlikdə prototip hazırlaya bilərik. İdeyanı müzakirə etmək istərdim.",
        status: "yeni", priority: "normal", source: "sayt", createdAt: ago(2, 1),
        assignee: null, notes: []
      },
      {
        id: "a4", category: "emekdasliq", name: "Rəna Məlikova", email: "rena.melikova@company.example",
        subject: "Şirkət təqdimatı və mentorluq", message:
          "Təmsil etdiyim şirkət IT CLUB ilə əməkdaşlıq çərçivəsində tələbələr üçün mentorluq sessiyası və karyera söhbəti keçirməyi təklif edir. Format və tarixləri müzakirə edə bilərik.",
        status: "yeni", priority: "yuksek", source: "sayt", createdAt: ago(3, 6),
        assignee: null, notes: []
      },
      {
        id: "a5", category: "tedbir", name: "Elçin Həsənov", email: "elcin.hesenov@mail.example",
        subject: "Kibertəhlükəsizlik üzrə mini turnir", message:
          "Başlanğıc səviyyəli kibertəhlükəsizlik mini turniri təşkil etməyi təklif edirəm. Tapşırıqları hazırlamağa kömək edə bilərəm.",
        status: "qebul", priority: "normal", source: "sayt", createdAt: ago(5, 4),
        assignee: "m8", notes: [
          { id: "n2", authorId: "m8", body: "Format müzakirə olundu, tədbir planına salınır.", at: ago(4, 3) }
        ]
      },
      {
        id: "a6", category: "diger", name: "Anonim", email: "anonim@mail.example",
        subject: "Saytla bağlı təklif", message:
          "Saytda tədbirlər bölməsində keçmiş tədbirlərin materialları da olsa yaxşı olar.",
        status: "red", priority: "asagi", source: "sayt", createdAt: ago(7, 2),
        assignee: "m4", notes: [
          { id: "n3", authorId: "m4", body: "Hazırda keçirilmiş tədbir yoxdur; material dərc etmək üçün əsas yoxdur.", at: ago(6, 1) }
        ]
      },
      {
        id: "a7", category: "qeydiyyat", name: "Səma Babayeva", email: "sema.babayeva@mail.example",
        subject: "Dizayn istiqamətinə qoşulmaq", message:
          "Qrafik dizaynla maraqlanıram, portfolio üzərində işləyirəm. Klubun media və dizayn komandasına qoşulmaq istərdim.",
        status: "baxilir", priority: "normal", source: "sayt", createdAt: ago(1, 9),
        assignee: "m7", notes: []
      }
    ];

    var events = [
      {
        id: "e1", title: "Klubla tanışlıq görüşü", type: "gorus",
        date: ahead(6), time: "15:00", place: "Kollec akt zalı",
        status: "planlasdirilir", capacity: 60, departments: [],
        description: "Klubun fəaliyyət istiqamətləri, iştirak imkanları və ilk addımlar barədə açıq görüş.",
        createdAt: ago(4, 2), authorId: "m3"
      },
      {
        id: "e2", title: "Proqramlaşdırmaya ilk addım", type: "telim",
        date: ahead(12), time: "16:00", place: "Kompüter laboratoriyası 2",
        status: "planlasdirilir", capacity: 24, departments: ["proqramlashdirma"],
        description: "Dəyişənlər, şərtlər və dövrlər üzrə praktiki başlanğıc məşğələsi. Baza biliyi tələb olunmur.",
        createdAt: ago(3, 1), authorId: "m6"
      },
      {
        id: "e3", title: "Şəbəkə əsasları: praktiki baxış", type: "telim",
        date: ahead(18), time: "17:00", place: "Laboratoriya 1",
        status: "tesdiqlendi", capacity: 20, departments: ["sebeke"],
        description: "IP ünvanlama, marşrutlama və kiçik şəbəkənin qurulması üzrə praktiki sessiya.",
        createdAt: ago(6, 3), authorId: "m8"
      },
      {
        id: "e4", title: "Komanda günü: ideya emalı", type: "icma",
        date: ahead(25), time: "14:00", place: "Klub otağı",
        status: "planlasdirilir", capacity: 30, departments: [],
        description: "Toplanmış layihə ideyalarının müzakirəsi və komandaların formalaşdırılması.",
        createdAt: ago(2, 5), authorId: "m1"
      }
    ];

    var announcements = [
      {
        id: "an1", title: "Klubun ilk tanışlıq görüşü planlaşdırılır",
        body: "İlk tanışlıq görüşü üçün tarix və məkan dəqiqləşdirilir. Görüşdə fəaliyyət istiqamətləri, məşğələ formatı və qoşulma qaydası izah olunacaq. Dəqiq tarix təsdiqləndikdən sonra ayrıca elan ediləcək.",
        tiers: [], departments: [], pinned: true,
        createdAt: ago(2, 2), authorId: "m1"
      },
      {
        id: "an2", title: "Proqramlaşdırma qrupu üçün ilk məşğələ",
        body: "Proqramlaşdırma istiqaməti üzrə ilk praktiki məşğələnin hazırlığına başlanılıb. İştirak üçün əvvəlcədən qeydiyyat tələb olunacaq. Məşğələ proqramı komanda tərəfindən hazırlanır.",
        tiers: [1, 2, 3, 4], departments: ["proqramlashdirma"], pinned: false,
        createdAt: ago(4, 1), authorId: "m6"
      },
      {
        id: "an3", title: "Rəhbərlik iclası — gündəlik",
        body: "Növbəti rəhbərlik iclasında müraciətlərin bölgüsü, tədbir təqvimi və departament hesabatları müzakirə olunacaq. İclas saatı daxili kanalda dəqiqləşdiriləcək.",
        tiers: [1, 2], departments: [], pinned: false,
        createdAt: ago(1, 4), authorId: "m3"
      }
    ];

    var conversations = [
      {
        id: "c1", participants: ["m1", "m3"],
        messages: [
          { id: "msg1", from: "m3", body: "Salam. Tanışlıq görüşü üçün akt zalının mövcudluğunu dəqiqləşdirdim.", at: ago(1, 7), readBy: ["m3", "m1"] },
          { id: "msg2", from: "m1", body: "Yaxşıdır. Tarixi həftənin sonuna saxlayırıq, elanı hazırlayın.", at: ago(1, 6), readBy: ["m1"] },
          { id: "msg3", from: "m3", body: "Elan mətni hazırdır, baxış üçün göndərirəm.", at: ago(0, 2), readBy: ["m3"] }
        ]
      },
      {
        id: "c2", participants: ["m1", "m6"],
        messages: [
          { id: "msg4", from: "m6", body: "İlk proqramlaşdırma məşğələsinin planını hazırladım. Laboratoriya 2 üçün icazə lazımdır.", at: ago(2, 3), readBy: ["m6", "m1"] },
          { id: "msg5", from: "m1", body: "Planı aç, baxım. Laboratoriya məsələsini sabah dəqiqləşdirərik.", at: ago(2, 2), readBy: ["m1", "m6"] }
        ]
      },
      {
        id: "c3", participants: ["m1", "m7"],
        messages: [
          { id: "msg6", from: "m7", body: "Elanlar üçün vizual şablon hazırlayıram. Rəng yanaşmasını klub paletinə uyğunlaşdırıram.", at: ago(0, 5), readBy: ["m7"] }
        ]
      },
      {
        id: "c4", participants: ["m1", "m9"],
        messages: [
          { id: "msg7", from: "m9", body: "Salam. Dizayn komandasına qoşulmaq istəyirəm, portfoliom hazırdır.", at: ago(0, 6), readBy: ["m9", "m1"] },
          { id: "msg8", from: "m1", body: "Salam, Leyla. Portfolionu göndər, komanda ilə tanış edək.", at: ago(0, 4), readBy: ["m1"] }
        ]
      }
    ];

    return {
      version: 1,
      members: members,
      applications: applications,
      events: events,
      announcements: announcements,
      conversations: conversations
    };
  }
};
