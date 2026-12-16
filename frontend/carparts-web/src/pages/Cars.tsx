import { type FormEvent, useEffect, useState } from 'react'
import { api, when, zar } from '../api'
import type { CarInventory } from '../types'
import { Badge, Button, Empty, ErrorText, Field, Modal, PageHeader, SearchBox } from '../ui'

type CarForm = {
  make: string
  model: string
  year: number
  vin: string
  registrationNumber: string
  engineNumber: string
  engineType: string
  transmission: string
  colour: string
  condition: string
  description: string
  costPrice: number
  sellingPrice: number
}

const empty: CarForm = {
  make: '',
  model: '',
  year: new Date().getFullYear(),
  vin: '',
  registrationNumber: '',
  engineNumber: '',
  engineType: '',
  transmission: 'Manual',
  colour: '',
  condition: 'Good',
  description: '',
  costPrice: 0,
  sellingPrice: 0,
}

export function CarsPage() {
  const [items, setItems] = useState<CarInventory[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<CarInventory | null>(null)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<CarForm>(empty)

  const load = () => api.cars(search).then(setItems).catch((e: Error) => setError(e.message))
  useEffect(() => { void load() }, [])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      const request = { ...form, description: form.description || null }
      if (editing) await api.updateCar(editing.id, request)
      else await api.createCar(request)
      setOpen(false)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed')
    }
  }

  const edit = (car: CarInventory) => {
    setEditing(car)
    setForm({
      make: car.make,
      model: car.model,
      year: car.year,
      vin: car.vin,
      registrationNumber: car.registrationNumber,
      engineNumber: car.engineNumber,
      engineType: car.engineType,
      transmission: car.transmission,
      colour: car.colour,
      condition: car.condition,
      description: car.description ?? '',
      costPrice: car.costPrice,
      sellingPrice: car.sellingPrice,
    })
    setOpen(true)
  }

  return (
    <div>
      <PageHeader
        title="Cars for sale"
        subtitle="Manage whole cars separately from donor vehicles and parts"
        actions={<Button onClick={() => { setEditing(null); setForm(empty); setError(null); setOpen(true) }}>Add car</Button>}
      />
      <SearchBox value={search} onChange={setSearch} placeholder="Search make, model, VIN, registration" onSubmit={() => void load()} />
      <ErrorText error={error} />
      {items.length === 0 ? <Empty text="No cars in inventory" /> : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Car</th><th>Year</th><th>Reg</th><th>VIN</th><th>Condition</th><th>Price</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {items.map((car) => (
                <tr key={car.id}>
                  <td>{car.make} {car.model}</td>
                  <td>{car.year}</td>
                  <td>{car.registrationNumber || '—'}</td>
                  <td>{car.vin}</td>
                  <td>{car.condition}</td>
                  <td>{zar(car.sellingPrice)}</td>
                  <td><Badge value={car.status} /></td>
                  <td>{car.status === 'Available' ? <Button variant="ghost" onClick={() => edit(car)}>Edit</Button> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open ? (
        <Modal title={editing ? 'Edit car' : 'Add car to inventory'} onClose={() => setOpen(false)}>
          <ErrorText error={error} />
          <form onSubmit={save} className="form-grid">
            <Field label="Make"><input value={form.make} onChange={(e) => setForm({ ...form, make: e.target.value })} required /></Field>
            <Field label="Model"><input value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} required /></Field>
            <Field label="Year"><input type="number" min="1886" max={new Date().getFullYear() + 1} value={form.year} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })} required /></Field>
            <Field label="Colour"><input value={form.colour} onChange={(e) => setForm({ ...form, colour: e.target.value })} /></Field>
            <Field label="VIN"><input value={form.vin} onChange={(e) => setForm({ ...form, vin: e.target.value })} required /></Field>
            <Field label="Registration"><input value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} /></Field>
            <Field label="Engine number"><input value={form.engineNumber} onChange={(e) => setForm({ ...form, engineNumber: e.target.value })} /></Field>
            <Field label="Engine type"><input value={form.engineType} onChange={(e) => setForm({ ...form, engineType: e.target.value })} /></Field>
            <Field label="Transmission">
              <select value={form.transmission} onChange={(e) => setForm({ ...form, transmission: e.target.value })}>
                <option>Manual</option><option>Automatic</option>
              </select>
            </Field>
            <Field label="Condition">
              <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}>
                <option>Good</option><option>Fair</option><option>Poor</option>
              </select>
            </Field>
            <Field label="Cost price"><input type="number" min="0" step="0.01" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: Number(e.target.value) })} required /></Field>
            <Field label="Selling price"><input type="number" min="0" step="0.01" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: Number(e.target.value) })} required /></Field>
            <Field label="Description"><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            <div className="span-2" style={{ gridColumn: '1 / -1' }}>
              <p className="hint">{editing ? `Added ${when(editing.createdAt)}` : 'Car will be available for sale after saving.'}</p>
              <Button type="submit">Save car</Button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
