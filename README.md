
# 🎵 SpotifyClone

Повнофункціональний клон Spotify з React-фронтендом, Node.js/Express-бекендом та MongoDB як базою даних.

---

## 🗂 Структура проєкту

```
SpotifyClone/
├── backend/          # Node.js + Express API (порт 5000)
│   ├── server.js
│   ├── config/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── data/         # seed-скрипти
│   └── uploads/      # локальні медіафайли
└── src/              # React + TypeScript фронтенд (порт 5173)
    ├── components/
    ├── pages/
    ├── context/
    ├── hooks/
    └── assets/
```

---

## 🚀 Запуск

Потрібен лише [Node.js](https://nodejs.org) 20.19 або новіший. MongoDB встановлювати не треба.

**Windows:** двічі клікни `start.bat`.
**macOS / Linux:** `npm run start:all`

Скрипт сам створює `backend/.env`, ставить пакети, запускає локальну базу, наповнює її музикою, піднімає бекенд і фронтенд та відкриває сайт. Перший запуск довший, бо завантажується MongoDB. Зупинити все: `Ctrl+C`.

| Сервіс | Адреса |
|---|---|
| Сайт | http://localhost:5173 |
| API | http://localhost:5000 |
| База даних | mongodb://127.0.0.1:27017/spotifyclone |

Адміністратор за замовчуванням: `admin@spotifyclone.com` / `admin12345`

---

## 🗄 База даних

База працює на цьому комп'ютері, її файли лежать у `backend/.mongo-data` і зберігаються між запусками.

**Переглянути дані:** відкрий [MongoDB Compass](https://www.mongodb.com/products/tools/compass) або розширення *MongoDB for VS Code* і підключись до `mongodb://127.0.0.1:27017`. База називається `spotifyclone`.

**Перенести дані з Atlas:** додай у `backend/.env` рядок `ATLAS_URI=mongodb+srv://...` і, поки проєкт запущений, виконай у папці `backend`:

```bash
npm run db:import
```

Atlas при цьому лише читається, а локальні колекції замінюються його даними.

| Команда (у папці `backend`) | Що робить |
|---|---|
| `npm run db` | Лише локальна база |
| `npm run dev` | Бекенд з автоперезапуском |
| `npm run seed` | Додати свіжі треки |
| `npm run seed:admin` | Створити адміністратора |
| `npm run db:import` | Скопіювати базу з Atlas |

---

## 🎵 Музика

Повні треки надходять з [Audius](https://audius.co), відкритого каталогу незалежних виконавців (ключ не потрібен). Власні mp3 можна завантажити в «Моїй студії» або в адмін-панелі, вони теж грають повністю.

---

## 🏗 Збірка для продакшну

```bash
# З кореневої папки SpotifyClone/
npm run build
```

Готові файли з'являться у папці `dist/`. Їх можна розмістити на будь-якому статичному хостингу (Vercel, Netlify тощо).

---

## 🛠 Технологічний стек

**Фронтенд**
- React 19 + TypeScript
- Vite 8
- Tailwind CSS 4
- React Router 7

**Бекенд**
- Node.js + Express 5
- MongoDB (локальна) + Mongoose
- JWT-аутентифікація
- Multer (завантаження файлів)

---

## ❗ Типові проблеми

- **Порт 5173 або 5000 зайнятий:** закрий попередній запуск проєкту.
- **Порт 27017 зайнятий:** на комп'ютері вже працює MongoDB, проєкт підключиться до неї.
- **Немає музики:** при першому запуску не було інтернету. Виконай `npm run seed` у папці `backend`.
- **Немає входу через Google/Facebook:** додай `VITE_GOOGLE_CLIENT_ID` і `VITE_FACEBOOK_CLIENT_ID` у `.env` в корені проєкту.
