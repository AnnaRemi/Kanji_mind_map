/* ===========================================================
   Превращает сайт в приложение: регистрация service worker (офлайн),
   кнопка «Установить», быстрые действия с иконки (?view=review),
   уведомление о новой версии.
   Service worker работает только на https:// и localhost.
   =========================================================== */
(function () {
  const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

  // быстрые действия: ./?view=review открывает нужную вкладку
  window.addEventListener("load", () => {
    const view = new URLSearchParams(location.search).get("view");
    if (view) {
      const tab = document.querySelector(`nav.tabs [data-view="${CSS.escape(view)}"]`);
      if (tab) tab.click();
    }
    if (isStandalone()) document.documentElement.classList.add("is-app");
  });

  // кнопка «Установить»
  let deferredPrompt = null;
  const btn = () => document.getElementById("btn-install");
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (btn()) btn().hidden = false;
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    if (btn()) btn().hidden = true;
    if (typeof showToast === "function") showToast("Приложение установлено — ищи иконку «Kanji Map»");
  });
  window.addEventListener("DOMContentLoaded", () => {
    const b = btn();
    if (!b) return;
    b.addEventListener("click", async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      try { await deferredPrompt.userChoice; } catch (e) { /* закрыли окно */ }
      deferredPrompt = null;
      b.hidden = true;
    });
    // iOS Safari не умеет показывать окно установки — подскажем вручную
    const ua = navigator.userAgent;
    const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (ios && !isStandalone() && !localStorage.getItem("kanji_ios_hint_v1")) {
      setTimeout(() => {
        if (typeof showToast === "function") showToast("Чтобы установить: «Поделиться» → «На экран Домой»", "Понятно", () => {});
        try { localStorage.setItem("kanji_ios_hint_v1", "1"); } catch (e) { /* ок */ }
      }, 2500);
    }
  });

  // service worker
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch((err) => console.warn("Service worker не зарегистрирован:", err));
    });
    let reloading = false;
    navigator.serviceWorker.addEventListener("message", (e) => {
      if (e.data && e.data.type === "update-available" && typeof showToast === "function") {
        showToast("Доступна новая версия приложения", "Обновить", () => { if (!reloading) { reloading = true; location.reload(); } });
      }
    });
  }
})();
