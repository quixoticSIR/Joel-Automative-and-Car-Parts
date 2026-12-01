import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Receipt } from '../Receipt'
import { api, getStoredUser, RequestError, zar } from '../api'
import type { Customer, Invoice, Part } from '../types'
import { Badge, Button, Empty, ErrorText, Field, PageHeader, SearchBox } from '../ui'

type CartLine = { part: Part; quantity: number; discount: number }

type Attempt = {
  id: string
  body: { customerId: number | null; discount: number; paymentMethod: string; items: { partId: number; quantity: number; discount: number; unitPrice: number }[] }
}

export function PosPage() {
  const [search, setSearch] = useState('')
  const [parts, setParts] = useState<Part[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [customerId, setCustomerId] = useState<number | ''>('')
  const [cart, setCart] = useState<CartLine[]>([])
  const [discount, setDiscount] = useState(0)
  const [method, setMethod] = useState('Cash')
  const [error, setError] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<Invoice | null>(null)
  const storageKey = 'pending-checkout-' + getStoredUser()?.id
  const [pending, setPending] = useState<Attempt | null>(() => {
    try { return JSON.parse(sessionStorage.getItem(storageKey) || 'null') as Attempt | null }
    catch { return null }
  })
  const [busy, setBusy] = useState(false)

  const loadParts = () =>
    api.parts(`?searchTerm=${encodeURIComponent(search)}&status=Available`).then(setParts).catch((e: Error) => setError(e.message))

  useEffect(() => {
    void loadParts()
    api.customers().then(setCustomers).catch((e: Error) => setError(e.message))
  }, [])

  const add = (part: Part) => {
    setCart((current) => {
      const found = current.find((l) => l.part.id === part.id)
      if (found) return current.map((l) => l.part.id === part.id ? { ...l, quantity: Math.min(l.quantity + 1, part.quantity) } : l)
      return [...current, { part, quantity: 1, discount: 0 }]
    })
  }

  const subTotal = cart.reduce((sum, l) => sum + l.part.sellingPrice * l.quantity - l.discount, 0)
  const total = Math.max(0, subTotal - discount)
  const vat = Math.round(Math.round(total * 100) * 15 / 100) / 100
  const invoiceTotal = total + vat

  const checkout = async (e: FormEvent) => {
    e.preventDefault()
    if (busy || (!pending && cart.length === 0)) return
    setBusy(true)
    setError(null)
    try {
      const attempt = pending ?? {
        id: Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join(''),
        body: {
          customerId: customerId === '' ? null : customerId, discount, paymentMethod: method,
          items: cart.map(l => ({ partId: l.part.id, quantity: l.quantity, unitPrice: l.part.sellingPrice, discount: l.discount })),
        },
      }
      sessionStorage.setItem(storageKey, JSON.stringify(attempt))
      setPending(attempt)
      const invoice = await api.checkout(attempt.id, attempt.body)
      sessionStorage.removeItem(storageKey)
      setPending(null)
      setReceipt(invoice)
      setMethod(attempt.body.paymentMethod)
      setCart([])
      setDiscount(0)
      setCustomerId('')
      await loadParts()
    } catch (err) {
      if (err instanceof RequestError && err.status === 400) {
        sessionStorage.removeItem(storageKey)
        setPending(null)
        void loadParts()
      }
      setError(err instanceof Error ? err.message : 'Checkout failed')
    } finally {
      setBusy(false)
    }
  }

  const available = useMemo(() => parts.filter((p) => p.status === 'Available' && p.quantity > 0), [parts])

  if (receipt) return <Receipt invoice={receipt} method={method} closeLabel="New sale" onClose={() => { setReceipt(null); setMethod('Cash') }} />
  if (pending) return (
    <form className="card stack" onSubmit={checkout}>
      <h1>Confirming checkout</h1>
      <p>{busy ? 'Saving the sale and payment…' : 'Retry this checkout to retrieve its receipt.'}</p>
      <ErrorText error={error} />
      <Button type="submit" disabled={busy}>Retry checkout</Button>
    </form>
  )

  return (
    <div>
      <PageHeader title="Point of sale" subtitle="Search a part, add it to the cart, then checkout" />
      <ErrorText error={error} />
      <div className="pos-layout">
        <div className="card">
          <SearchBox value={search} onChange={setSearch} placeholder="Toyota Corolla Alternator" onSubmit={() => void loadParts()} />
          {available.length === 0 ? <Empty text="No available parts" /> : (
            <table>
              <thead><tr><th>Part</th><th>Fitment</th><th>Location</th><th>Price</th><th></th></tr></thead>
              <tbody>
                {available.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}<div className="hint">{p.partNumber} · {p.condition}</div></td>
                    <td>{p.vehicleMake ? `${p.vehicleMake} ${p.vehicleModel} ${p.vehicleYear}` : '—'}</td>
                    <td>{p.locationName}</td>
                    <td>{zar(p.sellingPrice)}</td>
                    <td><Button variant="ghost" onClick={() => add(p)}>Add</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <form className="card stack" onSubmit={checkout}>
          <h3>Cart</h3>
          {cart.length === 0 ? <Empty text="Cart is empty" /> : (
            <div className="cart">
              {cart.map((l) => (
                <div className="cart-item" key={l.part.id}>
                  <div>
                    <strong>{l.part.name}</strong>
                    <div className="hint">{zar(l.part.sellingPrice)} × {l.quantity}</div>
                  </div>
                  <Button variant="ghost" onClick={() => setCart((c) => c.filter((x) => x.part.id !== l.part.id))}>Remove</Button>
                </div>
              ))}
            </div>
          )}
          <Field label="Customer">
            <select value={customerId} onChange={(e) => setCustomerId(e.target.value === '' ? '' : Number(e.target.value))}>
              <option value="">Walk-in</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>)}
            </select>
          </Field>
          <Field label="Sale discount">
            <input type="number" min="0" max={Number(subTotal.toFixed(2))} step="0.01" value={discount} onChange={(e) => setDiscount(Number(e.target.value))} />
          </Field>
          <Field label="Payment method">
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              <option>Cash</option><option>Card</option><option>EFT</option>
            </select>
          </Field>
          <p>Subtotal {zar(subTotal)}</p>
          <p>VAT 15% {zar(vat)}</p>
          <p><strong>Invoice total {zar(invoiceTotal)}</strong></p>
          <Badge value={method} />
          <Button type="submit" disabled={busy || cart.length === 0}>{busy ? 'Processing…' : 'Checkout & pay'}</Button>
        </form>
      </div>
    </div>
  )
}
