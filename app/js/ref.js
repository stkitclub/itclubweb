/* IT CLUB paneli — istinad məlumatları (tier, departament, statuslar) */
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
