import { type FormEvent, useEffect, useState } from 'react'
import { api } from '../api'
import type { Location } from '../types'
import { Button, Empty, ErrorText, Field, Modal, PageHeader } from '../ui'

export function LocationsPage() {
  const [items, setItems] = useState<Location[]>([])
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Location | null>(null)
  const [form, setForm] = useState({ name: '', description: '' })

  const load = () => api.locations().then(setItems).catch((e: Error) => setError(e.message))
  useEffect(() => { void load() }, [])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    try {
      if (editing) await api.updateLocation(editing.id, form)
      else await api.createLocation({ name: form.name, description: form.description || null })
      setOpen(false)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed')
    }
  }

  return (
    <div>
      <PageHeader title="Locations" subtitle="Shelves and yard areas"
        actions={<Button onClick={() => { setEditing(null); setForm({ name: '', description: '' }); setOpen(true) }}>Add location</Button>} />
      <ErrorText error={error} />
      {items.length === 0 ? <Empty text="No locations" /> : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Description</th><th>Parts</th><th></th></tr></thead>
            <tbody>
              {items.map((l) => (
                <tr key={l.id}>
                  <td>{l.name}</td>
                  <td>{l.description ?? '—'}</td>
                  <td>{l.partCount}</td>
                  <td><Button variant="ghost" onClick={() => { setEditing(l); setForm({ name: l.name, description: l.description ?? '' }); setOpen(true) }}>Edit</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open ? (
        <Modal title={editing ? 'Edit location' : 'Add location'} onClose={() => setOpen(false)}>
          <ErrorText error={error} />
          <form onSubmit={save} className="stack">
            <Field label="Name"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
            <Field label="Description"><input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            <Button type="submit">Save</Button>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
