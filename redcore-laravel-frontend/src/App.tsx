import { useEffect, useMemo, useState } from 'react'
import './App.css'

type Role = { id: number; name: string; description?: string }
type User = { id: number; full_name: string; email: string; role_id?: number }

const API_URL = 'http://localhost:8000/api'

function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'))
  const [me, setMe] = useState<User | null>(null)

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token)
      fetch(`${API_URL}/me`, { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => (r.ok ? r.json() : Promise.reject(r)))
        .then(setMe)
        .catch(() => setMe(null))
    } else {
      localStorage.removeItem('token')
      setMe(null)
    }
  }, [token])

  if (!token || !me) {
    return <Login onLoggedIn={(t, u) => { setToken(t); setMe(u) }} />
  }

  return (
    <div className="container">
      <div className="header">
        <h2 className="title">Homepage</h2>
        <button
          className="button"
          onClick={() => {
            fetch(`${API_URL}/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
              .finally(() => setToken(null))
          }}
        >
          Logout
        </button>
      </div>
      <p className="subtitle">Welcome, {me.full_name}</p>
      <div className="grid">
        <Roles token={token} />
        <Users token={token} />
      </div>
    </div>
  )
}

function Login({ onLoggedIn }: { onLoggedIn: (token: string, user: User) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string; other?: string }>({})
  const [loading, setLoading] = useState(false)

  const canSubmit = email.length > 0 && password.length > 0 && !errors.email && !errors.password

  useEffect(() => {
    const id = setTimeout(() => {
      const newErrors: typeof errors = {}
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = 'Invalid email address'
      if (password && password.length < 8) newErrors.password = 'Minimum length: 8 characters'
      setErrors(newErrors)
    }, 300)
    return () => clearTimeout(id)
  }, [email, password])

  return (
    <div className="container">
       <img src="/redcore.png" alt="RedCore" className="brand" style={{ width: '300px', height: 'auto' }} />
      <div className="panel narrow">
        <h2 className="title">Login</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!canSubmit) return
            setLoading(true)
            fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
          })
            .then(async (r) => {
              if (!r.ok) throw new Error((await r.json()).message || 'Login failed')
              return r.json()
            })
            .then((data) => onLoggedIn(data.token, data.user))
            .catch((err) => setErrors({ other: err.message }))
            .finally(() => setLoading(false))
        }}
        className="form"
      >
        <label>Email Address</label>
        <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        {errors.email && <div className="error">{errors.email}</div>}
        <label>Password</label>
        <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {errors.password && <div className="error">{errors.password}</div>}
        {errors.other && <div className="error">{errors.other}</div>}
        <button className="button primary" disabled={!canSubmit || loading} type="submit">{loading ? 'Logging in...' : 'Login'}</button>
      </form>
      </div>
    </div>
  )
}

function Roles({ token }: { token: string }) {
  const [roles, setRoles] = useState<Role[]>([])
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')

  const headers = useMemo(() => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }), [token])

  useEffect(() => {
    fetch(`${API_URL}/roles`, { headers })
      .then((r) => r.json())
      .then((data) => setRoles(data.data ?? data))
  }, [headers])

  return (
    <section className="panel">
      <h3>Roles</h3>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setError(null)
          fetch(`${API_URL}/roles`, { method: 'POST', headers, body: JSON.stringify({ name, description }) })
            .then(async (r) => {
              if (!r.ok) throw new Error(Object.values(await r.json())[0] as string)
              return r.json()
            })
            .then((role: Role) => { setRoles((prev) => [role, ...prev]); setName(''); setDescription('') })
            .catch((err) => setError(err.message))
        }}
      className="form"
      >
        <input className="input" placeholder="Role Name" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="input" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
        <button className="button primary" type="submit">Create Role</button>
        {error && <div className="error">{error}</div>}
      </form>
      <ul className="list">
        {roles.map((r) => (
          <li className="list-item" key={r.id}>
            {editingId === r.id ? (
              <div style={{ width: '100%' }}>
                <div className="form" style={{ marginBottom: 0 }}>
                  <input className="input" placeholder="Role Name" value={editName} onChange={(e) => setEditName(e.target.value)} />
                  <input className="input" placeholder="Description" value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
                </div>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
                  <button className="button" onClick={() => { setEditingId(null) }}>Cancel</button>
                  <button
                    className="button primary"
                    onClick={() => {
                      fetch(`${API_URL}/roles/${r.id}`, { method: 'PUT', headers, body: JSON.stringify({ name: editName, description: editDescription }) })
                        .then(async (resp) => {
                          if (!resp.ok) throw new Error(Object.values(await resp.json())[0] as string)
                          return resp.json()
                        })
                        .then((updated: Role) => {
                          setRoles((prev) => prev.map((x) => x.id === r.id ? updated : x))
                          setEditingId(null)
                        })
                        .catch((e) => setError(e.message))
                    }}
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div style={{ flex: 1 }}><b>{r.name}</b> - {r.description}</div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="button" onClick={() => { setEditingId(r.id); setEditName(r.name); setEditDescription(r.description || '') }}>Edit</button>
                  <button className="button"
                    onClick={() => {
                      fetch(`${API_URL}/roles/${r.id}`, { method: 'DELETE', headers })
                        .then(() => setRoles((prev) => prev.filter((x) => x.id !== r.id)))
                    }}
                  >
                    Delete
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Users({ token }: { token: string }) {
  const [users, setUsers] = useState<User[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [full_name, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [role_id, setRoleId] = useState<number | ''>('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [editingId, setEditingId] = useState<number | null>(null)
  const [eFullName, setEFullName] = useState('')
  const [eEmail, setEEmail] = useState('')
  const [eRoleId, setERoleId] = useState<number | ''>('')
  const [ePassword, setEPassword] = useState('')
  const [eConfirm, setEConfirm] = useState('')
  const [eErrors, setEErrors] = useState<Record<string, string>>({})

  const headers = useMemo(() => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }), [token])

  useEffect(() => {
    fetch(`${API_URL}/users`, { headers }).then((r) => r.json()).then((data) => setUsers(data.data ?? data))
    fetch(`${API_URL}/roles`, { headers }).then((r) => r.json()).then((data) => setRoles(data.data ?? data))
  }, [headers])

  useEffect(() => {
    const id = setTimeout(() => {
      const e: Record<string, string> = {}
      if (full_name.length === 0) e.full_name = 'Full Name is required'
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Invalid email address'
      if (password.length < 8) e.password = 'Minimum length: 8 characters'
      if (confirm !== password) e.confirmed = 'Confirm password is the same'
      setErrors(e)

      const params = new URLSearchParams()
      if (email) params.append('email', email)
      if (full_name) params.append('name', full_name)
      fetch(`${API_URL}/users/exists?${params.toString()}`, { headers })
        .then((r) => r.json())
        .then((d) => {
          const ne = { ...e }
          if (d.emailExists) ne.email = 'Duplicate email'
          if (d.nameExists) ne.full_name = 'Duplicate name'
          setErrors(ne)
        })
    }, 400)
    return () => clearTimeout(id)
  }, [full_name, email, password, confirm, headers])

  return (
    <section className="panel">
      <h3>Users</h3>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (Object.keys(errors).length > 0) return
          if (!role_id) { setErrors((prev) => ({ ...prev, role_id: 'Assign Role' })); return }
          fetch(`${API_URL}/users`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ full_name, email, password, password_confirmation: confirm, role_id }),
          })
            .then(async (r) => {
              if (!r.ok) throw new Error(Object.values(await r.json())[0] as string)
              return r.json()
            })
            .then((user: User) => {
              setUsers((prev) => [user, ...prev])
              setFullName(''); setEmail(''); setPassword(''); setConfirm(''); setRoleId('')
              setErrors({})
            })
            .catch((err) => setErrors({ other: err.message }))
        }}
      className="form"
      >
        <input className="input" placeholder="Full Name" value={full_name} onChange={(e) => setFullName(e.target.value)} />
        {errors.full_name && <div className="error">{errors.full_name}</div>}
        <input className="input" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} />
        {errors.email && <div className="error">{errors.email}</div>}
        <input className="input" placeholder="Nominated Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {errors.password && <div className="error">{errors.password}</div>}
        <input className="input" placeholder="Confirm Password" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        {errors.confirmed && <div className="error">{errors.confirmed}</div>}
        <select className="select" value={role_id ?? ''} onChange={(e) => setRoleId(e.target.value ? Number(e.target.value) : '')}>
          <option value="">Assign Role</option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>
        {errors.role_id && <div className="error">{errors.role_id}</div>}
        {errors.other && <div className="error">{errors.other}</div>}
        <button className="button primary" type="submit">Create User</button>
      </form>
      <ul className="list">
        {users.map((u) => (
          <li className="list-item" key={u.id}>
            {editingId === u.id ? (
              <div style={{ width: '100%' }}>
                <div className="form" style={{ marginBottom: 0 }}>
                  <input className="input" placeholder="Full Name" value={eFullName} onChange={(e) => setEFullName(e.target.value)} />
                  <input className="input" placeholder="Email Address" value={eEmail} onChange={(e) => setEEmail(e.target.value)} />
                  <select className="select" value={eRoleId ?? ''} onChange={(e) => setERoleId(e.target.value ? Number(e.target.value) : '')}>
                    <option value="">Assign Role</option>
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                  <input className="input" placeholder="New Password (optional)" type="password" value={ePassword} onChange={(e) => setEPassword(e.target.value)} />
                  <input className="input" placeholder="Confirm Password" type="password" value={eConfirm} onChange={(e) => setEConfirm(e.target.value)} />
                </div>
                <div>
                  {eErrors.full_name && <div className="error">{eErrors.full_name}</div>}
                  {eErrors.email && <div className="error">{eErrors.email}</div>}
                  {eErrors.role_id && <div className="error">{eErrors.role_id}</div>}
                  {eErrors.password && <div className="error">{eErrors.password}</div>}
                  {eErrors.confirmed && <div className="error">{eErrors.confirmed}</div>}
                  {eErrors.other && <div className="error">{eErrors.other}</div>}
                </div>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
                  <button className="button" onClick={() => { setEditingId(null) }}>Cancel</button>
                  <button
                    className="button primary"
                    onClick={() => {
                      const tempErrors: Record<string, string> = {}
                      if (eFullName.length === 0) tempErrors.full_name = 'Full Name is required'
                      if (eEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eEmail)) tempErrors.email = 'Invalid email address'
                      if (ePassword && ePassword.length < 8) tempErrors.password = 'Minimum length: 8 characters'
                      if (ePassword && eConfirm !== ePassword) tempErrors.confirmed = 'Confirm password is the same'
                      if (!eRoleId) tempErrors.role_id = 'Assign Role'
                      setEErrors(tempErrors)
                      if (Object.keys(tempErrors).length > 0) return

                      const payload: Record<string, unknown> = { full_name: eFullName, email: eEmail, role_id: eRoleId }
                      if (ePassword) { payload.password = ePassword; payload.password_confirmation = eConfirm }
                      fetch(`${API_URL}/users/${u.id}`, { method: 'PUT', headers, body: JSON.stringify(payload) })
                        .then(async (resp) => {
                          if (!resp.ok) throw new Error(Object.values(await resp.json())[0] as string)
                          return resp.json()
                        })
                        .then((updated: User) => {
                          setUsers((prev) => prev.map((x) => x.id === u.id ? updated : x))
                          setEditingId(null)
                        })
                        .catch((e) => setEErrors({ other: e.message }))
                    }}
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div style={{ flex: 1 }}>{u.full_name} - {u.email}</div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="button" onClick={() => { setEditingId(u.id); setEFullName(u.full_name); setEEmail(u.email); setERoleId(u.role_id ?? ''); setEPassword(''); setEConfirm(''); setEErrors({}) }}>Edit</button>
                  <button className="button"
                    onClick={() => {
                      fetch(`${API_URL}/users/${u.id}`, { method: 'DELETE', headers })
                        .then(() => setUsers((prev) => prev.filter((x) => x.id !== u.id)))
                    }}
                  >
                    Delete
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default App
