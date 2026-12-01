import { useState } from 'react'
import { api, setToken } from '../api'

// 관리자 전용 로그인 (회원가입 없음)
export default function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const res = await api.login(username.trim(), password)
      setToken(res.access_token)
      onLogin()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="login-wrap">
      <form className="panel login" onSubmit={submit}>
        <h2>관리자 로그인</h2>
        <p className="muted">식당·메뉴 등록과 수정은 관리자만 가능합니다.</p>
        <label>
          아이디
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
        </label>
        <label>
          비밀번호
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        {error && <div className="notice error">{error}</div>}
        <button className="btn primary" disabled={busy}>
          {busy ? '처리 중…' : '로그인'}
        </button>
      </form>
    </section>
  )
}
