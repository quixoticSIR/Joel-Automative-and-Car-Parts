import { type FormEvent, useEffect, useState } from 'react'
import { api } from '../api'
import type { Category } from '../types'
import { Badge, Button, Empty, ErrorText, Field, Modal, PageHeader } from '../ui'

export function CategoriesPage() {
  const [items, setItems] = useState<Category[]>([])
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [form, setForm] = useState({ name: '', description: '', isActive: true })

  const load = () => api.categories().then(setItems).catch((e: Error) => setError(e.message))
  useEffect(() => { void load() }, [])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    try {
      if (editing) await api.updateCategory(editing.id, form)
      else await api.createCategory({ name: form.name, description: form.description || null })
      setOpen(false)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed')
    }
  }

  return (
    <div>
      <PageHeader title="Categories" subtitle="How parts are grouped"
        actions={<Button onClick={() => { setEditing(null); setForm({ name: '', description: '', isActive: true }); setOpen(true) }}>Add category</Button>} />
      <ErrorText error={error} />
      {items.length === 0 ? <Empty text="No categories" /> : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Description</th><th>Parts</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {items.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.description ?? '—'}</td>
                  <td>{c.partCount}</td>
                  <td><Badge value={c.isActive ? 'Available' : 'Cancelled'} /></td>
                  <td><Button variant="ghost" onClick={() => { setEditing(c); setForm({ name: c.name, description: c.description ?? '', isActive: c.isActive }); setOpen(true) }}>Edit</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open ? (
        <Modal title={editing ? 'Edit category' : 'Add category'} onClose={() => setOpen(false)}>
          <ErrorText error={error} />
          <form onSubmit={save} className="stack">
            <Field label="Name"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
            <Field label="Description"><input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            {editing ? (
              <label className="field"><span><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active</span></label>
            ) : null}
            <Button type="submit">Save</Button>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
