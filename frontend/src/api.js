// FastAPI 백엔드 호출 모음
// API 기본 주소는 여기서만 관리. 도메인 없는 상대 경로(기본 "/api")로 요청해
// 로컬은 Vite 프록시, 배포는 CloudFront의 /api/* 동작이 백엔드로 전달한다.
// 바꿔야 하면 .env 파일의 VITE_API_BASE로 덮어쓴다.
const API_BASE = (import.meta.env.VITE_API_BASE || '/api').replace(/\/$/, '')
const TOKEN_KEY = 'access_token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

// FastAPI detail은 문자열(HTTPException) 또는 배열(422 검증 오류)
function detailToMessage(detail, status) {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) return detail.map((d) => `${d.loc?.slice(1).join('.')}: ${d.msg}`).join('\n')
  return `요청 실패 (${status})`
}

async function request(path, { method = 'GET', body, form, auth = false, query } = {}) {
  const headers = {}
  let payload
  if (form) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded'
    payload = new URLSearchParams(form)
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }
  const token = getToken()
  // 조회 응답은 CDN에 캐시되므로, 관리자로 로그인한 상태면 캐시를 건너뛰고 최신 데이터를 받는다
  const fresh = method === 'GET' && token
  if ((auth || fresh) && token) headers.Authorization = `Bearer ${token}`
  if (fresh) query = { ...query, _t: Date.now() }
  const qs = query ? '?' + new URLSearchParams(Object.entries(query).filter(([, v]) => v != null && v !== '')) : ''

  let res
  try {
    res = await fetch(`${API_BASE}${path}${qs}`, { method, headers, body: payload })
  } catch {
    throw new ApiError(0, '서버에 연결할 수 없습니다. 백엔드가 실행 중인지 확인하세요.')
  }

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 && auth) {
      clearToken()
      window.dispatchEvent(new Event('auth-expired'))
    }
    throw new ApiError(res.status, detailToMessage(data?.detail, res.status))
  }
  return data
}

export const api = {
  // 조회 (로그인 불필요)
  weekMenus: () => request('/daysmenu'),
  restaurants: () => request('/rest_allname'),
  restaurant: (id) => request(`/restaurant/${id}`),
  allMenus: () => request('/restmenu'),
  menusByDate: (restName, date) => request('/orderbydate', { query: { rest_namerv: restName, menu_date: date } }),

  // 인증
  login: (username, password) => request('/token', { method: 'POST', form: { username, password } }),

  // 관리 (로그인 필요)
  addRestaurant: (rest_name, price) => request('/in_rest_name', { method: 'POST', body: { rest_name, price }, auth: true }),
  updateRestOrder: (ids) => request('/put/rest_order', { method: 'PUT', body: { ids }, auth: true }),
  updateRestPrice: (rest_id, price) => request('/put/rest_price', { method: 'PUT', query: { rest_id }, body: { price }, auth: true }),
  addMenu: (restName, menu_name, time) =>
    request(`/${encodeURIComponent(restName)}/menu`, { method: 'POST', body: { menu_name, time }, auth: true }),
  addMenus: (name, time, menuname) => request('/manymenupost', { method: 'POST', body: { name, time, menuname }, auth: true }),
  updateMenu: (menu_id, menu_name, time) =>
    request('/put/menu', { method: 'PUT', query: { menu_id }, body: { menu_name, time }, auth: true }),
  deleteMenu: (menu_id) => request('/delete/menu', { method: 'DELETE', query: { menu_id }, auth: true }),
}

// 로컬 날짜 기준 YYYY-MM-DD
export function today() {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']
export function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return { label: `${m}월 ${d}일`, weekday: WEEKDAYS[dt.getDay()], isWeekend: dt.getDay() % 6 === 0 }
}

// 8000 → "8,000원", 가격 없으면 ''
export const formatPrice = (p) => (p == null ? '' : `${p.toLocaleString('ko-KR')}원`)
