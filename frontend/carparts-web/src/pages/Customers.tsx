import { type FormEvent, useEffect, useState } from 'react'
import { api } from '../api'
import type { Customer } from '../types'
import { Button, Empty, ErrorText, Field, Modal, PageHeader, SearchBox } from '../ui'

export function CustomersPage() {
  const [items, setItems] = useState<Customer[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Customer | null>(null)
  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '', email: '', address: '' })

  const load = () => api.customers(search).then(setItems).catch((e: Error) => setError(e.message))
  useEffect(() => { void load() }, [])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    try {
      const body = { ...form, email: form.email || null, address: form.address || null }
      if (editing) await api.updateCustomer(editing.id, body)
      else await api.createCustomer(body)
      setOpen(false)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed')
    }
  }

  return (
    <div>
      <PageHeader title="Customers" subtitle="People who buy cars and parts"
        actions={<Button onClick={() => { setEditing(null); setForm({ firstName: '', lastName: '', phone: '', email: '', address: '' }); setError(null); setOpen(true) }}>Add customer</Button>} />
      <SearchBox value={search} onChange={setSearch} placeholder="Name, phone, email, address" onSubmit={() => void load()} />
      <ErrorText error={error} />
      {items.length === 0 ? <Empty text="No customers" /> : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Address</th><th></th></tr></thead>
            <tbody>
              {items.map((c) => (
                <tr key={c.id}>
                  <td>{c.firstName} {c.lastName}</td>
                  <td>{c.phone}</td>
                  <td>{c.email ?? '—'}</td>
                  <td>{c.address ?? '—'}</td>
                  <td><Button variant="ghost" onClick={() => { setEditing(c); setForm({ firstName: c.firstName, lastName: c.lastName, phone: c.phone, email: c.email ?? '', address: c.address ?? '' }); setError(null); setOpen(true) }}>Edit</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open ? (
        <Modal title={editing ? 'Edit customer' : 'Add customer'} onClose={() => setOpen(false)}>
          <ErrorText error={error} />
          <form onSubmit={save} className="form-grid">
            <Field label="First name"><input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required /></Field>
            <Field label="Last name"><input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required /></Field>
            <Field label="Phone"><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required /></Field>
            <Field label="Email"><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Address"><textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
            <div style={{ gridColumn: '1 / -1' }}><Button type="submit">Save</Button></div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
