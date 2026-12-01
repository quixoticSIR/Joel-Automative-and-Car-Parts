import { type FormEvent, useEffect, useState } from 'react'
import { api, when } from '../api'
import type { Vehicle } from '../types'
import { Badge, Button, Empty, ErrorText, Field, Modal, PageHeader, SearchBox } from '../ui'

const empty = {
  make: '',
  model: '',
  year: new Date().getFullYear(),
  vin: '',
  registrationNumber: '',
  engineNumber: '',
  engineType: '',
  transmission: 'Manual',
  colour: '',
  status: 'Dismantling',
}

export function VehiclesPage() {
  const [items, setItems] = useState<Vehicle[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<Vehicle | null>(null)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(empty)

  const load = () => api.vehicles(search).then(setItems).catch((e: Error) => setError(e.message))
  useEffect(() => { void load() }, [])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      if (editing) await api.updateVehicle(editing.id, form)
      else await api.createVehicle(form)
      setOpen(false)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed')
    }
  }

  return (
    <div>
      <PageHeader
        title="Vehicles"
        subtitle="Source vehicles that parts are taken from"
        actions={<Button onClick={() => { setEditing(null); setForm(empty); setOpen(true) }}>Add vehicle</Button>}
      />
      <SearchBox value={search} onChange={setSearch} placeholder="Search make, model, VIN, registration" onSubmit={() => void load()} />
      <ErrorText error={error} />
      {items.length === 0 ? <Empty text="No vehicles yet" /> : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Vehicle</th><th>Year</th><th>Reg</th><th>VIN</th><th>Status</th><th>Parts</th><th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((v) => (
                <tr key={v.id}>
                  <td>{v.make} {v.model}</td>
                  <td>{v.year}</td>
                  <td>{v.registrationNumber}</td>
                  <td>{v.vin}</td>
                  <td><Badge value={v.status} /></td>
                  <td>{v.partCount}</td>
                  <td>
                    <Button variant="ghost" onClick={() => { setEditing(v); setForm({
                      make: v.make, model: v.model, year: v.year, vin: v.vin,
                      registrationNumber: v.registrationNumber, engineNumber: v.engineNumber,
                      engineType: v.engineType, transmission: v.transmission, colour: v.colour, status: v.status,
                    }); setOpen(true) }}>Edit</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open ? (
        <Modal title={editing ? 'Edit vehicle' : 'Add vehicle'} onClose={() => setOpen(false)}>
          <ErrorText error={error} />
          <form onSubmit={save} className="form-grid">
            <Field label="Make"><input value={form.make} onChange={(e) => setForm({ ...form, make: e.target.value })} required /></Field>
            <Field label="Model"><input value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} required /></Field>
            <Field label="Year"><input type="number" value={form.year} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })} required /></Field>
            <Field label="Colour"><input value={form.colour} onChange={(e) => setForm({ ...form, colour: e.target.value })} /></Field>
            <Field label="VIN"><input value={form.vin} onChange={(e) => setForm({ ...form, vin: e.target.value })} required /></Field>
            <Field label="Registration"><input value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} required /></Field>
            <Field label="Engine number"><input value={form.engineNumber} onChange={(e) => setForm({ ...form, engineNumber: e.target.value })} /></Field>
            <Field label="Engine type"><input value={form.engineType} onChange={(e) => setForm({ ...form, engineType: e.target.value })} /></Field>
            <Field label="Transmission">
              <select value={form.transmission} onChange={(e) => setForm({ ...form, transmission: e.target.value })}>
                <option>Manual</option>
                <option>Automatic</option>
              </select>
            </Field>
            <Field label="Status">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option>Dismantling</option>
                <option>Completed</option>
              </select>
            </Field>
            <div className="span-2" style={{ gridColumn: '1 / -1' }}>
              <p className="hint">Added {editing ? when(editing.createdAt) : 'now'}</p>
              <Button type="submit">Save</Button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
