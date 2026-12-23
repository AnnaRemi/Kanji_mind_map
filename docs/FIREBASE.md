## Шаг 1. Хостинг (бесплатно) — Firebase Hosting

Проще всего использовать Firebase — он даёт и бесплатный хостинг, и базу
данных в одном месте, без карты и без риска, что проект "уснёт" от
неактивности (в отличие, например, от Supabase, который ставит бесплатные
проекты на паузу через неделю без обращений).

1. Зайди на https://console.firebase.google.com, создай новый проект
   (например `kanji-mindmap`). Google Analytics можно отключить — не нужен.
2. В боковом меню → **Build → Firestore Database** → «Создать базу» →
   выбери «Начать в тестовом режиме» (правила поправим ниже) → любой регион.
3. В боковом меню → **Build → Authentication** → вкладка Sign-in method →
   включи **Email/Password**.
4. В настройках проекта (шестерёнка → Project settings) → внизу «Your apps» →
   нажми «</>» (Web app), дай любое имя → скопируй объект `firebaseConfig`.
5. Вставь эти значения в `firebase-config.js`:

   ```js
   window.FIREBASE_CONFIG = {
     enabled: true,
     apiKey: "...",
     authDomain: "...",
     projectId: "...",
     storageBucket: "...",
     messagingSenderId: "...",
     appId: "...",
   };
   ```

6. Правила безопасности Firestore (Firestore Database → Rules) — вставь и
   опубликуй, чтобы читать/писать данные мог только вошедший пользователь
   (то есть только ты):

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId}/{document=**} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
     }
   }
   ```

7. Установи Firebase CLI и задеплой (один раз локально на компьютере, где
   есть Node.js):

   ```bash
   npm install -g firebase-tools
   firebase login
   cd путь/к/папке/kanji-site
   firebase init hosting
   #  - выбери свой проект kanji-mindmap
   #  - public directory: . (текущая папка)
   #  - single-page app: No
   #  - не перезаписывай index.html
   firebase deploy
   ```

   В конце получишь ссылку вида `https://kanji-mindmap.web.app` — это и
   есть твой личный сайт, доступный с любого устройства.

8. Открой сайт, внизу страницы будет блок «Синхронизация между
   устройствами» — нажми «Нет аккаунта? Создать», введи свою почту и
   пароль (это создаст твой единственный аккаунт — регистрация никому
   больше не видна и не нужна). После этого прогресс и добавленные слова
   будут одинаковы на телефоне и компьютере.

Бесплатного тарифа Firebase (Spark) с большим запасом хватает для личного
использования: 1 ГБ базы данных, 50 000 чтений и 20 000 записей в день,
10 ГБ хостинга. Карта не требуется.

## Альтернатива без Firebase: просто статический хостинг

Если синхронизация между устройствами не нужна (localStorage вполне
достаточно), можно вообще пропустить Firebase и просто выложить папку
как есть на любой бесплатный статический хостинг:

- **GitHub Pages** — создать репозиторий, залить файлы, включить Pages в
  Settings → Pages → Deploy from branch.
- **Cloudflare Pages** или **Netlify** — перетащить папку в веб-интерфейс
  (drag-and-drop деплой), сайт будет готов за минуту.

