import { useEffect, useState } from 'react'
import { api, formatDate, today } from '../api'
import { Status } from './common'

export default function WeekMenu() {
  const [days, setDays] = useState(null)
  const [restNames, setRestNames] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.weekMenus(), api.restaurants()])
      .then(([week, rests]) => {
        // 열 순서: 등록된 식당 순서 + (혹시 목록에 없는 식당이 메뉴에 있으면 뒤에 추가)
        const names = rests.map((r) => r.rest_name)
        week.forEach((d) => d.rests.forEach((r) => !names.includes(r.rest_name) && names.push(r.rest_name)))
        // 이번 주 메뉴가 하나라도 있는 식당만 열로 사용
        setRestNames(names.filter((n) => week.some((d) => d.rests.some((r) => r.rest_name === n))))
        setDays(week)
      })
      .catch((e) => setError(e.message))
  }, [])

  const t = today()

  return (
    <section>
      <div className="section-head">
        <h2>이번 주 메뉴</h2>
        <p className="muted">오늘부터 7일간 등록된 메뉴</p>
      </div>
      <Status loading={!days && !error} error={error} empty={days?.length === 0} emptyText="이번 주에 등록된 메뉴가 없어요." />
      {days?.length > 0 && (
        <div className="week-list">
          {days.map((day) => {
            const { label, weekday, isWeekend } = formatDate(day.time)
            const isToday = day.time === t
            const byRest = Object.fromEntries(day.rests.map((r) => [r.rest_name, r.menus]))
            return (
              <div key={day.time} className={`wt-day${isToday ? ' today' : ''}`}>
                <div className="wt-date">
                  <span className={`weekday${isWeekend ? ' weekend' : ''}`}>{weekday}</span>
                  <span className="date">{label}</span>
                  {isToday && <span className="badge">오늘</span>}
                </div>
                <div className="wt-row" style={{ '--cols': restNames.length }}>
                  {/* 그날 메뉴가 없는 식당은 칸 자체를 숨김 (열 너비는 --cols로 날짜 간 통일) */}
                  {restNames.filter((n) => byRest[n]).map((n) => (
                    <div key={n} className="wt-cell">
                      <span className="wt-cell-rest">{n}</span>
                      <ul className="chips">
                        {byRest[n].map((m, i) => <li key={i}>{m}</li>)}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
