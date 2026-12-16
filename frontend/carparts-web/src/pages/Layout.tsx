import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { Button } from '../ui'

const links = [
  ['/', 'Dashboard'],
  ['/pos', 'POS'],
  ['/quotes', 'Quotations'],
  ['/parts', 'Parts'],
  ['/cars', 'Cars for sale'],
  ['/vehicles', 'Vehicles'],
  ['/customers', 'Customers'],
  ['/sales', 'Sales'],
  ['/invoices', 'Invoices'],
  ['/payments', 'Payments'],
  ['/returns', 'Returns'],
  ['/stock', 'Stock'],
  ['/categories', 'Categories'],
  ['/locations', 'Locations'],
]

export function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <img className="company-logo" src="/joel-car-parts-logo.png" alt="Hollyridge Truck and Car Parts" width="1774" height="887" />
        <nav className="nav">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'}>
              {label}
            </NavLink>
          ))}
          {user?.role === 'Admin' ? <NavLink to="/users">Users</NavLink> : null}
        </nav>
        <div className="user-box">
          <strong>
            {user?.firstName} {user?.lastName}
          </strong>
          <span>{user?.role}</span>
          <div style={{ marginTop: 10 }}>
            <Button
              variant="ghost"
              onClick={() => {
                logout()
                navigate('/login')
              }}
            >
              Sign out
            </Button>
          </div>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  )
}
