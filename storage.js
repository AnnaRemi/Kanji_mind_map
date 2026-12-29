/* ===========================================================
   Слой хранения данных.
   Всегда пишет в localStorage (мгновенно, работает офлайн).
   Если Firebase настроен (firebase-config.js, enabled:true) и
   пользователь вошёл — дополнительно синхронизирует с Firestore,
   чтобы прогресс и добавленные слова были одинаковы на всех устройствах.
   =========================================================== */

const LS_PROGRESS = "kanji_progress_v1";
const LS_WORDS = "kanji_custom_words_v1";
const LS_CATEGORIES = "kanji_custom_categories_v1";
const LS_HIDDEN = "kanji_hidden_v1";
const LS_SYNC_UID = "kanji_sync_uid_v1";       // для какой учётной записи этот браузер уже синхронизирован
const LS_PENDING_ADD = "kanji_pending_add_v1";  // id слов, ещё не отправленных в облако
const LS_PENDING_DEL = "kanji_pending_del_v1";  // id слов, удалённых здесь, но ещё не удалённых в облаке

const Storage = (() => {
  let fbEnabled = false;
  let db = null;
  let auth = null;
  let uid = null;
  let onAuthChange = () => {};
  let unsubs = [];
  let cloudState = "off"; // off | connecting | live | error

  const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch (e) { return d; } };
  const lsSet = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const userDoc = () => db.collection("users").doc(uid);

  function initFirebase() {
    // принимаем и наш формат (window.FIREBASE_CONFIG с enabled), и «сырой» фрагмент из консоли Firebase (const firebaseConfig = {...})
    let cfg = window.FIREBASE_CONFIG;
    if ((!cfg || !cfg.apiKey) && typeof firebaseConfig !== "undefined" && firebaseConfig && firebaseConfig.apiKey) {
      cfg = { enabled: true, ...firebaseConfig };
    }
    if (!cfg || cfg.enabled === false || !cfg.apiKey) return;
    if (typeof firebase === "undefined") {
      console.warn("Firebase SDK не загружен, работаю в офлайн-режиме.");
      return;
    }
    firebase.initializeApp(cfg);
    auth = firebase.auth();
    db = firebase.firestore();
    // офлайн-очередь Firestore: слова, добавленные без интернета, уйдут в облако при появлении сети
    try { db.enablePersistence({ synchronizeTabs: true }).catch(() => {}); } catch (e) { /* не критично */ }
    fbEnabled = true;
    auth.onAuthStateChanged((user) => {
      stopListeners();
      uid = user ? user.uid : null;
      cloudState = uid ? "connecting" : "off";
      onAuthChange(user);
      if (uid) startSync();
    });
  }

  function isCloudEnabled() { return fbEnabled; }
  function isSignedIn() { return !!uid; }
  function getCloudState() { return cloudState; }
  function getUser() { return auth ? auth.currentUser : null; }

  function signIn(email, password) {
    return auth.signInWithEmailAndPassword(email, password);
  }
  function signUp(email, password) {
    return auth.createUserWithEmailAndPassword(email, password);
  }
  // Вход через Google. Во всплывающем окне; если окно недоступно (iPhone-приложение, блокировщик) — через переход на страницу Google.
  async function signInWithGoogle() {
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      return await auth.signInWithPopup(provider);
    } catch (e) {
      if (e && (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment")) {
        return auth.signInWithRedirect(provider);
      }
      throw e;
    }
  }
  function signOut() {
    return auth.signOut();
  }
  function resetPassword(email) {
    return auth.sendPasswordResetEmail(email);
  }
  function setAuthListener(fn) { onAuthChange = fn; }

// ---------- Progress (per kanji/word id: box, status, due date) ----------
  function readLocalProgress() {
    try { return JSON.parse(localStorage.getItem(LS_PROGRESS) || "{}"); }
    catch (e) { return {}; }
  }
  function writeLocalProgress(map) {
    localStorage.setItem(LS_PROGRESS, JSON.stringify(map));
  }
  function getProgress() { return readLocalProgress(); }

  function setProgress(id, entry) {
    const map = readLocalProgress();
    map[id] = entry;
    writeLocalProgress(map);
    if (fbEnabled && uid) {
      db.collection("users").doc(uid).collection("progress").doc(id).set(entry).catch(console.error);
    }
  }

  // ---------- Custom words ----------
  function readLocalWords() {
    try {
      // старые категории (число, время, «Еда» и т. п.) приводим к новым 9 темам
      return JSON.parse(localStorage.getItem(LS_WORDS) || "[]").map((w) => ({ ...w, category: normCat(w.category) }));
    }
    catch (e) { return []; }
  }
  function writeLocalWords(list) {
    localStorage.setItem(LS_WORDS, JSON.stringify(list));
  }
  function getCustomWords() { return readLocalWords(); }

  function addCustomWord(word) {
    const list = readLocalWords();
    const entry = { id: "w_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7), ...word };
    list.push(entry);
    writeLocalWords(list);
    queueAdd(entry.id);
    pushWord(entry);
    return entry;
  }

  function deleteCustomWord(id) {
    const list = readLocalWords().filter((w) => w.id !== id);
    writeLocalWords(list);
    unqueueAdd(id);
    queueDel(id);
    pushDelete(id);
  }

  // очереди «ещё не дошло до облака» — чтобы ничего не потерялось, если добавила слово без интернета или не войдя
  const pendAdd = () => lsGet(LS_PENDING_ADD, []);
  const pendDel = () => lsGet(LS_PENDING_DEL, []);
  function queueAdd(id) { const l = pendAdd(); if (!l.includes(id)) { l.push(id); lsSet(LS_PENDING_ADD, l); } }
  function unqueueAdd(id) { lsSet(LS_PENDING_ADD, pendAdd().filter((x) => x !== id)); }
  function queueDel(id) { const l = pendDel(); if (!l.includes(id)) { l.push(id); lsSet(LS_PENDING_DEL, l); } }
  function unqueueDel(id) { lsSet(LS_PENDING_DEL, pendDel().filter((x) => x !== id)); }
  function pushWord(entry) {
    if (!(fbEnabled && uid)) return;
    userDoc().collection("words").doc(entry.id).set(entry).then(() => unqueueAdd(entry.id)).catch(console.error);
  }
  function pushDelete(id) {
    if (!(fbEnabled && uid)) return;
    userDoc().collection("words").doc(id).delete().then(() => unqueueDel(id)).catch(console.error);
  }

  // ---------- Скрытые встроенные кандзи (удаление из своего списка; синхронизируются вместе со словами) ----------
  function getHidden() {
    try { return JSON.parse(localStorage.getItem(LS_HIDDEN) || "[]"); } catch (e) { return []; }
  }
  function setHidden(list) {
    localStorage.setItem(LS_HIDDEN, JSON.stringify(list));
    if (fbEnabled && uid) userDoc().collection("meta").doc("settings").set({ hidden: list }, { merge: true }).catch(console.error);
  }
  function hideBuiltin(char) { const l = getHidden(); if (!l.includes(char)) { l.push(char); setHidden(l); } }
  function unhideBuiltin(char) { setHidden(getHidden().filter((c) => c !== char)); }

  // ---------- Custom categories (created automatically when a new word doesn't fit) ----------
  function readLocalCategories() {
    try { return JSON.parse(localStorage.getItem(LS_CATEGORIES) || "[]"); }
    catch (e) { return []; }
  }
  function writeLocalCategories(list) {
    localStorage.setItem(LS_CATEGORIES, JSON.stringify(list));
  }
  function getCustomCategories() { return readLocalCategories(); }

  function addCustomCategory(cat) {
    const list = readLocalCategories();
    if (list.find((c) => c.id === cat.id)) return cat; // уже создана
    list.push(cat);
    writeLocalCategories(list);
    if (fbEnabled && uid) {
      db.collection("users").doc(uid).collection("categories").doc(cat.id).set(cat).catch(console.error);
    }
    return cat;
  }

  // ---------- Cloud sync ----------
  // При входе: один раз объединяем то, что есть на устройстве, с облаком, дальше — живая синхронизация
  // (onSnapshot): слово, добавленное или удалённое на одном устройстве, появляется/исчезает на другом сразу.
  function stopListeners() { unsubs.forEach((u) => { try { u(); } catch (e) { /* ок */ } }); unsubs = []; }

  let notifyTimer = null;
  function notifySynced() {
    clearTimeout(notifyTimer);
    notifyTimer = setTimeout(() => document.dispatchEvent(new CustomEvent("storage-synced")), 60);
  }

  async function startSync() {
    if (!fbEnabled || !uid) return;
    const myUid = uid;
    try {
      // другая учётная запись на этом же устройстве — локальные данные прошлой записи не смешиваем
      const prev = localStorage.getItem(LS_SYNC_UID);
      if (prev && prev !== myUid) {
        [LS_WORDS, LS_PROGRESS, LS_HIDDEN, LS_PENDING_ADD, LS_PENDING_DEL].forEach((k) => localStorage.removeItem(k));
      }
      const firstTime = prev !== myUid;

      // 1) первичное объединение
      const [wSnap, pSnap, sSnap] = await Promise.all([
        userDoc().collection("words").get(),
        userDoc().collection("progress").get(),
        userDoc().collection("meta").doc("settings").get(),
      ]);
      if (uid !== myUid) return;
      const cloudWords = wSnap.docs.map((d) => d.data());
      const cloudIds = new Set(cloudWords.map((w) => w.id));
      const local = readLocalWords();
      // что отправить в облако: при первом входе — всё локальное, потом — только очередь
      const pa = new Set(pendAdd());
      const toPush = local.filter((w) => !cloudIds.has(w.id) && (firstTime || pa.has(w.id)));
      toPush.forEach(pushWord);
      pendDel().forEach(pushDelete);
      applyCloudWords(cloudWords, toPush);

      const cloudProgress = {};
      pSnap.docs.forEach((d) => { cloudProgress[d.id] = d.data(); });
      applyCloudProgress(cloudProgress, true);

      const cloudHidden = sSnap.exists ? (sSnap.data().hidden || []) : null;
      applyCloudHidden(cloudHidden, firstTime);

      lsSet(LS_SYNC_UID, myUid);
      cloudState = "live";
      onAuthChange(auth.currentUser);
      notifySynced();

      // 2) живая синхронизация
      unsubs.push(userDoc().collection("words").onSnapshot((snap) => {
        if (snap.metadata.hasPendingWrites || uid !== myUid) return;
        applyCloudWords(snap.docs.map((d) => d.data()), []);
        notifySynced();
      }, console.error));
      unsubs.push(userDoc().collection("progress").onSnapshot((snap) => {
        if (snap.metadata.hasPendingWrites || uid !== myUid) return;
        const m = {}; snap.docs.forEach((d) => { m[d.id] = d.data(); });
        applyCloudProgress(m, false);
        notifySynced();
      }, console.error));
      unsubs.push(userDoc().collection("meta").doc("settings").onSnapshot((doc) => {
        if (doc.metadata.hasPendingWrites || uid !== myUid) return;
        applyCloudHidden(doc.exists ? (doc.data().hidden || []) : null, false);
        notifySynced();
      }, console.error));
    } catch (e) {
      console.error("Sync failed", e);
      cloudState = "error";
      onAuthChange(auth && auth.currentUser);
    }
  }

  // облако — главный источник; сверху накладываем то, что ещё не успело дойти до него
  function applyCloudWords(cloudWords, extra) {
    const del = new Set(pendDel());
    const map = new Map();
    for (const w of cloudWords) if (!del.has(w.id)) map.set(w.id, w);
    const pa = new Set(pendAdd());
    for (const w of [...readLocalWords(), ...extra]) {
      if (pa.has(w.id) && !map.has(w.id) && !del.has(w.id)) map.set(w.id, w);
    }
    writeLocalWords(Array.from(map.values()));
  }
  function applyCloudProgress(cloudProgress, pushLocalOnly) {
    const local = readLocalProgress();
    if (pushLocalOnly) {
      for (const [id, entry] of Object.entries(local)) {
        if (!cloudProgress[id]) userDoc().collection("progress").doc(id).set(entry).catch(console.error);
      }
    }
    writeLocalProgress({ ...local, ...cloudProgress });
  }
  function applyCloudHidden(cloudHidden, union) {
    const local = getHidden();
    if (cloudHidden === null) {
      if (local.length) userDoc().collection("meta").doc("settings").set({ hidden: local }, { merge: true }).catch(console.error);
      return;
    }
    const next = union ? Array.from(new Set([...local, ...cloudHidden])) : cloudHidden;
    localStorage.setItem(LS_HIDDEN, JSON.stringify(next));
    if (union && next.length !== cloudHidden.length) userDoc().collection("meta").doc("settings").set({ hidden: next }, { merge: true }).catch(console.error);
  }

  function mergeById(a, b) {
    const map = new Map();
    for (const item of a) map.set(item.id, item);
    for (const item of b) map.set(item.id, item);
    return Array.from(map.values());
  }

  return {
    initFirebase, isCloudEnabled, isSignedIn, getCloudState, getUser,
    signIn, signUp, signInWithGoogle, signOut, resetPassword, setAuthListener,
    getProgress, setProgress,
    getCustomWords, addCustomWord, deleteCustomWord, getHidden, hideBuiltin, unhideBuiltin,
    getCustomCategories, addCustomCategory,
  };
})();
