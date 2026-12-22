// 오점뭐 API (기존 FastAPI와 같은 경로·응답 형식)
// 모든 요청은 /api/... 로 들어오고, 각 API는 DB 왕복을 1번으로 처리한다.
import { db, ensureSchema } from './db.js'
import { login, isAdmin } from './auth.js'

class HttpError extends Error {
  constructor(status, detail) {
    super(detail)
    this.status = status
  }
}

// 날짜는 한국 시간 기준 (Vercel 서버 시간은 UTC)
const seoulToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date())
const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

// ----- 입력 검증 -----
const str = (v, field) => {
  if (typeof v !== 'string' || !v.trim()) throw new HttpError(422, `${field}: 값을 입력하세요.`)
  return v.trim()
}
const isoDate = (v, field) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v)))
    throw new HttpError(422, `${field}: 날짜 형식(YYYY-MM-DD)이 아닙니다.`)
  return v
}
// 가격(원): 비워두면 null, 0 ~ 1,000,000 사이 정수
const price = (v) => {
  if (v === undefined || v === null || v === '') return null
  const n = Number(v)
  if (!Number.isInteger(n) || n < 0 || n > 1_000_000) throw new HttpError(422, 'price: 0 ~ 1,000,000 사이 숫자를 입력하세요.')
  return n
}
const intParam = (v, field) => {
  if (!/^\d+$/.test(v ?? '')) throw new HttpError(422, `${field}: 숫자가 필요합니다.`)
  return Number(v)
}

const toMenu = (r) => ({ id: Number(r.id), rest_id: Number(r.rest_id), menu_name: r.menu_name, time: r.time })
const toRest = (r) => ({ id: Number(r.id), rest_name: r.rest_name, price: r.price == null ? null : Number(r.price) })
const MENU_COLS = 'id, rest_id, menu_name, time'
// 식당 순서: 관리자가 정한 순서대로, 순서가 없는 식당(정하기 전 등록분)은 뒤에 등록순
const REST_ORDER = 'ORDER BY sort_order IS NULL, sort_order, id'

async function requireAdmin(req) {
  if (!(await isAdmin(req))) throw new HttpError(401, '로그인이 필요합니다.')
}

// ----- 라우트: [메서드, 경로 패턴, 핸들러] -----
const routes = [
  // 조회 (로그인 불필요)
  ['GET', /^\/rest_allname$/, async () => {
    const { rows } = await db.execute(`SELECT id, rest_name, price FROM rest ${REST_ORDER}`)
    return rows.map(toRest)
  }],

  ['GET', /^\/restaurant\/([^/]+)$/, async ({ params }) => {
    const id = intParam(params[0], 'rest_id')
    const { rows } = await db.execute({ sql: 'SELECT id, rest_name, price FROM rest WHERE id = ?', args: [id] })
    if (!rows.length) throw new HttpError(404, '찾는 식당이 없습니다.')
    return toRest(rows[0])
  }],

  ['GET', /^\/restmenu$/, async () => {
    const { rows } = await db.execute(`SELECT ${MENU_COLS} FROM rest_menu ORDER BY time, id`)
    return rows.map(toMenu)
  }],

  ['GET', /^\/orderbydate$/, async ({ query }) => {
    const name = str(query.get('rest_namerv'), 'rest_namerv')
    const date = query.get('menu_date') ? isoDate(query.get('menu_date'), 'menu_date') : seoulToday()
    // 식당이 없으면 행 0개, 식당은 있는데 메뉴가 없으면 m.id가 NULL인 행 1개
    const { rows } = await db.execute({
      sql: `SELECT m.id, m.rest_id, m.menu_name, m.time
            FROM rest r LEFT JOIN rest_menu m ON m.rest_id = r.id AND m.time = ?
            WHERE r.rest_name = ? ORDER BY m.id`,
      args: [date, name],
    })
    if (!rows.length) throw new HttpError(404, '찾을수 없는 식당입니다.')
    return rows.filter((r) => r.id != null).map(toMenu)
  }],

  // 오늘부터 7일간 메뉴를 날짜 → 식당 순으로 묶어서 반환
  ['GET', /^\/daysmenu$/, async () => {
    const from = seoulToday()
    const { rows } = await db.execute({
      sql: `SELECT m.time, r.rest_name, m.menu_name
            FROM rest_menu m JOIN rest r ON r.id = m.rest_id
            WHERE m.time BETWEEN ? AND ? ORDER BY m.time, m.id`,
      args: [from, addDays(from, 6)],
    })
    const days = new Map()
    for (const r of rows) {
      if (!days.has(r.time)) days.set(r.time, new Map())
      const rests = days.get(r.time)
      if (!rests.has(r.rest_name)) rests.set(r.rest_name, [])
      rests.get(r.rest_name).push(r.menu_name)
    }
    return [...days].map(([time, rests]) => ({
      time,
      rests: [...rests].map(([rest_name, menus]) => ({ rest_name, menus })),
    }))
  }],

  // 인증
  ['POST', /^\/token$/, async ({ body }) => {
    const token = await login(body.username, body.password)
    if (!token) throw new HttpError(401, '아이디 혹은 비밀번호가 틀렸습니다.')
    return { access_token: token, token_type: 'bearer' }
  }],

  // 관리 (관리자만)
  ['POST', /^\/in_rest_name$/, async ({ req, body }) => {
    await requireAdmin(req)
    const name = str(body.rest_name, 'rest_name')
    const { rows } = await db.execute({
      // 새 식당은 맨 뒤 순서로
      sql: `INSERT INTO rest (rest_name, price, sort_order)
            VALUES (?, ?, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM rest))
            ON CONFLICT (rest_name) DO NOTHING RETURNING id, rest_name, price`,
      args: [name, price(body.price)],
    })
    if (!rows.length) throw new HttpError(400, '이미 존재하는 식당입니다.')
    return toRest(rows[0])
  }],

  // 식당 순서 저장: 화면에 보일 순서대로 식당 id 전체 목록을 받는다
  ['PUT', /^\/put\/rest_order$/, async ({ req, body }) => {
    await requireAdmin(req)
    const ids = body.ids
    if (!Array.isArray(ids) || !ids.length || !ids.every(Number.isInteger) || new Set(ids).size !== ids.length)
      throw new HttpError(422, 'ids: 식당 id 목록이 올바르지 않습니다.')
    await db.batch(ids.map((id, i) => ({ sql: 'UPDATE rest SET sort_order = ? WHERE id = ?', args: [i + 1, id] })), 'write')
    const { rows } = await db.execute(`SELECT id, rest_name, price FROM rest ${REST_ORDER}`)
    return rows.map(toRest)
  }],

  // 식당 가격 수정 (비우면 가격 삭제)
  ['PUT', /^\/put\/rest_price$/, async ({ req, query, body }) => {
    await requireAdmin(req)
    const id = intParam(query.get('rest_id'), 'rest_id')
    const { rows } = await db.execute({
      sql: 'UPDATE rest SET price = ? WHERE id = ? RETURNING id, rest_name, price',
      args: [price(body.price), id],
    })
    if (!rows.length) throw new HttpError(404, '찾는 식당이 없습니다.')
    return toRest(rows[0])
  }],

  ['POST', /^\/manymenupost$/, async ({ req, body }) => {
    await requireAdmin(req)
    const name = str(body.name, 'name')
    const time = isoDate(body.time, 'time')
    if (!Array.isArray(body.menuname) || !body.menuname.length) throw new HttpError(422, 'menuname: 메뉴를 입력하세요.')
    const menus = body.menuname.map((m, i) => str(m, `menuname.${i}`))
    // 식당이 없으면 INSERT ... SELECT 가 0행이 되므로 한 트랜잭션 안에서 처리
    const results = await db.batch(
      menus.map((m) => ({
        sql: `INSERT INTO rest_menu (rest_id, menu_name, time)
              SELECT id, ?, ? FROM rest WHERE rest_name = ? RETURNING ${MENU_COLS}`,
        args: [m, time, name],
      })),
      'write',
    )
    if (!results[0].rows.length) throw new HttpError(404, '찾는 식당이 없습니다.')
    return results.map((r) => toMenu(r.rows[0]))
  }],

  ['PUT', /^\/put\/menu$/, async ({ req, query, body }) => {
    await requireAdmin(req)
    const id = intParam(query.get('menu_id'), 'menu_id')
    const { rows } = await db.execute({
      sql: `UPDATE rest_menu SET menu_name = ?, time = ? WHERE id = ? RETURNING ${MENU_COLS}`,
      args: [str(body.menu_name, 'menu_name'), isoDate(body.time, 'time'), id],
    })
    if (!rows.length) throw new HttpError(404, '찾는 메뉴 검색 실패')
    return toMenu(rows[0])
  }],

  ['DELETE', /^\/delete\/menu$/, async ({ req, query }) => {
    await requireAdmin(req)
    const id = intParam(query.get('menu_id'), 'menu_id')
    const { rows } = await db.execute({ sql: `DELETE FROM rest_menu WHERE id = ? RETURNING ${MENU_COLS}`, args: [id] })
    if (!rows.length) throw new HttpError(404, '찾는 메뉴 검색 실패')
    return toMenu(rows[0])
  }],

  // 지난 날짜 메뉴 삭제: Vercel Cron이 매일 자정쯤 호출 (Authorization: Bearer CRON_SECRET)
  ['GET', /^\/cron\/cleanup$/, async ({ req }) => {
    const secret = process.env.CRON_SECRET
    if (!secret || req.headers.authorization !== `Bearer ${secret}`) throw new HttpError(401, '권한이 없습니다.')
    const today = seoulToday()
    const { rowsAffected } = await db.execute({ sql: 'DELETE FROM rest_menu WHERE time < ?', args: [today] })
    return { deleted: rowsAffected, before: today }
  }],

  // 식당 이름으로 메뉴 1개 추가 (다른 경로와 겹치지 않도록 마지막에 둔다)
  ['POST', /^\/([^/]+)\/menu$/, async ({ req, params, body }) => {
    await requireAdmin(req)
    const { rows } = await db.execute({
      sql: `INSERT INTO rest_menu (rest_id, menu_name, time)
            SELECT id, ?, ? FROM rest WHERE rest_name = ? RETURNING ${MENU_COLS}`,
      args: [str(body.menu_name, 'menu_name'), isoDate(body.time, 'time'), params[0]],
    })
    if (!rows.length) throw new HttpError(404, '수정가능한 식당이 없습니다.')
    return toMenu(rows[0])
  }],
]

// Vercel은 req.body를 미리 파싱해 주고, 로컬 dev 서버는 직접 읽는다
async function readBody(req) {
  if (req.body !== undefined) return req.body ?? {}
  let raw = ''
  for await (const chunk of req) raw += chunk
  if (!raw) return {}
  if ((req.headers['content-type'] || '').includes('application/x-www-form-urlencoded'))
    return Object.fromEntries(new URLSearchParams(raw))
  try {
    return JSON.parse(raw)
  } catch {
    throw new HttpError(422, '요청 본문이 올바른 JSON이 아닙니다.')
  }
}

function send(res, status, data) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(data))
}

export default async function handler(req, res) {
  const url = new URL(req.url, 'http://localhost')
  const path = decodeURIComponent(url.pathname.replace(/^\/api/, '')) || '/'
  try {
    const route = routes.find(([m, re]) => m === req.method && re.test(path))
    if (!route) throw new HttpError(404, 'Not Found')
    const [, re, fn] = route
    const params = re.exec(path).slice(1)
    const body = ['POST', 'PUT'].includes(req.method) ? await readBody(req) : {}
    await ensureSchema()
    const data = await fn({ req, params, query: url.searchParams, body: body || {} })
    // 조회는 Vercel CDN에 캐시해서 함수·DB를 거치지 않고 바로 응답한다.
    // 60초가 지나면 이전 응답을 먼저 주고 뒤에서 새로 받아온다 (수정 내용은 1분 안에 반영).
    // 로그인한 관리자 요청은 항상 최신 데이터를 받도록 캐시하지 않는다.
    if (req.method === 'GET' && !req.headers.authorization) {
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate')
      res.setHeader('Vercel-CDN-Cache-Control', 's-maxage=60, stale-while-revalidate=86400')
    } else {
      res.setHeader('Cache-Control', 'no-store')
    }
    send(res, 200, data)
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store')
    if (e instanceof HttpError) return send(res, e.status, { detail: e.message })
    console.error(e)
    send(res, 500, { detail: '서버 오류가 발생했습니다.' })
  }
}
