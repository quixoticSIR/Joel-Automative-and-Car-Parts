import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, zar, when } from '../api'
import type { Dashboard } from '../types'
import { Badge, Empty, ErrorText, PageHeader } from '../ui'

export function DashboardPage() {
  const [data, setData] = useState<Dashboard | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.dashboard().then(setData).catch((e: Error) => setError(e.message))
  }, [])

  if (!data) {
    return error ? <ErrorText error={error} /> : <p className="hint">Loading dashboard…</p>
  }

  const { inventory, sales, financial } = data
  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Inventory, sales, and workshop activity" />
      <ErrorText error={error} />
      <div className="stats">
        <div className="stat"><span>Total parts</span><strong>{inventory.totalParts}</strong></div>
        <div className="stat"><span>Available</span><strong>{inventory.availableParts}</strong></div>
        <div className="stat"><span>Sold</span><strong>{inventory.soldParts}</strong></div>
        <div className="stat"><span>Reserved</span><strong>{inventory.reservedParts}</strong></div>
        <div className="stat"><span>Damaged</span><strong>{inventory.damagedParts}</strong></div>
        <div className="stat"><span>Low stock</span><strong>{inventory.lowStockParts}</strong></div>
        <div className="stat"><span>Whole cars</span><strong>{inventory.totalCars}</strong></div>
        <div className="stat"><span>Cars available</span><strong>{inventory.availableCars}</strong></div>
        <div className="stat"><span>Cars sold</span><strong>{inventory.soldCars}</strong></div>
      </div>
      <div className="stats">
        <div className="stat"><span>Today</span><strong>{zar(sales.todaySales)}</strong></div>
        <div className="stat"><span>This week</span><strong>{zar(sales.weeklySales)}</strong></div>
        <div className="stat"><span>This month</span><strong>{zar(sales.monthlySales)}</strong></div>
        <div className="stat"><span>Transactions</span><strong>{sales.transactionCount}</strong></div>
        <div className="stat"><span>Revenue</span><strong>{zar(financial.totalRevenue)}</strong></div>
        <div className="stat"><span>Est. profit</span><strong>{zar(financial.estimatedProfit)}</strong></div>
      </div>
      <div className="grid-2">
        <div className="card">
          <h3>Recent sales</h3>
          {data.recentSales.length === 0 ? <Empty text="No sales yet" /> : (
            <table>
              <thead><tr><th>Sale</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                {data.recentSales.map((s) => (
                  <tr key={s.id}>
                    <td><Link to="/sales">{s.saleNumber}</Link></td>
                    <td>{zar(s.totalAmount)}</td>
                    <td><Badge value={s.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="card">
          <h3>Recently updated parts</h3>
          {data.recentParts.length === 0 ? <Empty text="No parts yet" /> : (
            <table>
              <thead><tr><th>Part</th><th>Status</th><th>Price</th></tr></thead>
              <tbody>
                {data.recentParts.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td><Badge value={p.status} /></td>
                    <td>{zar(p.sellingPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <div className="grid-2">
        <div className="card">
          <h3>Stock movements</h3>
          {data.recentMovements.map((m) => (
            <p key={m.id} className="hint">{when(m.createdAt)} · {m.movementType} · {m.partName} · {m.quantity > 0 ? '+' : ''}{m.quantity}</p>
          ))}
        </div>
        <div className="card">
          <h3>Recent returns</h3>
          {data.recentReturns.length === 0 ? <Empty text="No returns" /> : data.recentReturns.map((r) => (
            <p key={r.id} className="hint">{when(r.returnDate)} · {r.saleNumber} · {r.partName}</p>
          ))}
        </div>
      </div>
    </div>
  )
}
