import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Receipt } from '../Receipt'
import { api, getStoredUser, RequestError, zar } from '../api'
import type { CarInventory, Customer, Invoice, Part } from '../types'
import { Badge, Button, Empty, ErrorText, Field, Modal, PageHeader, SearchBox } from '../ui'

type CartLine =
  | { kind: 'part'; part: Part; quantity: number; discount: number }
  | { kind: 'car'; car: CarInventory; discount: number }

type Attempt = {
  id: string
  body: {
    customerId: number | null
    discount: number
    paymentMethod: string
    items: { partId: number; quantity: number; discount: number; unitPrice: number }[]
    cars: { carInventoryId: number; discount: number }[]
  }
}

export function PosPage() {
  const [search, setSearch] = useState('')
  const [parts, setParts] = useState<Part[]>([])
  const [cars, setCars] = useState<CarInventory[]>([])
  const [catalog, setCatalog] = useState<'parts' | 'cars'>('parts')
  const [customers, setCustomers] = useState<Customer[]>([])
  const [customerId, setCustomerId] = useState<number | ''>('')
  const [customerOpen, setCustomerOpen] = useState(false)
  const [customerBusy, setCustomerBusy] = useState(false)
  const [customerError, setCustomerError] = useState<string | null>(null)
  const [customerForm, setCustomerForm] = useState({ firstName: '', lastName: '', phone: '', email: '', address: '' })
  const [cart, setCart] = useState<CartLine[]>([])
  const [discount, setDiscount] = useState(0)
  const [method, setMethod] = useState('Cash')
  const [error, setError] = useState<string | null>(null)
  const [quoteMessage, setQuoteMessage] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<Invoice | null>(null)
  const storageKey = 'pending-checkout-' + getStoredUser()?.id
  const [pending, setPending] = useState<Attempt | null>(() => {
    try { return JSON.parse(sessionStorage.getItem(storageKey) || 'null') as Attempt | null }
    catch { return null }
  })
  const [busy, setBusy] = useState(false)

  const loadParts = () =>
    api.parts(`?searchTerm=${encodeURIComponent(search)}&status=Available`).then(setParts).catch((e: Error) => setError(e.message))
  const loadCars = () =>
    api.cars(search).then(setCars).catch((e: Error) => setError(e.message))

  useEffect(() => {
    void loadParts()
    void loadCars()
    api.customers().then(setCustomers).catch((e: Error) => setError(e.message))
  }, [])

  const addPart = (part: Part) => {
    setCart((current) => {
      const found = current.find((l) => l.kind === 'part' && l.part.id === part.id)
      if (found?.kind === 'part') return current.map((l) => l.kind === 'part' && l.part.id === part.id ? { ...l, quantity: Math.min(l.quantity + 1, part.quantity) } : l)
      return [...current, { kind: 'part', part, quantity: 1, discount: 0 }]
    })
  }

  const addCar = (car: CarInventory) => {
    setCart((current) => current.some((l) => l.kind === 'car' && l.car.id === car.id)
      ? current
      : [...current, { kind: 'car', car, discount: 0 }])
  }

  const createCustomer = async (e: FormEvent) => {
    e.preventDefault()
    setCustomerBusy(true)
    setCustomerError(null)
    try {
      const customer = await api.createCustomer({
        ...customerForm,
        email: customerForm.email || null,
        address: customerForm.address || null,
      })
      setCustomers((current) => [...current, customer])
      setCustomerId(customer.id)
      setCustomerForm({ firstName: '', lastName: '', phone: '', email: '', address: '' })
      setCustomerOpen(false)
    } catch (err) {
      setCustomerError(err instanceof Error ? err.message : 'Could not add customer')
    } finally {
      setCustomerBusy(false)
    }
  }

  const subTotal = cart.reduce((sum, l) =>
    sum + (l.kind === 'part' ? l.part.sellingPrice * l.quantity : l.car.sellingPrice) - l.discount, 0)
  const total = Math.max(0, subTotal - discount)
  const vat = Math.round(total * 100 * 0.15) / 100
  const invoiceTotal = total + vat

  const saveQuote = async () => {
    if (customerId === '') {
      setError('Select a customer before saving a quotation.')
      return
    }
    if (cart.length === 0 || busy) return

    setError(null)
    setQuoteMessage(null)
    try {
      const quote = await api.createQuote({
        customerId,
        discount,
        items: cart.filter((l): l is Extract<CartLine, { kind: 'part' }> => l.kind === 'part')
          .map(l => ({ partId: l.part.id, quantity: l.quantity, unitPrice: l.part.sellingPrice, discount: l.discount })),
        cars: cart.filter((l): l is Extract<CartLine, { kind: 'car' }> => l.kind === 'car')
          .map(l => ({ carInventoryId: l.car.id, discount: l.discount })),
      })
      setCart([])
      setDiscount(0)
      setQuoteMessage(`Quotation ${quote.quoteNumber} saved. Inventory is not reserved.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save quotation')
    }
  }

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
          items: cart.filter((l): l is Extract<CartLine, { kind: 'part' }> => l.kind === 'part')
            .map(l => ({ partId: l.part.id, quantity: l.quantity, unitPrice: l.part.sellingPrice, discount: l.discount })),
          cars: cart.filter((l): l is Extract<CartLine, { kind: 'car' }> => l.kind === 'car')
            .map(l => ({ carInventoryId: l.car.id, discount: l.discount })),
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
      setQuoteMessage(null)
      await loadParts()
      await loadCars()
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
  const availableCars = useMemo(() => cars.filter((car) => car.status === 'Available'), [cars])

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
      <PageHeader title="Point of sale" subtitle="Search parts or cars, add them to the cart, then checkout or save a quotation" />
      <ErrorText error={error} />
      {quoteMessage ? <p role="status" className="hint">{quoteMessage} <Link to="/quotes">View quotations</Link></p> : null}
      <div className="pos-layout">
        <div className="card">
          <SearchBox value={search} onChange={setSearch} placeholder="Toyota Corolla Alternator" onSubmit={() => { void loadParts(); void loadCars() }} />
          <div className="page-actions">
            <Button variant={catalog === 'parts' ? undefined : 'ghost'} onClick={() => setCatalog('parts')}>Parts</Button>
            <Button variant={catalog === 'cars' ? undefined : 'ghost'} onClick={() => setCatalog('cars')}>Cars</Button>
          </div>
          {catalog === 'parts' && (available.length === 0 ? <Empty text="No available parts" /> : (
            <table>
              <thead><tr><th>Part</th><th>Fitment</th><th>Location</th><th>Price</th><th></th></tr></thead>
              <tbody>
                {available.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}<div className="hint">{p.partNumber} · {p.condition}</div></td>
                    <td>{p.vehicleMake ? `${p.vehicleMake} ${p.vehicleModel} ${p.vehicleYear}` : '—'}</td>
                    <td>{p.locationName}</td>
                    <td>{zar(p.sellingPrice)}</td>
                    <td><Button variant="ghost" onClick={() => addPart(p)}>Add</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
          {catalog === 'cars' && (availableCars.length === 0 ? <Empty text="No available cars" /> : (
            <table>
              <thead><tr><th>Car</th><th>Year</th><th>VIN</th><th>Condition</th><th>Price</th><th></th></tr></thead>
              <tbody>
                {availableCars.map((car) => (
                  <tr key={car.id}>
                    <td>{car.make} {car.model}<div className="hint">{car.registrationNumber || 'Unregistered'}</div></td>
                    <td>{car.year}</td>
                    <td>{car.vin}</td>
                    <td>{car.condition}</td>
                    <td>{zar(car.sellingPrice)}</td>
                    <td><Button variant="ghost" onClick={() => addCar(car)}>Add</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
        <form className="card stack" onSubmit={checkout}>
          <h3>Cart</h3>
          {cart.length === 0 ? <Empty text="Cart is empty" /> : (
            <div className="cart">
              {cart.map((l) => (
                <div className="cart-item" key={`${l.kind}-${l.kind === 'part' ? l.part.id : l.car.id}`}>
                  <div>
                    <strong>{l.kind === 'part' ? l.part.name : `${l.car.make} ${l.car.model} (${l.car.year})`}</strong>
                    <div className="hint">
                      {zar(l.kind === 'part' ? l.part.sellingPrice : l.car.sellingPrice)}
                      {l.kind === 'part' ? ` × ${l.quantity}` : ' · Whole car'}
                    </div>
                  </div>
                  <Button variant="ghost" onClick={() => setCart((c) => c.filter((x) => {
                    const sameLine = x.kind === 'part'
                      ? l.kind === 'part' && x.part.id === l.part.id
                      : l.kind === 'car' && x.car.id === l.car.id
                    return !sameLine
                  }))}>Remove</Button>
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
          <Button type="button" variant="ghost" onClick={() => { setCustomerError(null); setCustomerOpen(true) }}>Add customer</Button>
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
          <Button type="button" variant="ghost" disabled={busy || cart.length === 0 || customerId === ''} onClick={() => void saveQuote()}>
            Save quotation
          </Button>
          <Button type="submit" disabled={busy || cart.length === 0}>{busy ? 'Processing…' : 'Checkout & pay'}</Button>
        </form>
      </div>
      {customerOpen ? (
        <Modal title="Add customer" onClose={() => setCustomerOpen(false)}>
          <ErrorText error={customerError} />
          <form onSubmit={createCustomer} className="form-grid">
            <Field label="First name"><input value={customerForm.firstName} onChange={(e) => setCustomerForm({ ...customerForm, firstName: e.target.value })} required /></Field>
            <Field label="Last name"><input value={customerForm.lastName} onChange={(e) => setCustomerForm({ ...customerForm, lastName: e.target.value })} required /></Field>
            <Field label="Phone"><input value={customerForm.phone} onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })} required /></Field>
            <Field label="Email"><input value={customerForm.email} onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })} /></Field>
            <Field label="Address"><textarea value={customerForm.address} onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })} /></Field>
            <div style={{ gridColumn: '1 / -1' }}>
              <Button type="submit" disabled={customerBusy}>{customerBusy ? 'Saving…' : 'Save customer'}</Button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
