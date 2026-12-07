/* IT CLUB paneli — məlumat qatı (localStorage) */
window.ITC = window.ITC || {};

ITC.store = (function () {
  "use strict";

  var DEMO_KEY = "itclub.panel.v1";
  var REMOTE_KEY = "itclub.panel.remote.v1";
  var DEMO_SESSION_KEY = "itclub.session.v1";
  var REMOTE_SESSION_KEY = "itclub.session.remote.v1";
  var SITE_KEY = "itclub.applications.v1";

  var memory = {};
  var listeners = [];
  var available = true;

  /* Demo və Firebase keşi ayrı açarlarda saxlanılır ki, rejim dəyişəndə
     bir rejimin məlumatı digərinə sızmasın. */
  function key() {
    return remoteMode() ? REMOTE_KEY : DEMO_KEY;
  }

  function sessionKey() {
    return remoteMode() ? REMOTE_SESSION_KEY : DEMO_SESSION_KEY;
  }

  function read(key) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return memory[key] || null;
    }
  }

  function write(key, value) {
    memory[key] = value;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      available = false;
    }
  }

  function remoteMode() {
    return !!(ITC.config && ITC.config.useFirebase && ITC.config.useFirebase());
  }

  function emptyState() {
    return {
      version: 1,
      members: [],
      applications: [],
      events: [],
      announcements: [],
      conversations: []
    };
  }

  function normalizeState(data) {
    var out = emptyState();
    ["members", "applications", "events", "announcements", "conversations"].forEach(function (key2) {
      out[key2] = data && Array.isArray(data[key2]) ? data[key2] : [];
    });

    /* Firestore-dan gələn sənədlərdə bəzi massivlər olmaya bilər.
       Görünüşlərin hər yerdə massiv gözləməsi üçün burada tamamlayırıq. */
    out.members.forEach(function (m) {
      m.tier = Number(m.tier) || 4;
      m.departments = Array.isArray(m.departments) ? m.departments : [];
      m.status = m.status || "aktiv";
    });
    out.applications.forEach(function (a) {
      a.notes = Array.isArray(a.notes) ? a.notes : [];
    });
    out.events.forEach(function (e) {
      e.departments = Array.isArray(e.departments) ? e.departments : [];
    });
    out.announcements.forEach(function (a) {
      a.tiers = Array.isArray(a.tiers) ? a.tiers.map(Number) : [];
      a.departments = Array.isArray(a.departments) ? a.departments : [];
    });
    out.conversations.forEach(function (c) {
      c.participants = Array.isArray(c.participants) ? c.participants : [];
      c.messages = Array.isArray(c.messages) ? c.messages : [];
      c.messages.forEach(function (m) {
        m.readBy = Array.isArray(m.readBy) ? m.readBy : [];
      });
    });

    return out;
  }

  function load() {
    if (remoteMode()) return emptyState();
    var saved = read(key());
    if (saved && saved.version) return normalizeState(saved);
    var fresh = ITC.seed.build();
    write(key(), fresh);
    return fresh;
  }

  var state = load();

  function persist() {
    write(key(), state);
    listeners.forEach(function (fn) {
      try { fn(state); } catch (err) { /* səssiz */ }
    });
    if (remoteMode() && ITC.firebase && ITC.firebase.queueSave) {
      ITC.firebase.queueSave(state);
    }
  }

  function uid(prefix) {
    return prefix + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  var api = {
    available: function () { return available; },

    all: function () { return state; },

    subscribe: function (fn) {
      listeners.push(fn);
      return function () {
        listeners = listeners.filter(function (item) { return item !== fn; });
      };
    },

    update: function (fn) {
      fn(state);
      persist();
      return state;
    },

    /* Firebase-dən gələn məlumatı lokal keşə yazır; geri yazmağı tetikləmir. */
    hydrate: function (data) {
      state = normalizeState(data);
      write(key(), state);
      if (remoteMode() && ITC.firebase && ITC.firebase.setBaseline) {
        ITC.firebase.setBaseline(state);
      }
      listeners.forEach(function (fn) {
        try { fn(state); } catch (err) { /* səssiz */ }
      });
      return state;
    },

    isRemote: remoteMode,

    /* ---------- Sessiya ---------- */
    session: function () {
      return read(sessionKey());
    },

    setSession: function (memberId) {
      if (!memberId) {
        memory[sessionKey()] = null;
        try { window.localStorage.removeItem(sessionKey()); } catch (err) { /* səssiz */ }
        return;
      }
      write(sessionKey(), { memberId: memberId, at: new Date().toISOString() });
    },

    /* ---------- Üzvlər ---------- */
    member: function (id) {
      return state.members.filter(function (m) { return m.id === id; })[0] || null;
    },

    memberByEmail: function (email) {
      var value = String(email || "").trim().toLowerCase();
      return state.members.filter(function (m) {
        return String(m.email || "").toLowerCase() === value;
      })[0] || null;
    },

    addMember: function (data) {
      var member = Object.assign({
        id: uid("m"),
        name: "", email: "", password: "demo1234", phone: "",
        tier: 4, role: "Üzv", departments: [], status: "aktiv",
        joinedAt: new Date().toISOString().slice(0, 10), note: ""
      }, data);
      state.members.push(member);
      persist();
      return member;
    },

    updateMember: function (id, patch) {
      var member = api.member(id);
      if (!member) return null;
      Object.assign(member, patch);
      persist();
      return member;
    },

    removeMember: function (id) {
      state.members = state.members.filter(function (m) { return m.id !== id; });
      state.conversations = state.conversations.filter(function (c) {
        return c.participants.indexOf(id) === -1;
      });
      persist();
    },

    /* ---------- Müraciətlər ---------- */
    application: function (id) {
      return state.applications.filter(function (a) { return a.id === id; })[0] || null;
    },

    addApplication: function (data) {
      var app = Object.assign({
        id: uid("a"),
        category: "diger", name: "", email: "", subject: "", message: "",
        status: "yeni", priority: "normal", source: "panel",
        createdAt: new Date().toISOString(), assignee: null, notes: []
      }, data);
      state.applications.unshift(app);
      persist();
      return app;
    },

    updateApplication: function (id, patch) {
      var app = api.application(id);
      if (!app) return null;
      Object.assign(app, patch);
      persist();
      return app;
    },

    addApplicationNote: function (id, authorId, body) {
      var app = api.application(id);
      if (!app || !body.trim()) return null;
      app.notes = app.notes || [];
      app.notes.push({
        id: uid("n"), authorId: authorId, body: body.trim(),
        at: new Date().toISOString()
      });
      persist();
      return app;
    },

    removeApplication: function (id) {
      state.applications = state.applications.filter(function (a) { return a.id !== id; });
      persist();
    },

    /* ---------- Tədbirlər ---------- */
    event: function (id) {
      return state.events.filter(function (e) { return e.id === id; })[0] || null;
    },

    addEvent: function (data) {
      var item = Object.assign({
        id: uid("e"), title: "", type: "telim", date: "", time: "",
        place: "", status: "planlasdirilir", capacity: 20, departments: [],
        description: "", createdAt: new Date().toISOString(), authorId: null
      }, data);
      state.events.push(item);
      persist();
      return item;
    },

    updateEvent: function (id, patch) {
      var item = api.event(id);
      if (!item) return null;
      Object.assign(item, patch);
      persist();
      return item;
    },

    removeEvent: function (id) {
      state.events = state.events.filter(function (e) { return e.id !== id; });
      persist();
    },

    /* ---------- Elanlar ---------- */
    announcement: function (id) {
      return state.announcements.filter(function (a) { return a.id === id; })[0] || null;
    },

    addAnnouncement: function (data) {
      var item = Object.assign({
        id: uid("an"), title: "", body: "", tiers: [], departments: [],
        pinned: false, createdAt: new Date().toISOString(), authorId: null
      }, data);
      state.announcements.unshift(item);
      persist();
      return item;
    },

    updateAnnouncement: function (id, patch) {
      var item = api.announcement(id);
      if (!item) return null;
      Object.assign(item, patch);
      persist();
      return item;
    },

    removeAnnouncement: function (id) {
      state.announcements = state.announcements.filter(function (a) { return a.id !== id; });
      persist();
    },

    /* ---------- Mesajlar ---------- */
    conversationsFor: function (memberId) {
      return state.conversations.filter(function (c) {
        return c.participants.indexOf(memberId) !== -1;
      }).sort(function (a, b) {
        return api.lastMessageAt(b) - api.lastMessageAt(a);
      });
    },

    conversation: function (id) {
      return state.conversations.filter(function (c) { return c.id === id; })[0] || null;
    },

    lastMessage: function (conv) {
      if (!conv || !conv.messages.length) return null;
      return conv.messages[conv.messages.length - 1];
    },

    lastMessageAt: function (conv) {
      var last = api.lastMessage(conv);
      return last ? new Date(last.at).getTime() : 0;
    },

    unreadCount: function (memberId) {
      return api.conversationsFor(memberId).reduce(function (sum, conv) {
        return sum + conv.messages.filter(function (m) {
          return m.from !== memberId && (m.readBy || []).indexOf(memberId) === -1;
        }).length;
      }, 0);
    },

    unreadIn: function (conv, memberId) {
      return conv.messages.filter(function (m) {
        return m.from !== memberId && (m.readBy || []).indexOf(memberId) === -1;
      }).length;
    },

    sendMessage: function (convId, fromId, body) {
      var conv = api.conversation(convId);
      if (!conv || !body.trim()) return null;
      var msg = {
        id: uid("msg"), from: fromId, body: body.trim(),
        at: new Date().toISOString(), readBy: [fromId]
      };
      conv.messages.push(msg);
      persist();
      return msg;
    },

    markRead: function (convId, memberId) {
      var conv = api.conversation(convId);
      if (!conv) return;
      var changed = false;
      conv.messages.forEach(function (m) {
        m.readBy = m.readBy || [];
        if (m.readBy.indexOf(memberId) === -1) {
          m.readBy.push(memberId);
          changed = true;
        }
      });
      if (changed) persist();
    },

    startConversation: function (memberIds) {
      var ids = Array.prototype.slice.call(memberIds).sort();
      var existing = state.conversations.filter(function (c) {
        return c.participants.slice().sort().join("|") === ids.join("|");
      })[0];
      if (existing) return existing;

      var conv = { id: uid("c"), participants: ids, messages: [] };
      state.conversations.push(conv);
      persist();
      return conv;
    },

    /* ---------- Saytdan gələn müraciətlər ---------- */
    importSiteApplications: function () {
      var incoming = read(SITE_KEY);
      if (!Array.isArray(incoming) || !incoming.length) return 0;

      var existingIds = state.applications.map(function (a) { return a.id; });
      var added = 0;

      incoming.forEach(function (item) {
        if (!item || !item.id || existingIds.indexOf(item.id) !== -1) return;
        state.applications.unshift(Object.assign({ notes: [], assignee: null }, item));
        existingIds.push(item.id);
        added += 1;
      });

      if (added) persist();
      return added;
    },

    /* ---------- Statistika ---------- */
    stats: function () {
      var active = state.members.filter(function (m) { return m.status === "aktiv"; }).length;
      var newApps = state.applications.filter(function (a) { return a.status === "yeni"; }).length;
      var openApps = state.applications.filter(function (a) {
        return a.status === "yeni" || a.status === "baxilir";
      }).length;
      var planned = state.events.filter(function (e) {
        return e.status === "planlasdirilir" || e.status === "tesdiqlendi";
      }).length;
      return {
        members: state.members.length,
        active: active,
        applications: state.applications.length,
        newApplications: newApps,
        openApplications: openApps,
        events: state.events.length,
        plannedEvents: planned,
        announcements: state.announcements.length,
        conversations: state.conversations.length
      };
    },

    /* ---------- İxrac / sıfırlama ---------- */
    exportJSON: function () {
      return JSON.stringify(state, null, 2);
    },

    reset: function () {
      if (remoteMode()) return state;
      state = ITC.seed.build();
      persist();
      return state;
    },

    storageMode: function () {
      if (remoteMode()) return "Firestore";
      return available ? "localStorage" : "yaddaş (müvəqqəti)";
    },

    clone: clone
  };

  /* Digər tabda dəyişiklik olsa, yenilə */
  window.addEventListener("storage", function (e) {
    if (e.key !== key() || !e.newValue) return;
    try {
      state = normalizeState(JSON.parse(e.newValue));
      listeners.forEach(function (fn) { fn(state); });
    } catch (err) { /* səssiz */ }
  });

  return api;
})();
