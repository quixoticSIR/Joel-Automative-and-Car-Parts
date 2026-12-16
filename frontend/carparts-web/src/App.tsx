import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth'
import { CategoriesPage } from './pages/Categories'
import { CarsPage } from './pages/Cars'
import { CustomersPage } from './pages/Customers'
import { DashboardPage } from './pages/Dashboard'
import { InvoicesPage } from './pages/Invoices'
import { Layout } from './pages/Layout'
import { LocationsPage } from './pages/Locations'
import { LoginPage } from './pages/Login'
import { PartsPage } from './pages/Parts'
import { PaymentsPage } from './pages/Payments'
import { PosPage } from './pages/Pos'
import { QuotesPage } from './pages/Quotes'
import { ReturnsPage } from './pages/Returns'
import { SalesPage } from './pages/Sales'
import { StockPage } from './pages/Stock'
import { UsersPage } from './pages/Users'
import { VehiclesPage } from './pages/Vehicles'
import type { ReactNode } from 'react'

function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return children
}

function RequireAdmin({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  if (user?.role !== 'Admin') return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<DashboardPage />} />
        <Route path="/pos" element={<PosPage />} />
        <Route path="/quotes" element={<QuotesPage />} />
        <Route path="/parts" element={<PartsPage />} />
        <Route path="/cars" element={<CarsPage />} />
        <Route path="/vehicles" element={<VehiclesPage />} />
        <Route path="/customers" element={<CustomersPage />} />
        <Route path="/sales" element={<SalesPage />} />
        <Route path="/invoices" element={<InvoicesPage />} />
        <Route path="/payments" element={<PaymentsPage />} />
        <Route path="/returns" element={<ReturnsPage />} />
        <Route path="/stock" element={<StockPage />} />
        <Route path="/categories" element={<CategoriesPage />} />
        <Route path="/locations" element={<LocationsPage />} />
        <Route
          path="/users"
          element={
            <RequireAdmin>
              <UsersPage />
            </RequireAdmin>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
