import type {
  Category,
  CarInventory,
  Customer,
  Dashboard,
  Invoice,
  Location,
  Part,
  Payment,
  Quote,
  ReturnRecord,
  Sale,
  StockMovement,
  User,
  Vehicle,
} from './types'

const TOKEN_KEY = 'carparts_token'
const USER_KEY = 'carparts_user'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function getStoredUser(): User | null {
  const raw = localStorage.getItem(USER_KEY)
  try { return raw && getToken() ? JSON.parse(raw) as User : null }
  catch { clearSession(); return null }
}

export function setSession(token: string, user: User) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export class RequestError extends Error {
  status: number
  constructor(status: number, message: string) { super(message); this.status = status }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers = new Headers(options.headers)
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const res = await fetch(path, { ...options, headers })
  if (res.status === 401 && path !== '/api/auth/login') {
    clearSession()
    if (!window.location.pathname.startsWith('/login')) {
      window.location.assign('/login')
    }
    throw new Error('Please sign in again.')
  }

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string; errors?: Record<string, string[]> } | null
    throw new RequestError(res.status, body?.message || Object.values(body?.errors ?? {}).flat().join(' ') || `Request failed (${res.status})`)
  }

  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

export const api = {
  login: (username: string, password: string) =>
    request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  users: () => request<User[]>('/api/auth/users'),
  createUser: (body: object) =>
    request<User>('/api/auth/users', { method: 'POST', body: JSON.stringify(body) }),
  updateUser: (id: number, body: object) =>
    request<User>(`/api/auth/users/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  dashboard: () => request<Dashboard>('/api/dashboard'),

  customers: (search?: string) =>
    request<Customer[]>(`/api/customers${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  createCustomer: (body: object) =>
    request<Customer>('/api/customers', { method: 'POST', body: JSON.stringify(body) }),
  updateCustomer: (id: number, body: object) =>
    request<Customer>(`/api/customers/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  vehicles: (search?: string) =>
    request<Vehicle[]>(`/api/vehicles${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  createVehicle: (body: object) =>
    request<Vehicle>('/api/vehicles', { method: 'POST', body: JSON.stringify(body) }),
  updateVehicle: (id: number, body: object) =>
    request<Vehicle>(`/api/vehicles/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  cars: (search?: string) =>
    request<CarInventory[]>(`/api/cars${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  createCar: (body: object) =>
    request<CarInventory>('/api/cars', { method: 'POST', body: JSON.stringify(body) }),
  updateCar: (id: number, body: object) =>
    request<CarInventory>(`/api/cars/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  categories: () => request<Category[]>('/api/categories'),
  createCategory: (body: object) =>
    request<Category>('/api/categories', { method: 'POST', body: JSON.stringify(body) }),
  updateCategory: (id: number, body: object) =>
    request<Category>(`/api/categories/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  locations: () => request<Location[]>('/api/locations'),
  createLocation: (body: object) =>
    request<Location>('/api/locations', { method: 'POST', body: JSON.stringify(body) }),
  updateLocation: (id: number, body: object) =>
    request<Location>(`/api/locations/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  parts: (query = '') => request<Part[]>(`/api/parts${query}`),
  part: (id: number) => request<Part>(`/api/parts/${id}`),
  createPart: (body: object) =>
    request<Part>('/api/parts', { method: 'POST', body: JSON.stringify(body) }),
  updatePart: (id: number, body: object) =>
    request<Part>(`/api/parts/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  movements: (partId?: number) =>
    request<StockMovement[]>(`/api/stockmovements${partId ? `?partId=${partId}` : ''}`),
  adjustStock: (body: object) =>
    request<StockMovement>('/api/stockmovements/adjustment', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  sales: (search?: string) =>
    request<Sale[]>(`/api/sales${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  sale: (id: number) => request<Sale>(`/api/sales/${id}`),
  createSale: (body: object) =>
    request<Sale>('/api/sales', { method: 'POST', body: JSON.stringify(body) }),
  checkout: (id: string, body: object) =>
    request<Invoice>(`/api/sales/checkout/${id}`, { method: 'POST', body: JSON.stringify(body) }),
  cancelSale: (id: number) => request<Sale>(`/api/sales/${id}/cancel`, { method: 'POST' }),

  quotes: (search?: string) =>
    request<Quote[]>(`/api/quotes${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  createQuote: (body: object) =>
    request<Quote>('/api/quotes', { method: 'POST', body: JSON.stringify(body) }),
  convertQuote: (id: number, body: object) =>
    request<Invoice>(`/api/quotes/${id}/checkout`, { method: 'POST', body: JSON.stringify(body) }),
  cancelQuote: (id: number) =>
    request<Quote>(`/api/quotes/${id}/cancel`, { method: 'POST' }),

  invoices: (search?: string) =>
    request<Invoice[]>(`/api/invoices${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  invoice: (id: number) => request<Invoice>(`/api/invoices/${id}`),

  payments: () => request<Payment[]>('/api/payments'),
  createPayment: (body: object) =>
    request<Payment>('/api/payments', { method: 'POST', body: JSON.stringify(body) }),

  returns: () => request<ReturnRecord[]>('/api/returns'),
  createReturn: (body: object) =>
    request<ReturnRecord>('/api/returns', { method: 'POST', body: JSON.stringify(body) }),
}

export function zar(value: number) {
  return new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR' }).format(value)
}

export function when(value: string) {
  return new Date(/^\d{4}-\d{2}-\d{2}T[\d:.]+$/.test(value) ? value + 'Z' : value).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' })
}
