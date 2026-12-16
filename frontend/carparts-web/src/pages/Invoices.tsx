import { type FormEvent, useEffect, useState } from 'react'
import { api, zar, when } from '../api'
import { Receipt } from '../Receipt'
import type { Invoice } from '../types'
import { Badge, Button, Empty, ErrorText, Field, Modal, PageHeader, SearchBox } from '../ui'

export function InvoicesPage() {
  const [receipt, setReceipt] = useState<Invoice | null>(null)
  const [items, setItems] = useState<Invoice[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [paying, setPaying] = useState<Invoice | null>(null)
  const [amount, setAmount] = useState(0)
  const [method, setMethod] = useState('Cash')
  const [reference, setReference] = useState('')

  const load = () => api.invoices(search).then(setItems).catch((e: Error) => setError(e.message))
  useEffect(() => { void load() }, [])

  const pay = async (e: FormEvent) => {
    e.preventDefault()
    if (!paying) return
    try {
      await api.createPayment({ invoiceId: paying.id, amount, paymentMethod: method, reference: reference || null })
      setPaying(null)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed')
    }
  }

  if (receipt) return <Receipt invoice={receipt} closeLabel="Back to invoices" onClose={() => setReceipt(null)} />

  return (
    <div>
      <PageHeader title="Invoices" subtitle="VAT invoices generated from completed sales" />
      <SearchBox value={search} onChange={setSearch} placeholder="Invoice or sale number" onSubmit={() => void load()} />
      <ErrorText error={error} />
      {items.length === 0 ? <Empty text="No invoices" /> : items.map((inv) => {
        const due = Math.max(0, inv.totalAmount - inv.amountPaid)
        return (
          <div className="card" key={inv.id}>
            <h3>{inv.invoiceNumber} <Badge value={inv.status} /></h3>
            <p className="hint">{when(inv.invoiceDate)} · {inv.customerName ?? 'Walk-in'} · Sale {inv.saleNumber}</p>
            <table>
              <thead><tr><th>Part</th><th>Qty</th><th>Total</th></tr></thead>
              <tbody>
                {inv.items.map((i) => (
                  <tr key={`part-${i.id}`}><td>{i.partName}</td><td>{i.quantity}</td><td>{zar(i.totalPrice)}</td></tr>
                ))}
                {inv.cars.map((car) => (
                  <tr key={`car-${car.id}`}><td>{car.make} {car.model} ({car.year}) · VIN {car.vin}</td><td>1</td><td>{zar(car.totalPrice)}</td></tr>
                ))}
              </tbody>
            </table>
            <p>Subtotal {zar(inv.subTotal)} · Discount {zar(inv.discount)} · VAT {zar(inv.taxAmount)}</p>
            <p><strong>Total {zar(inv.totalAmount)}</strong> · Paid {zar(inv.amountPaid)}</p>
            {inv.status === 'Paid' && <Button variant="ghost" onClick={() => setReceipt(inv)}>View receipt</Button>}
            {due > 0 && inv.status !== 'Cancelled' ? (
              <Button onClick={() => { setPaying(inv); setAmount(Number(due.toFixed(2))); setMethod('Cash'); setReference('') }}>Record payment</Button>
            ) : null}
          </div>
        )
      })}
      {paying ? (
        <Modal title={`Pay ${paying.invoiceNumber}`} onClose={() => setPaying(null)}>
          <ErrorText error={error} />
          <form onSubmit={pay} className="stack">
            <Field label="Amount"><input type="number" min="0.01" max={(paying.totalAmount - paying.amountPaid).toFixed(2)} step="0.01" value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></Field>
            <Field label="Method">
              <select value={method} onChange={(e) => setMethod(e.target.value)}>
                <option>Cash</option><option>Card</option><option>EFT</option>
              </select>
            </Field>
            <Field label="Reference"><input value={reference} onChange={(e) => setReference(e.target.value)} /></Field>
            <Button type="submit">Save payment</Button>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
