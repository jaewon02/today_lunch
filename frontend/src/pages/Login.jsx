import { useState } from 'react'
import { api, setToken } from '../api'

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const isSignup = mode === 'signup'

  const switchMode = () => {
    setMode(isSignup ? 'login' : 'signup')
    setError('')
    setPassword('')
    setPassword2('')
  }

  const submit = async (e) => {
    e.preventDefault()
    if (isSignup && password !== password2) {
      setError('비밀번호가 일치하지 않습니다.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const u = username.trim()
      // 가입 성공 시 바로 로그인까지 진행
      if (isSignup) await api.signup(u, password)
      const res = await api.login(u, password)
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
        <h2>{isSignup ? '회원가입' : '로그인'}</h2>
        <p className="muted">식당·메뉴 등록은 로그인 후 가능합니다.</p>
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
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            required
          />
        </label>
        {isSignup && (
          <label>
            비밀번호 확인
            <input type="password" value={password2} onChange={(e) => setPassword2(e.target.value)} autoComplete="new-password" required />
          </label>
        )}
        {error && <div className="notice error">{error}</div>}
        <button className="btn primary" disabled={busy}>
          {busy ? '처리 중…' : isSignup ? '가입하고 로그인' : '로그인'}
        </button>
        <p className="switch">
          {isSignup ? '이미 계정이 있나요?' : '계정이 없나요?'}{' '}
          <button type="button" className="link" onClick={switchMode}>
            {isSignup ? '로그인' : '회원가입'}
          </button>
        </p>
      </form>
    </section>
  )
}
