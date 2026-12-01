import { type FormEvent, useEffect, useState } from 'react'
import { api, zar } from '../api'
import type { ReturnRecord, Sale } from '../types'
import { Badge, Button, Empty, ErrorText, Field, Modal, PageHeader, SearchBox } from '../ui'

export function ReturnsPage() {
  const [items, setItems] = useState<ReturnRecord[]>([])
  const [sales, setSales] = useState<Sale[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [saleId, setSaleId] = useState<number | ''>('')
  const [saleItemId, setSaleItemId] = useState<number | ''>('')
  const [reason, setReason] = useState('')
  const [refund, setRefund] = useState(0)
  const [notes, setNotes] = useState('')
  const [damaged, setDamaged] = useState(false)

  const load = async () => {
    try {
      setItems(await api.returns())
      setSales(await api.sales(search))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Load failed')
    }
  }
  useEffect(() => { void load() }, [])

  const selectedSale = sales.find((s) => s.id === saleId)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (saleItemId === '') return
    try {
      await api.createReturn({
        saleItemId,
        reason,
        refundAmount: refund,
        notes: notes || null,
        isDamaged: damaged,
      })
      setOpen(false)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Return failed')
    }
  }

  return (
    <div>
      <PageHeader title="Returns" subtitle="Find a sale from an invoice, then return a part"
        actions={<Button onClick={() => { setOpen(true); setSaleId(''); setSaleItemId(''); setReason(''); setRefund(0); setNotes(''); setDamaged(false); setError(null) }}>Process return</Button>} />
      <SearchBox value={search} onChange={setSearch} placeholder="Filter sales by number or customer" onSubmit={() => void load()} />
      <ErrorText error={error} />
      {items.length === 0 ? <Empty text="No returns recorded" /> : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Sale</th><th>Part</th><th>Reason</th><th>Refund</th><th>Status</th></tr></thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id}>
                  <td>{r.saleNumber}</td>
                  <td>{r.partName}</td>
                  <td>{r.reason}</td>
                  <td>{zar(r.refundAmount)}</td>
                  <td><Badge value={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open ? (
        <Modal title="Process return" onClose={() => setOpen(false)}>
          <ErrorText error={error} />
          <form onSubmit={submit} className="stack">
            <Field label="Sale">
              <select value={saleId} onChange={(e) => { setSaleId(e.target.value === '' ? '' : Number(e.target.value)); setSaleItemId('') }}>
                <option value="">Select sale</option>
                {sales.filter((s) => s.status === 'Completed').map((s) => (
                  <option key={s.id} value={s.id}>{s.saleNumber} · {s.invoiceNumber} · {s.customerName ?? 'Walk-in'}</option>
                ))}
              </select>
            </Field>
            <Field label="Part">
              <select value={saleItemId} onChange={(e) => {
                const id = e.target.value === '' ? '' : Number(e.target.value)
                setSaleItemId(id)
                const item = selectedSale?.items.find((i) => i.id === id)
                if (item && selectedSale) setRefund(Math.min(item.totalPrice, selectedSale.totalAmount))
              }}>
                <option value="">Select part</option>
                {selectedSale?.items.filter(i => !items.some(r => r.saleItemId === i.id && r.status === 'Approved')).map((i) => (
                  <option key={i.id} value={i.id}>{i.partName} × {i.quantity} ({zar(i.totalPrice)})</option>
                ))}
              </select>
            </Field>
            <Field label="Reason"><input value={reason} onChange={(e) => setReason(e.target.value)} required /></Field>
            <Field label="Refund amount"><input type="number" min="0" step="0.01" value={refund} onChange={(e) => setRefund(Number(e.target.value))} /></Field>
            <Field label="Notes"><textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
            <label className="field">
              <span>
                <input type="checkbox" checked={damaged} onChange={(e) => setDamaged(e.target.checked)} /> Mark as damaged (do not restock)
              </span>
            </label>
            <Button type="submit" disabled={saleItemId === ''}>Save return</Button>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
