import { useEffect, useRef, useState } from 'react'
import { api, formatDate, formatPrice, today } from '../api'
import { Status } from './common'

export default function WeekMenu() {
  const [days, setDays] = useState(null)
  const [restNames, setRestNames] = useState([])
  const [prices, setPrices] = useState({})
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.weekMenus(), api.restaurants()])
      .then(([week, rests]) => {
        // 열 순서: 등록된 식당 순서 + (혹시 목록에 없는 식당이 메뉴에 있으면 뒤에 추가)
        setPrices(Object.fromEntries(rests.map((r) => [r.rest_name, r.price])))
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
                <Carousel cols={restNames.length}>
                  {/* 그날 메뉴가 없는 식당은 칸 자체를 숨김 (열 너비는 --cols로 날짜 간 통일) */}
                  {restNames.filter((n) => byRest[n]).map((n) => (
                    <div key={n} className="wt-cell">
                      <div className="wt-cell-head">
                        <span className="wt-cell-rest">{n}</span>
                        {prices[n] != null && <span className="price">{formatPrice(prices[n])}</span>}
                      </div>
                      <ul className="chips">
                        {byRest[n].map((m, i) => <li key={i}>{m}</li>)}
                      </ul>
                    </div>
                  ))}
                </Carousel>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

// 식당 카드 가로 목록: 스크롤바 대신 좌우 화살표 버튼으로 넘김 (스와이프/트랙패드도 가능)
function Carousel({ cols, children }) {
  const ref = useRef(null)
  const [edge, setEdge] = useState({ start: true, end: true })

  const update = () => {
    const el = ref.current
    if (!el) return
    setEdge({ start: el.scrollLeft <= 1, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 })
  }

  // 크기가 바뀌면 브라우저가 스크롤 위치를 scroll 이벤트 없이 복원하기도 해서, 한 프레임 뒤에 다시 계산
  useEffect(() => {
    update()
    const ro = new ResizeObserver(() => requestAnimationFrame(update))
    ro.observe(ref.current)
    for (const card of ref.current.children) ro.observe(card)
    return () => ro.disconnect()
  }, [])

  // 보이는 너비의 80%만큼 이동 (카드 일부가 겹쳐 보여 위치를 잃지 않게)
  const move = (dir) => ref.current.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' })

  return (
    <div className="carousel">
      {!edge.start && (
        <button type="button" className="carousel-btn prev" onClick={() => move(-1)} aria-label="이전 식당">‹</button>
      )}
      <div ref={ref} className="wt-row" style={{ '--cols': cols }} onScroll={update}>
        {children}
      </div>
      {!edge.end && (
        <button type="button" className="carousel-btn next" onClick={() => move(1)} aria-label="다음 식당">›</button>
      )}
    </div>
  )
}
