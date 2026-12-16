import { when, zar } from './api'
import type { Invoice } from './types'
import { Button } from './ui'

export function Receipt({ invoice, method, onClose, closeLabel }: {
  invoice: Invoice
  method?: string
  onClose: () => void
  closeLabel: string
}) {
  const paymentMethod = invoice.paymentMethods?.join(' + ') || method
  return (
    <section className="receipt card" aria-label="Sale receipt">
      <header>
        <div className="receipt-header-row">
          <div className="receipt-company">
            <img className="company-logo" src="/joel-car-parts-logo.png" alt="Hollyridge Truck and Car Parts" width="1774" height="887" />
            <p className="company-details">Reg: 2012/199182/07<br />Tax: 475 0313464</p>
          </div>
          <address className="receipt-contact">
            78 Poodle Close<br />
            Austin View<br />
            Midrand<br />
            1668<br />
            <a href="tel:0679023134">Cell: 0679023134</a><br />
            <a href="mailto:mashavahlengani@gmail.com">mashavahlengani@gmail.com</a>
          </address>
        </div>
        <div className="receipt-title">
          <h1>Sale receipt</h1>
          <p>{invoice.invoiceNumber} · {when(invoice.invoiceDate)}</p>
        </div>
      </header>
      <p>Sale {invoice.saleNumber}<br />Customer: {invoice.customerName || 'Walk-in'}
        {invoice.customerAddress ? <><br />Address: {invoice.customerAddress}</> : null}
      </p>
      <table>
        <thead><tr><th>Part</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead>
        <tbody>
          {invoice.items.map(item => (
            <tr key={`part-${item.id}`}>
              <td>{item.partName}{item.discount > 0 && <small>Line discount {zar(item.discount)}</small>}</td>
              <td>{item.quantity}</td><td>{zar(item.unitPrice)}</td><td>{zar(item.totalPrice)}</td>
            </tr>
          ))}
          {invoice.cars.map(car => (
            <tr key={`car-${car.id}`}>
              <td>{car.make} {car.model} ({car.year})<small>VIN {car.vin}{car.discount > 0 ? ` · Discount ${zar(car.discount)}` : ''}</small></td>
              <td>1</td><td>{zar(car.unitPrice)}</td><td>{zar(car.totalPrice)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl>
        <dt>Subtotal</dt><dd>{zar(invoice.subTotal)}</dd>
        <dt>Sale discount</dt><dd>{zar(invoice.discount)}</dd>
        <dt>VAT (15%)</dt><dd>{zar(invoice.taxAmount)}</dd>
        <dt>Total</dt><dd><strong>{zar(invoice.totalAmount)}</strong></dd>
        <dt>Paid{paymentMethod && ' by ' + paymentMethod}</dt><dd>{zar(invoice.amountPaid)}</dd>
      </dl>
      <div className="page-actions">
        <Button onClick={() => window.print()}>Print receipt</Button>
        <Button variant="ghost" onClick={onClose}>{closeLabel}</Button>
      </div>
    </section>
  )
}
