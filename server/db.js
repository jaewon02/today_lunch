// Turso(libSQL) 연결. 로컬은 TURSO_DATABASE_URL=file:local.db 로 파일 DB를 쓸 수 있다.
import { createClient } from '@libsql/client'

export const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
})

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS rest (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    rest_name TEXT NOT NULL UNIQUE
  )`,
  `CREATE TABLE IF NOT EXISTS rest_menu (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    rest_id INTEGER NOT NULL REFERENCES rest(id),
    menu_name TEXT NOT NULL,
    time TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_rest_menu_time ON rest_menu(time)`,
]

// 테이블 생성은 함수 인스턴스당 1회만 (콜드 스타트 때 한 번 왕복)
let ready
export function ensureSchema() {
  ready ??= db.batch(SCHEMA, 'write').catch((e) => {
    ready = undefined
    throw e
  })
  return ready
}
