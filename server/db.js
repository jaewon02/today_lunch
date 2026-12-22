// Turso(libSQL) 연결. 로컬은 TURSO_DATABASE_URL=file:local.db 로 파일 DB를 쓸 수 있다.
import { createClient } from '@libsql/client'

export const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
})

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS rest (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    rest_name TEXT NOT NULL UNIQUE,
    price INTEGER,
    sort_order INTEGER
  )`,
  `CREATE TABLE IF NOT EXISTS rest_menu (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    rest_id INTEGER NOT NULL REFERENCES rest(id),
    menu_name TEXT NOT NULL,
    time TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_rest_menu_time ON rest_menu(time)`,
]

// 이미 만들어진 테이블에 나중에 추가한 컬럼 (SQLite는 ADD COLUMN IF NOT EXISTS가 없어서 중복 오류는 무시)
const MIGRATIONS = [
  'ALTER TABLE rest ADD COLUMN price INTEGER',
  'ALTER TABLE rest ADD COLUMN sort_order INTEGER', // 관리자가 정한 식당 카드 순서
]

async function migrate() {
  await db.batch(SCHEMA, 'write')
  for (const sql of MIGRATIONS) {
    await db.execute(sql).catch((e) => {
      if (!/duplicate column/i.test(e.message)) throw e
    })
  }
}

// 테이블 생성·마이그레이션은 함수 인스턴스당 1회만 (콜드 스타트 때만 실행)
let ready
export function ensureSchema() {
  ready ??= migrate().catch((e) => {
    ready = undefined
    throw e
  })
  return ready
}
