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

const Storage = (() => {
  let fbEnabled = false;
  let db = null;
  let auth = null;
  let uid = null;
  let onAuthChange = () => {};

  function initFirebase() {
    const cfg = window.FIREBASE_CONFIG;
    if (!cfg || !cfg.enabled || !cfg.apiKey) return;
    if (typeof firebase === "undefined") {
      console.warn("Firebase SDK не загружен, работаю в офлайн-режиме.");
      return;
    }
    firebase.initializeApp(cfg);
    auth = firebase.auth();
    db = firebase.firestore();
    fbEnabled = true;
    auth.onAuthStateChanged((user) => {
      uid = user ? user.uid : null;
      onAuthChange(user);
      if (uid) syncFromCloud();
    });
  }

  function isCloudEnabled() { return fbEnabled; }
  function isSignedIn() { return !!uid; }

  function signIn(email, password) {
    return auth.signInWithEmailAndPassword(email, password);
  }
  function signUp(email, password) {
    return auth.createUserWithEmailAndPassword(email, password);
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
    if (fbEnabled && uid) {
      db.collection("users").doc(uid).collection("words").doc(entry.id).set(entry).catch(console.error);
    }
    return entry;
  }

  function deleteCustomWord(id) {
    const list = readLocalWords().filter((w) => w.id !== id);
    writeLocalWords(list);
    if (fbEnabled && uid) {
      db.collection("users").doc(uid).collection("words").doc(id).delete().catch(console.error);
    }
  }

  // ---------- Скрытые встроенные кандзи (удаление из своего списка; только в этом браузере) ----------
  function getHidden() {
    try { return JSON.parse(localStorage.getItem(LS_HIDDEN) || "[]"); } catch (e) { return []; }
  }
  function setHidden(list) { localStorage.setItem(LS_HIDDEN, JSON.stringify(list)); }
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

  // ---------- Cloud sync (pull once on sign-in, merge into local) ----------
  async function syncFromCloud() {
    if (!fbEnabled || !uid) return;
    try {
      const wordsSnap = await db.collection("users").doc(uid).collection("words").get();
      const cloudWords = wordsSnap.docs.map((d) => d.data());
      const localWords = readLocalWords();
      const merged = mergeById(localWords, cloudWords);
      writeLocalWords(merged);
      // push any local-only words up
      for (const w of merged) {
        if (!cloudWords.find((c) => c.id === w.id)) {
          db.collection("users").doc(uid).collection("words").doc(w.id).set(w).catch(console.error);
        }
      }

      const catSnap = await db.collection("users").doc(uid).collection("categories").get();
      const cloudCategories = catSnap.docs.map((d) => d.data());
      const localCategories = readLocalCategories();
      const mergedCategories = mergeById(localCategories, cloudCategories);
      writeLocalCategories(mergedCategories);
      for (const c of mergedCategories) {
        if (!cloudCategories.find((cc) => cc.id === c.id)) {
          db.collection("users").doc(uid).collection("categories").doc(c.id).set(c).catch(console.error);
        }
      }

      const progSnap = await db.collection("users").doc(uid).collection("progress").get();
      const cloudProgress = {};
      progSnap.docs.forEach((d) => { cloudProgress[d.id] = d.data(); });
      const localProgress = readLocalProgress();
      const mergedProgress = { ...localProgress, ...cloudProgress };
      writeLocalProgress(mergedProgress);
      for (const [id, entry] of Object.entries(mergedProgress)) {
        if (!cloudProgress[id]) {
          db.collection("users").doc(uid).collection("progress").doc(id).set(entry).catch(console.error);
        }
      }
      document.dispatchEvent(new CustomEvent("storage-synced"));
    } catch (e) {
      console.error("Sync failed", e);
    }
  }

  function mergeById(a, b) {
    const map = new Map();
    for (const item of a) map.set(item.id, item);
    for (const item of b) map.set(item.id, item);
    return Array.from(map.values());
  }

  return {
    initFirebase, isCloudEnabled, isSignedIn,
    signIn, signUp, signOut, resetPassword, setAuthListener,
    getProgress, setProgress,
    getCustomWords, addCustomWord, deleteCustomWord, getHidden, hideBuiltin, unhideBuiltin,
    getCustomCategories, addCustomCategory,
  };
})();
