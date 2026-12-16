import { type FormEvent, useEffect, useState } from 'react'
import { Receipt } from '../Receipt'
import { api, when, zar } from '../api'
import type { Invoice, Quote } from '../types'
import { Badge, Button, Empty, ErrorText, Field, Modal, PageHeader, SearchBox } from '../ui'

export function QuotesPage() {
  const [items, setItems] = useState<Quote[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<Quote | null>(null)
  const [printing, setPrinting] = useState<Quote | null>(null)
  const [paymentMethod, setPaymentMethod] = useState('Cash')
  const [receipt, setReceipt] = useState<Invoice | null>(null)
  const [busy, setBusy] = useState(false)

  const load = () => api.quotes(search).then(setItems).catch((e: Error) => setError(e.message))
  useEffect(() => { void load() }, [])

  const convert = async (e: FormEvent) => {
    e.preventDefault()
    if (!selected || busy) return
    setBusy(true)
    setError(null)
    try {
      const invoice = await api.convertQuote(selected.id, {
        paymentMethod,
        attemptId: crypto.randomUUID(),
      })
      setReceipt(invoice)
      setSelected(null)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not convert quotation')
    } finally {
      setBusy(false)
    }
  }

  const cancel = async (quote: Quote) => {
    if (!confirm(`Cancel quotation ${quote.quoteNumber}?`)) return
    setError(null)
    try {
      await api.cancelQuote(quote.id)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel quotation')
    }
  }

  if (receipt) return (
    <Receipt invoice={receipt} method={paymentMethod} closeLabel="Back to quotations" onClose={() => setReceipt(null)} />
  )
  if (printing) return (
    <section className="quote-document card" aria-label="Quotation">
      <header>
        <img className="company-logo" src="/joel-car-parts-logo.png" alt="Joel Automative and Car Parts" width="1536" height="1024" />
        <h1>Quotation</h1>
        <p>{printing.quoteNumber} · {when(printing.createdAt)}</p>
        <Badge value={printing.status} />
      </header>
      <p>Customer: {printing.customerName}
        {printing.customerAddress ? <><br />Address: {printing.customerAddress}</> : null}
      </p>
      <table>
        <thead><tr><th>Item</th><th>Qty</th><th>Unit price</th><th>Discount</th><th>Total</th></tr></thead>
        <tbody>
          {printing.items.map((item) => (
            <tr key={item.id}>
              <td>{item.description}{item.details ? <small>{item.details}</small> : null}</td>
              <td>{item.quantity}</td>
              <td>{zar(item.unitPrice)}</td>
              <td>{zar(item.discount)}</td>
              <td>{zar(item.totalPrice)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl>
        <dt>Subtotal</dt><dd>{zar(printing.subTotal)}</dd>
        <dt>Quotation discount</dt><dd>{zar(printing.discount)}</dd>
        <dt>VAT (15%)</dt><dd>{zar(printing.taxAmount)}</dd>
        <dt>Total</dt><dd><strong>{zar(printing.totalAmount)}</strong></dd>
      </dl>
      <div className="page-actions">
        <Button onClick={() => window.print()}>Print quotation</Button>
        <Button variant="ghost" onClick={() => setPrinting(null)}>Back to quotations</Button>
      </div>
    </section>
  )

  return (
    <div>
      <PageHeader title="Quotations" subtitle="Saved customer quotations. Stock is not reserved; availability is checked when selling." />
      <SearchBox value={search} onChange={setSearch} placeholder="Quotation number or customer" onSubmit={() => void load()} />
      <ErrorText error={error} />
      {items.length === 0 ? <Empty text="No quotations saved" /> : items.map((quote) => (
        <div className="card" key={quote.id}>
          <h3>{quote.quoteNumber} <Badge value={quote.status} /></h3>
          <p className="hint">{when(quote.createdAt)} · {quote.customerName}</p>
          {quote.customerAddress ? <p className="hint">{quote.customerAddress}</p> : null}
          <table>
            <thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead>
            <tbody>
              {quote.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.description}{item.details ? <div className="hint">{item.details}</div> : null}</td>
                  <td>{item.quantity}</td>
                  <td>{zar(item.unitPrice)}</td>
                  <td>{zar(item.totalPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>Subtotal {zar(quote.subTotal)} · Discount {zar(quote.discount)} · VAT {zar(quote.taxAmount)}</p>
          <p><strong>Total {zar(quote.totalAmount)}</strong></p>
          <div className="page-actions">
            <Button variant="ghost" onClick={() => setPrinting(quote)}>Print quotation</Button>
          {quote.status === 'Open' ? (
            <>
              <Button onClick={() => { setSelected(quote); setPaymentMethod('Cash'); setError(null) }}>Convert to sale</Button>
              <Button variant="danger" onClick={() => void cancel(quote)}>Cancel quotation</Button>
            </>
          ) : null}
          </div>
        </div>
      ))}
      {selected ? (
        <Modal title={`Convert ${selected.quoteNumber} to sale`} onClose={() => setSelected(null)}>
          <ErrorText error={error} />
          <p>Inventory will be checked now. The customer will be charged the quotation total including VAT.</p>
          <form onSubmit={convert} className="stack">
            <Field label="Payment method">
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                <option>Cash</option><option>Card</option><option>EFT</option>
              </select>
            </Field>
            <Button type="submit" disabled={busy}>{busy ? 'Processing…' : 'Confirm sale and payment'}</Button>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
