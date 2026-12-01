import { useEffect, useState } from 'react'
import { api, zar, when } from '../api'
import type { Payment } from '../types'
import { Badge, Empty, ErrorText, PageHeader } from '../ui'

export function PaymentsPage() {
  const [items, setItems] = useState<Payment[]>([])
  const [error, setError] = useState<string | null>(null)
  useEffect(() => { api.payments().then(setItems).catch((e: Error) => setError(e.message)) }, [])
  return (
    <div>
      <PageHeader title="Payments" subtitle="Money received against invoices" />
      <ErrorText error={error} />
      {items.length === 0 ? <Empty text="No payments" /> : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Invoice</th><th>Amount</th><th>Method</th><th>Status</th><th>Received by</th></tr></thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td>{when(p.paymentDate)}</td>
                  <td>{p.invoiceNumber}</td>
                  <td>{zar(p.amount)}</td>
                  <td>{p.paymentMethod}</td>
                  <td><Badge value={p.status} /></td>
                  <td>{p.receivedByName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
