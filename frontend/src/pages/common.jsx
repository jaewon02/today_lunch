export function Status({ loading, error, empty, emptyText }) {
  if (error) return <div className="notice error">{error}</div>
  if (loading) return <div className="notice">불러오는 중…</div>
  if (empty) return <div className="notice">{emptyText}</div>
  return null
}

export function RestaurantSelect({ restaurants, value, onChange }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} required>
      <option value="" disabled>식당 선택</option>
      {restaurants.map((r) => (
        <option key={r.rest_name} value={r.rest_name}>{r.rest_name}</option>
      ))}
    </select>
  )
}
