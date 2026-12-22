// Запускає все разом: локальну базу, бекенд і фронтенд.
// Windows: подвійний клік на start.bat. Будь-де: npm run start:all
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const backend = path.join(root, 'backend')
const LOCAL_URI = 'mongodb://127.0.0.1:27017/spotifyclone'
const SITE = 'http://localhost:5173'

const [major, minor] = process.versions.node.split('.').map(Number)
if (major < 20 || (major === 20 && minor < 19)) {
  console.error(`❌ Потрібен Node.js 20.19 або новіший, а встановлено ${process.versions.node}. Онови: https://nodejs.org`)
  process.exit(1)
}

// 1. Налаштування бекенду
const envFile = path.join(backend, '.env')
if (!existsSync(envFile)) {
  const example = readFileSync(path.join(backend, '.env.example'), 'utf8')
  writeFileSync(envFile, example.replace('JWT_SECRET=change-me', `JWT_SECRET=${randomBytes(32).toString('hex')}`))
  console.log('✅ Створено backend/.env')
}

// 2. Залежності
for (const [dir, marker] of [[root, 'node_modules/@fontsource-variable/onest'], [backend, 'node_modules/mongodb-memory-server-core']]) {
  if (existsSync(path.join(dir, marker))) continue
  console.log(`⏳ Встановлюю пакети: ${path.basename(dir)}`)
  const { status } = spawnSync('npm install', { cwd: dir, stdio: 'inherit', shell: true })
  if (status !== 0) process.exit(status ?? 1)
}

// Змінна середовища має пріоритет над .env, тому бекенд завжди працює з локальною
// базою, навіть якщо в .env лишилася адреса Atlas. Сам файл .env не змінюємо.
const env = { ...process.env, MONGO_URI: LOCAL_URI }
const children = []
const run = (cwd, args, options = {}) => {
  const child = spawn(process.execPath, args, { cwd, env, stdio: 'inherit', ...options })
  children.push(child)
  return child
}

let stopping = false
const stopAll = (code = 0) => {
  if (stopping) return
  stopping = true
  for (const child of children) {
    if (child.exitCode !== null) continue
    if (child.connected) child.send('stop')
    else child.kill()
  }
  setTimeout(() => process.exit(code), 3000)
}
process.on('SIGINT', () => stopAll())
process.on('SIGTERM', () => stopAll())

// 3. База: скрипт або повідомляє "ready", або завершується з кодом 0,
//    якщо MongoDB на цьому порту вже працює
const db = run(backend, ['scripts/localDb.js'], { stdio: ['inherit', 'inherit', 'inherit', 'ipc'] })
const dbReady = await new Promise((resolve) => {
  db.once('message', (msg) => resolve(msg === 'ready'))
  db.once('exit', (code) => resolve(code === 0))
})
if (!dbReady) process.exit(1)

// 4. Музика (лише якщо база порожня)
spawnSync(process.execPath, ['data/seed.js', '--if-empty'], { cwd: backend, env, stdio: 'inherit' })
spawnSync(process.execPath, ['data/createAdmin.js'], { cwd: backend, env, stdio: 'inherit' })

// 5. Бекенд і фронтенд
for (const child of [
  run(backend, ['server.js']),
  run(root, ['node_modules/vite/bin/vite.js', '--port', '5173', '--strictPort', ...(process.env.NO_OPEN ? [] : ['--open'])]),
]) {
  child.on('exit', (code) => {
    if (!stopping) console.error('❌ Один із процесів зупинився. Причина вказана вище.')
    stopAll(code ?? 1)
  })
}
console.log(`\n🎵 Сайт: ${SITE}\n🗄️  База: ${LOCAL_URI}\n   Зупинити: Ctrl+C\n`)
