import { type FormEvent, useEffect, useState } from 'react'
import { api, zar } from '../api'
import type { Category, Location, Part, Vehicle } from '../types'
import { Badge, Button, Empty, ErrorText, Field, Modal, PageHeader } from '../ui'

const emptyPart = {
  partNumber: '',
  name: '',
  description: '',
  categoryId: 0,
  vehicleId: '' as number | '',
  locationId: 0,
  condition: 'Good',
  costPrice: 0,
  sellingPrice: 0,
  quantity: 1,
  warrantyDays: 14,
  imageUrls: '',
  status: 'Available',
}

export function PartsPage() {
  const [parts, setParts] = useState<Part[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Part | null>(null)
  const [form, setForm] = useState(emptyPart)
  const [filters, setFilters] = useState({
    searchTerm: '',
    partNumber: '',
    vehicleMake: '',
    vehicleModel: '',
    vehicleYear: '',
    categoryId: '',
    condition: '',
    locationId: '',
    status: '',
  })

  const loadLookups = async () => {
    const [c, l, v] = await Promise.all([api.categories(), api.locations(), api.vehicles()])
    setCategories(c)
    setLocations(l)
    setVehicles(v)
  }

  const query = () => {
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([k, val]) => {
      if (val !== '') params.set(k, String(val))
    })
    const qs = params.toString()
    return qs ? `?${qs}` : ''
  }

  const load = () => api.parts(query()).then(setParts).catch((e: Error) => setError(e.message))

  useEffect(() => {
    void loadLookups().catch((e: Error) => setError(e.message))
    void load()
  }, [])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      const imageUrls = form.imageUrls.split('\n').map((s) => s.trim()).filter(Boolean)
      if (editing) {
        await api.updatePart(editing.id, {
          partNumber: form.partNumber,
          name: form.name,
          description: form.description || null,
          categoryId: Number(form.categoryId),
          vehicleId: form.vehicleId === '' ? null : Number(form.vehicleId),
          locationId: Number(form.locationId),
          condition: form.condition,
          costPrice: Number(form.costPrice),
          sellingPrice: Number(form.sellingPrice),
          quantity: Number(form.quantity),
          status: form.status,
          warrantyDays: Number(form.warrantyDays),
        })
      } else {
        await api.createPart({
          partNumber: form.partNumber,
          name: form.name,
          description: form.description || null,
          categoryId: Number(form.categoryId),
          vehicleId: form.vehicleId === '' ? null : Number(form.vehicleId),
          locationId: Number(form.locationId),
          condition: form.condition,
          costPrice: Number(form.costPrice),
          sellingPrice: Number(form.sellingPrice),
          quantity: Number(form.quantity),
          warrantyDays: Number(form.warrantyDays),
          imageUrls,
        })
      }
      setOpen(false)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed')
    }
  }

  return (
    <div>
      <PageHeader
        title="Parts"
        subtitle="Search and manage used inventory"
        actions={<Button disabled={!categories.length || !locations.length} onClick={() => {
          setEditing(null)
          setForm({ ...emptyPart, categoryId: categories[0]?.id ?? 0, locationId: locations[0]?.id ?? 0 })
          setOpen(true)
        }}>Add part</Button>}
      />
      <div className="filters">
        <input placeholder="Name / number / vehicle" value={filters.searchTerm} onChange={(e) => setFilters({ ...filters, searchTerm: e.target.value })} />
        <input placeholder="Part number" value={filters.partNumber} onChange={(e) => setFilters({ ...filters, partNumber: e.target.value })} />
        <input placeholder="Make" value={filters.vehicleMake} onChange={(e) => setFilters({ ...filters, vehicleMake: e.target.value })} />
        <input placeholder="Model" value={filters.vehicleModel} onChange={(e) => setFilters({ ...filters, vehicleModel: e.target.value })} />
        <input placeholder="Year" value={filters.vehicleYear} onChange={(e) => setFilters({ ...filters, vehicleYear: e.target.value })} />
        <select value={filters.categoryId} onChange={(e) => setFilters({ ...filters, categoryId: e.target.value })}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={filters.condition} onChange={(e) => setFilters({ ...filters, condition: e.target.value })}>
          <option value="">All conditions</option>
          <option>Good</option><option>Fair</option><option>Poor</option>
        </select>
        <select value={filters.locationId} onChange={(e) => setFilters({ ...filters, locationId: e.target.value })}>
          <option value="">All locations</option>
          {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">All statuses</option>
          <option>Available</option><option>Reserved</option><option>Sold</option><option>Returned</option><option>Damaged</option>
        </select>
        <Button variant="ghost" onClick={() => void load()}>Search</Button>
      </div>
      <ErrorText error={error} />
      {parts.length === 0 ? <Empty text="No parts match those filters" /> : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Part</th><th>Number</th><th>Vehicle</th><th>Category</th><th>Location</th>
                <th>Condition</th><th>Qty</th><th>Price</th><th>Status</th><th></th>
              </tr>
            </thead>
            <tbody>
              {parts.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.partNumber}</td>
                  <td>{p.vehicleMake ? `${p.vehicleMake} ${p.vehicleModel} ${p.vehicleYear}` : '—'}</td>
                  <td>{p.categoryName}</td>
                  <td>{p.locationName}</td>
                  <td>{p.condition}</td>
                  <td>{p.quantity}</td>
                  <td>{zar(p.sellingPrice)}</td>
                  <td><Badge value={p.status} /></td>
                  <td>
                    <Button variant="ghost" onClick={() => {
                      setEditing(p)
                      setForm({
                        partNumber: p.partNumber,
                        name: p.name,
                        description: p.description ?? '',
                        categoryId: p.categoryId,
                        vehicleId: p.vehicleId ?? '',
                        locationId: p.locationId,
                        condition: p.condition,
                        costPrice: p.costPrice,
                        sellingPrice: p.sellingPrice,
                        quantity: p.quantity,
                        warrantyDays: p.warrantyDays,
                        imageUrls: p.images.map((i) => i.imageUrl).join('\n'),
                        status: p.status,
                      })
                      setOpen(true)
                    }}>Edit</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open ? (
        <Modal title={editing ? 'Edit part' : 'Add part'} onClose={() => setOpen(false)}>
          <ErrorText error={error} />
          <form onSubmit={save} className="form-grid">
            <Field label="Name"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
            <Field label="Part number"><input value={form.partNumber} onChange={(e) => setForm({ ...form, partNumber: e.target.value })} required /></Field>
            <Field label="Category">
              <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Location">
              <select value={form.locationId} onChange={(e) => setForm({ ...form, locationId: Number(e.target.value) })}>
                {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </Field>
            <Field label="Source vehicle">
              <select value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value === '' ? '' : Number(e.target.value) })}>
                <option value="">None</option>
                {vehicles.map((v) => <option key={v.id} value={v.id}>{v.year} {v.make} {v.model}</option>)}
              </select>
            </Field>
            <Field label="Condition">
              <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}>
                <option>Good</option><option>Fair</option><option>Poor</option>
              </select>
            </Field>
            <Field label="Cost price"><input type="number" min="0" step="0.01" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: Number(e.target.value) })} /></Field>
            <Field label="Selling price"><input type="number" min="0" step="0.01" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: Number(e.target.value) })} /></Field>
            <Field label="Quantity"><input type="number" min="0" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} /></Field>
            <Field label="Warranty days"><input type="number" min="0" value={form.warrantyDays} onChange={(e) => setForm({ ...form, warrantyDays: Number(e.target.value) })} /></Field>
            {editing ? (
              <Field label="Status">
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option>Available</option><option>Reserved</option><option>Sold</option><option>Returned</option><option>Damaged</option>
                </select>
              </Field>
            ) : null}
            <Field label="Description">
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            {!editing ? (
              <Field label="Image URLs (one per line)">
                <textarea value={form.imageUrls} onChange={(e) => setForm({ ...form, imageUrls: e.target.value })} />
              </Field>
            ) : null}
            <div style={{ gridColumn: '1 / -1' }}><Button type="submit">Save</Button></div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
