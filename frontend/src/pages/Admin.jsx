import { useCallback, useEffect, useState } from 'react'
import { api, formatPrice, today } from '../api'
import { RestaurantSelect, Status } from './common'

export default function Admin() {
  const [restaurants, setRestaurants] = useState([])
  // 메뉴 등록/수정 후 관리 목록을 새로고침하기 위한 키
  const [menuVersion, setMenuVersion] = useState(0)

  const loadRestaurants = useCallback(() => {
    api.restaurants().then(setRestaurants).catch(() => {})
  }, [])
  useEffect(loadRestaurants, [loadRestaurants])

  return (
    <section>
      <div className="section-head">
        <h2>관리</h2>
        <p className="muted">식당과 메뉴를 등록·수정합니다</p>
      </div>
      <div className="admin-grid">
        <AddRestaurant onAdded={loadRestaurants} />
        <ManageRestaurants restaurants={restaurants} onSaved={loadRestaurants} />
        <AddMenus restaurants={restaurants} onAdded={() => setMenuVersion((v) => v + 1)} />
        <ManageMenus restaurants={restaurants} version={menuVersion} />
      </div>
    </section>
  )
}

function useSubmit() {
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const run = async (fn, okText) => {
    setBusy(true)
    setMsg(null)
    try {
      await fn()
      setMsg({ ok: true, text: okText })
    } catch (e) {
      setMsg({ ok: false, text: e.message })
    } finally {
      setBusy(false)
    }
  }
  return { msg, busy, run }
}

function Message({ msg }) {
  if (!msg) return null
  return <div className={`notice ${msg.ok ? 'success' : 'error'}`}>{msg.text}</div>
}

// 가격 입력값: 빈칸이면 null (가격 없음)
const toPrice = (v) => (v.trim() === '' ? null : Number(v))

function AddRestaurant({ onAdded }) {
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const { msg, busy, run } = useSubmit()

  const submit = (e) => {
    e.preventDefault()
    const n = name.trim()
    run(async () => {
      await api.addRestaurant(n, toPrice(price))
      setName('')
      setPrice('')
      onAdded()
    }, `'${n}' 식당을 추가했어요.`)
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h3 className="panel-title">식당 추가</h3>
      <div className="row">
        <input placeholder="식당 이름" value={name} onChange={(e) => setName(e.target.value)} required />
        <input
          className="price-input" type="number" min="0" max="1000000" step="100" inputMode="numeric"
          placeholder="가격(원, 선택)" value={price} onChange={(e) => setPrice(e.target.value)}
        />
        <button className="btn primary" disabled={busy}>추가</button>
      </div>
      <Message msg={msg} />
    </form>
  )
}

// 식당 카드 순서(↑ ↓, 누르면 바로 저장)와 1인 가격(빈칸으로 저장하면 가격 표시가 사라짐)
function ManageRestaurants({ restaurants, onSaved }) {
  const [drafts, setDrafts] = useState({})
  // 순서를 바꾸면 서버 응답 전에 먼저 화면에 반영하고, 목록을 다시 받아오면 서버 순서로 맞춘다
  const [ordered, setOrdered] = useState(null)
  useEffect(() => setOrdered(null), [restaurants])
  const list = ordered ?? restaurants
  const { msg, busy, run } = useSubmit()

  const move = (index, dir) => {
    const next = [...list]
    const [item] = next.splice(index, 1)
    next.splice(index + dir, 0, item)
    setOrdered(next)
    run(async () => {
      try {
        await api.updateRestOrder(next.map((r) => r.id))
      } finally {
        onSaved() // 실패하면 서버 순서로 되돌림
      }
    }, '순서를 저장했어요.')
  }

  const valueOf = (r) => drafts[r.id] ?? (r.price == null ? '' : String(r.price))
  const savePrice = (r) =>
    run(async () => {
      await api.updateRestPrice(r.id, toPrice(valueOf(r)))
      setDrafts(({ [r.id]: _, ...rest }) => rest)
      onSaved()
    }, `'${r.rest_name}' 가격을 저장했어요.`)

  return (
    <div className="panel">
      <h3 className="panel-title">식당 순서 · 가격</h3>
      <p className="muted">↑ ↓ 로 메뉴 카드에 보일 순서를 바꿔요.</p>
      {list.length === 0 && <p className="muted">등록된 식당이 없어요.</p>}
      <ul className="price-list">
        {list.map((r, i) => (
          <li key={r.id}>
            <span className="order-btns">
              <button className="btn ghost icon" onClick={() => move(i, -1)} disabled={busy || i === 0} aria-label={`${r.rest_name} 위로`}>↑</button>
              <button className="btn ghost icon" onClick={() => move(i, 1)} disabled={busy || i === list.length - 1} aria-label={`${r.rest_name} 아래로`}>↓</button>
            </span>
            <span className="price-list-name">{r.rest_name}</span>
            <input
              className="price-input" type="number" min="0" max="1000000" step="100" inputMode="numeric"
              placeholder="가격 없음" value={valueOf(r)}
              onChange={(e) => setDrafts((d) => ({ ...d, [r.id]: e.target.value }))}
              onKeyDown={(e) => e.key === 'Enter' && savePrice(r)}
              aria-label={`${r.rest_name} 가격`}
            />
            <button className="btn ghost" onClick={() => savePrice(r)} disabled={busy || drafts[r.id] === undefined}>저장</button>
          </li>
        ))}
      </ul>
      <Message msg={msg} />
    </div>
  )
}

function AddMenus({ restaurants, onAdded }) {
  const [rest, setRest] = useState('')
  const [date, setDate] = useState(today())
  const [draft, setDraft] = useState('')
  const [items, setItems] = useState([])
  const { msg, busy, run } = useSubmit()

  useEffect(() => {
    if (!rest && restaurants.length) setRest(restaurants[0].rest_name)
  }, [restaurants, rest])

  const addItem = () => {
    // 쉼표로 여러 개 한 번에 입력 가능
    const parts = draft.split(',').map((s) => s.trim()).filter(Boolean)
    if (parts.length) setItems((prev) => [...prev, ...parts])
    setDraft('')
  }

  const submit = (e) => {
    e.preventDefault()
    const all = [...items, ...draft.split(',').map((s) => s.trim()).filter(Boolean)]
    if (!all.length) return
    run(async () => {
      await api.addMenus(rest, date, all)
      setItems([])
      setDraft('')
      onAdded()
    }, `${rest}에 메뉴 ${all.length}개를 등록했어요.`)
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h3 className="panel-title">메뉴 등록</h3>
      <div className="row">
        <RestaurantSelect restaurants={restaurants} value={rest} onChange={setRest} />
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
      </div>
      <div className="row">
        <input
          placeholder="메뉴 이름 (Enter 또는 쉼표로 여러 개)"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault()
              addItem()
            }
          }}
        />
        <button type="button" className="btn ghost" onClick={addItem}>담기</button>
      </div>
      {items.length > 0 && (
        <ul className="chips removable">
          {items.map((m, i) => (
            <li key={i}>
              {m}
              <button type="button" aria-label={`${m} 빼기`} onClick={() => setItems(items.filter((_, j) => j !== i))}>×</button>
            </li>
          ))}
        </ul>
      )}
      <button className="btn primary" disabled={busy || !rest || (!items.length && !draft.trim())}>
        등록하기{items.length > 0 && ` (${items.length})`}
      </button>
      <Message msg={msg} />
    </form>
  )
}

function ManageMenus({ restaurants, version }) {
  const [rest, setRest] = useState('')
  const [date, setDate] = useState(today())
  const [menus, setMenus] = useState(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null) // { id, menu_name, time }

  const load = useCallback(() => {
    if (!rest || !date) return
    setError('')
    api.menusByDate(rest, date).then(setMenus).catch((e) => setError(e.message))
  }, [rest, date])
  useEffect(load, [load, version])

  useEffect(() => {
    if (!rest && restaurants.length) setRest(restaurants[0].rest_name)
  }, [restaurants, rest])

  const save = async () => {
    try {
      await api.updateMenu(editing.id, editing.menu_name.trim(), editing.time)
      setEditing(null)
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  const remove = async (m) => {
    if (!confirm(`'${m.menu_name}' 메뉴를 삭제할까요?`)) return
    try {
      await api.deleteMenu(m.id)
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="panel wide">
      <h3 className="panel-title">메뉴 수정 · 삭제</h3>
      <div className="row">
        <RestaurantSelect restaurants={restaurants} value={rest} onChange={setRest} />
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <Status loading={rest && !menus && !error} error={error} empty={menus?.length === 0} emptyText="이 날짜에 등록된 메뉴가 없어요." />
      {menus?.length > 0 && (
        <ul className="menu-list">
          {menus.map((m) =>
            editing?.id === m.id ? (
              <li key={m.id} className="editing">
                <input value={editing.menu_name} onChange={(e) => setEditing({ ...editing, menu_name: e.target.value })} autoFocus />
                <input type="date" value={editing.time} onChange={(e) => setEditing({ ...editing, time: e.target.value })} />
                <button className="btn primary sm" onClick={save} disabled={!editing.menu_name.trim()}>저장</button>
                <button className="btn ghost sm" onClick={() => setEditing(null)}>취소</button>
              </li>
            ) : (
              <li key={m.id}>
                <span className="menu-name">{m.menu_name}</span>
                <button className="btn ghost sm" onClick={() => setEditing({ id: m.id, menu_name: m.menu_name, time: m.time })}>수정</button>
                <button className="btn danger sm" onClick={() => remove(m)}>삭제</button>
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  )
}
