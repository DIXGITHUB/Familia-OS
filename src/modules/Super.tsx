import { useState, type FormEvent } from 'react'
import { GROCERY_CATEGORIES } from '../lib/helpers'
import { useStore } from '../lib/store'

export default function Super() {
  const { grocery, addGrocery, toggleGrocery, clearCheckedGrocery, deleteGrocery, memberName } = useStore()
  const [title, setTitle] = useState('')
  const [qty, setQty] = useState('')
  const [category, setCategory] = useState(GROCERY_CATEGORIES[0])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    await addGrocery({ title: title.trim(), qty: qty.trim(), category })
    setTitle('')
    setQty('')
  }

  const pending = grocery.filter((g) => !g.checked)
  const done = grocery.filter((g) => g.checked)
  const categories = Array.from(new Set(pending.map((g) => g.category)))

  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="row between">
        <div>
          <h1 className="h1">Lista de compras</h1>
          <div className="small muted">En vivo entre toda la familia</div>
        </div>
        {done.length > 0 && (
          <button className="btn soft sm" onClick={() => void clearCheckedGrocery()}>
            Limpiar comprados ({done.length})
          </button>
        )}
      </div>

      <form className="card col" style={{ gap: 10 }} onSubmit={(e) => void submit(e)}>
        <div className="row nw" style={{ gap: 8 }}>
          <input className="input grow" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej: Paltas, leche, pan…" />
          <input className="input" style={{ width: 88 }} value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Cant." />
        </div>
        <div className="row between">
          <select className="select" style={{ width: 'auto', flex: 1 }} value={category} onChange={(e) => setCategory(e.target.value)}>
            {GROCERY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <button className="btn" type="submit" disabled={!title.trim()}>+ Agregar</button>
        </div>
      </form>

      {!grocery.length ? (
        <div className="card empty-box">
          <div className="empty-ico">🛒</div>
          <div className="h2">Lista despejada</div>
          <p className="small muted" style={{ margin: 0 }}>Cuando falte algo en la casa, anótalo acá y les aparece al tiro a todos.</p>
        </div>
      ) : (
        <>
          {categories.map((cat) => (
            <section key={cat} className="card col" style={{ gap: 4 }}>
              <div className="small muted" style={{ fontWeight: 800, marginBottom: 4 }}>{cat.toUpperCase()}</div>
              {pending.filter((g) => g.category === cat).map((item) => (
                <div key={item.id} className="grocery-row">
                  <button type="button" className="grocery-check" onClick={() => void toggleGrocery(item)} aria-label={`Marcar ${item.title}`} />
                  <div className="grow" onClick={() => void toggleGrocery(item)} style={{ cursor: 'pointer' }}>
                    <div className="grocery-title" style={{ fontWeight: 600 }}>
                      {item.title} {item.qty && <span className="pill" style={{ marginLeft: 4 }}>{item.qty}</span>}
                    </div>
                    <div className="xs muted">Por {memberName(item.created_by)}</div>
                  </div>
                  <button type="button" className="btn ghost sm" onClick={() => void deleteGrocery(item.id)} aria-label="Borrar">✕</button>
                </div>
              ))}
            </section>
          ))}

          {done.length > 0 && (
            <section className="card col" style={{ gap: 4, opacity: 0.8 }}>
              <div className="small muted" style={{ fontWeight: 800, marginBottom: 4 }}>COMPRADOS ({done.length})</div>
              {done.map((item) => (
                <div key={item.id} className="grocery-row done">
                  <button type="button" className="grocery-check on" onClick={() => void toggleGrocery(item)} aria-label={`Desmarcar ${item.title}`}>✓</button>
                  <div className="grow" onClick={() => void toggleGrocery(item)} style={{ cursor: 'pointer' }}>
                    <div className="grocery-title" style={{ fontWeight: 600 }}>{item.title}</div>
                  </div>
                  <button type="button" className="btn ghost sm" onClick={() => void deleteGrocery(item.id)} aria-label="Borrar">✕</button>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  )
}
