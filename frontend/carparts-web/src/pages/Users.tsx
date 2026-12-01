import { type FormEvent, useEffect, useState } from 'react'
import { api } from '../api'
import type { User } from '../types'
import { Badge, Button, Empty, ErrorText, Field, Modal, PageHeader } from '../ui'

export function UsersPage() {
  const [items, setItems] = useState<User[]>([])
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const [form, setForm] = useState({ firstName: '', lastName: '', username: '', password: '', role: 'Sales', isActive: true })

  const load = () => api.users().then(setItems).catch((e: Error) => setError(e.message))
  useEffect(() => { void load() }, [])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    try {
      if (editing) await api.updateUser(editing.id, { firstName: form.firstName, lastName: form.lastName, role: form.role, isActive: form.isActive })
      else await api.createUser({ firstName: form.firstName, lastName: form.lastName, username: form.username, password: form.password, role: form.role })
      setOpen(false)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed')
    }
  }

  return (
    <div>
      <PageHeader title="Users" subtitle="Staff who can sign in"
        actions={<Button onClick={() => { setEditing(null); setForm({ firstName: '', lastName: '', username: '', password: '', role: 'Sales', isActive: true }); setOpen(true) }}>Add user</Button>} />
      <ErrorText error={error} />
      {items.length === 0 ? <Empty text="No users" /> : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {items.map((u) => (
                <tr key={u.id}>
                  <td>{u.firstName} {u.lastName}</td>
                  <td>{u.username}</td>
                  <td>{u.role}</td>
                  <td><Badge value={u.isActive ? 'Active' : 'Inactive'} /></td>
                  <td><Button variant="ghost" onClick={() => { setEditing(u); setForm({ firstName: u.firstName, lastName: u.lastName, username: u.username, password: '', role: u.role, isActive: u.isActive }); setOpen(true) }}>Edit</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open ? (
        <Modal title={editing ? 'Edit user' : 'Add user'} onClose={() => setOpen(false)}>
          <ErrorText error={error} />
          <form onSubmit={save} className="form-grid">
            <Field label="First name"><input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required /></Field>
            <Field label="Last name"><input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required /></Field>
            {!editing ? (
              <>
                <Field label="Username"><input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required /></Field>
                <Field label="Password"><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></Field>
              </>
            ) : (
              <label className="field"><span><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active</span></label>
            )}
            <Field label="Role">
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option>Admin</option><option>Sales</option>
              </select>
            </Field>
            <div style={{ gridColumn: '1 / -1' }}><Button type="submit">Save</Button></div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
