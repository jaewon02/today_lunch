import { useEffect, useState } from 'react'
import { api, formatDate, formatPrice, today } from '../api'
import { RestaurantSelect, Status } from './common'

export default function DateMenu() {
  const [restaurants, setRestaurants] = useState(null)
  const [rest, setRest] = useState('')
  const [date, setDate] = useState(today())
  const [menus, setMenus] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.restaurants()
      .then((list) => {
        setRestaurants(list)
        if (list.length) setRest(list[0].rest_name)
      })
      .catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    if (!rest || !date) return
    setLoading(true)
    setError('')
    api.menusByDate(rest, date)
      .then(setMenus)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [rest, date])

  const { label, weekday } = formatDate(date || today())
  const restPrice = restaurants?.find((r) => r.rest_name === rest)?.price

  return (
    <section>
      <div className="section-head">
        <h2>식당별 조회</h2>
        <p className="muted">식당과 날짜를 골라 메뉴를 확인하세요</p>
      </div>
      <div className="toolbar">
        <RestaurantSelect restaurants={restaurants ?? []} value={rest} onChange={setRest} />
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <button className="btn ghost" onClick={() => setDate(today())}>오늘</button>
      </div>

      {restaurants?.length === 0 ? (
        <div className="notice">등록된 식당이 없어요. 관리 탭에서 식당을 추가하세요.</div>
      ) : (
        <div className="panel">
          {rest && (
            <h3 className="panel-title">
              {rest} · {label} ({weekday})
              {restPrice != null && <span className="price">{formatPrice(restPrice)}</span>}
            </h3>
          )}
          <Status loading={loading || !restaurants} error={error} empty={menus?.length === 0} emptyText="이 날짜에 등록된 메뉴가 없어요." />
          {!loading && !error && menus?.length > 0 && (
            <ul className="chips large">
              {menus.map((m) => <li key={m.id}>{m.menu_name}</li>)}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}
