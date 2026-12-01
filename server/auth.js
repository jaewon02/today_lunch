// 관리자 인증. 계정은 환경변수(ADMIN_USERNAME, ADMIN_PASSWORD_HASH)로만 관리하고 DB에 두지 않는다.
import { SignJWT, jwtVerify } from 'jose'
import { argon2Verify } from 'hash-wasm'

const ADMIN_USERNAME = () => process.env.ADMIN_USERNAME || 'admin'
const secret = () => new TextEncoder().encode(process.env.SECRET_KEY)

export async function login(username, password) {
  const hash = process.env.ADMIN_PASSWORD_HASH
  if (!hash || username !== ADMIN_USERNAME() || !password) return null
  const ok = await argon2Verify({ password, hash }).catch(() => false)
  if (!ok) return null
  const minutes = Number(process.env.GET_TIME || 30)
  return new SignJWT({ sub: username })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime(`${minutes}m`)
    .sign(secret())
}

// Authorization: Bearer <token> 가 관리자 토큰이면 true
export async function isAdmin(req) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || '')
  if (!m) return false
  try {
    const { payload } = await jwtVerify(m[1], secret(), { algorithms: ['HS256'] })
    return payload.sub === ADMIN_USERNAME()
  } catch {
    return false
  }
}
