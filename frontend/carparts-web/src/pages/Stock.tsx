import { type FormEvent, useEffect, useState } from 'react'
import { api, when } from '../api'
import type { Part, StockMovement } from '../types'
import { Button, Empty, ErrorText, Field, Modal, PageHeader } from '../ui'

export function StockPage() {
  const [items, setItems] = useState<StockMovement[]>([])
  const [parts, setParts] = useState<Part[]>([])
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [partId, setPartId] = useState(0)
  const [qty, setQty] = useState(0)
  const [reason, setReason] = useState('')

  const load = () => api.movements().then(setItems).catch((e: Error) => setError(e.message))
  useEffect(() => {
    void load()
    api.parts().then(setParts).catch((e: Error) => setError(e.message))
  }, [])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await api.adjustStock({ partId, quantity: qty, reason })
      setOpen(false)
      await Promise.all([load(), api.parts().then(setParts)])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Adjustment failed')
    }
  }

  return (
    <div>
      <PageHeader title="Stock movements" subtitle="Audit trail for every inventory change"
        actions={<Button disabled={!parts.length} onClick={() => { setOpen(true); setPartId(parts[0]?.id ?? 0); setQty(0); setReason('') }}>Adjustment</Button>} />
      <ErrorText error={error} />
      {items.length === 0 ? <Empty text="No movements yet" /> : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Part</th><th>Type</th><th>Qty</th><th>Reference</th><th>Reason</th><th>User</th></tr></thead>
            <tbody>
              {items.map((m) => (
                <tr key={m.id}>
                  <td>{when(m.createdAt)}</td>
                  <td>{m.partName}</td>
                  <td>{m.movementType}</td>
                  <td>{m.quantity > 0 ? `+${m.quantity}` : m.quantity}</td>
                  <td>{m.reference ?? '—'}</td>
                  <td>{m.reason ?? '—'}</td>
                  <td>{m.userName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open ? (
        <Modal title="Stock adjustment" onClose={() => setOpen(false)}>
          <ErrorText error={error} />
          <form onSubmit={save} className="stack">
            <Field label="Part">
              <select value={partId} onChange={(e) => setPartId(Number(e.target.value))}>
                {parts.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.quantity} on hand)</option>)}
              </select>
            </Field>
            <Field label="Quantity change"><input type="number" value={qty} onChange={(e) => setQty(Number(e.target.value))} required /></Field>
            <Field label="Reason"><input value={reason} onChange={(e) => setReason(e.target.value)} required /></Field>
            <Button type="submit" disabled={!qty}>Save</Button>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
