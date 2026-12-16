import { useEffect, useState } from 'react'
import { api, zar, when } from '../api'
import type { Sale } from '../types'
import { Badge, Button, Empty, ErrorText, PageHeader, SearchBox } from '../ui'

export function SalesPage() {
  const [items, setItems] = useState<Sale[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)

  const load = () => api.sales(search).then(setItems).catch((e: Error) => setError(e.message))
  useEffect(() => { void load() }, [])

  const cancel = async (id: number) => {
    if (!confirm('Cancel this sale and restore stock?')) return
    try {
      await api.cancelSale(id)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancel failed')
    }
  }

  return (
    <div>
      <PageHeader title="Sales" subtitle="Completed and cancelled transactions" />
      <SearchBox value={search} onChange={setSearch} placeholder="Sale number or customer" onSubmit={() => void load()} />
      <ErrorText error={error} />
      {items.length === 0 ? <Empty text="No sales yet" /> : items.map((s) => (
        <div className="card" key={s.id}>
          <h3>{s.saleNumber} <Badge value={s.status} /></h3>
          <p className="hint">{when(s.saleDate)} · {s.customerName ?? 'Walk-in'} · {s.userName} · Invoice {s.invoiceNumber ?? '—'}</p>
          <table>
            <thead><tr><th>Part</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead>
            <tbody>
              {s.items.map((i) => (
                <tr key={`part-${i.id}`}><td>{i.partName}</td><td>{i.quantity}</td><td>{zar(i.unitPrice)}</td><td>{zar(i.totalPrice)}</td></tr>
              ))}
              {s.cars.map((car) => (
                <tr key={`car-${car.id}`}><td>{car.make} {car.model} ({car.year}) · VIN {car.vin}</td><td>1</td><td>{zar(car.unitPrice)}</td><td>{zar(car.totalPrice)}</td></tr>
              ))}
            </tbody>
          </table>
          <p><strong>Total {zar(s.totalAmount)}</strong> via {s.paymentMethod}</p>
          {s.status === 'Completed' ? <Button variant="danger" onClick={() => void cancel(s.id)}>Cancel sale</Button> : null}
        </div>
      ))}
    </div>
  )
}
