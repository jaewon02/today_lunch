import { useEffect, useState } from 'react'
import { getToken, clearToken } from './api'
import WeekMenu from './pages/WeekMenu'
import DateMenu from './pages/DateMenu'
import Admin from './pages/Admin'
import Login from './pages/Login'

const TABS = [
  { id: 'week', label: '이번 주 메뉴' },
  { id: 'date', label: '식당별 조회' },
  { id: 'admin', label: '관리' },
]

export default function App() {
  const [tab, setTab] = useState('week')
  const [loggedIn, setLoggedIn] = useState(!!getToken())

  // 토큰 만료(401) 시 api.js가 이벤트를 보냄
  useEffect(() => {
    const onExpired = () => setLoggedIn(false)
    window.addEventListener('auth-expired', onExpired)
    return () => window.removeEventListener('auth-expired', onExpired)
  }, [])

  const logout = () => {
    clearToken()
    setLoggedIn(false)
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">🍱</span>
          <div>
            <h1>오·점·뭐</h1>
            <p>오늘 점심 뭐 먹지?</p>
          </div>
        </div>
        <nav className="tabs">
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'tab active' : 'tab'} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </nav>
        <div className="auth">
          {loggedIn ? (
            <button className="btn ghost" onClick={logout}>로그아웃</button>
          ) : (
            <button className="btn ghost" onClick={() => setTab('admin')}>로그인</button>
          )}
        </div>
      </header>

      <main className="content">
        {tab === 'week' && <WeekMenu />}
        {tab === 'date' && <DateMenu />}
        {tab === 'admin' && (loggedIn ? <Admin /> : <Login onLogin={() => setLoggedIn(true)} />)}
      </main>
    </div>
  )
}
