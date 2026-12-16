export type User = {
  id: number
  firstName: string
  lastName: string
  username: string
  role: string
  isActive: boolean
}

export type Customer = {
  id: number
  firstName: string
  lastName: string
  phone: string
  email: string | null
  address: string | null
  createdAt: string
}

export type Vehicle = {
  id: number
  make: string
  model: string
  year: number
  vin: string
  registrationNumber: string
  engineNumber: string
  engineType: string
  transmission: string
  colour: string
  status: string
  createdAt: string
  partCount: number
}

export type CarInventory = {
  id: number
  make: string
  model: string
  year: number
  vin: string
  registrationNumber: string
  engineNumber: string
  engineType: string
  transmission: string
  colour: string
  condition: string
  description: string | null
  costPrice: number
  sellingPrice: number
  status: string
  createdAt: string
  updatedAt: string
}

export type Category = {
  id: number
  name: string
  description: string | null
  isActive: boolean
  partCount: number
}

export type Location = {
  id: number
  name: string
  description: string | null
  partCount: number
}

export type PartImage = { id: number; imageUrl: string; isPrimary: boolean }

export type Part = {
  id: number
  partNumber: string
  name: string
  description: string | null
  categoryId: number
  categoryName: string
  vehicleId: number | null
  vehicleMake: string | null
  vehicleModel: string | null
  vehicleYear: number | null
  locationId: number
  locationName: string
  condition: string
  costPrice: number
  sellingPrice: number
  quantity: number
  status: string
  warrantyDays: number
  createdAt: string
  updatedAt: string
  images: PartImage[]
}

export type StockMovement = {
  id: number
  partId: number
  partName: string
  movementType: string
  quantity: number
  reference: string | null
  reason: string | null
  userName: string
  createdAt: string
}

export type SaleItem = {
  id: number
  partId: number
  partName: string
  quantity: number
  unitPrice: number
  discount: number
  totalPrice: number
}

export type CarSaleItem = {
  id: number
  carInventoryId: number
  make: string
  model: string
  year: number
  vin: string
  unitPrice: number
  discount: number
  totalPrice: number
}

export type Sale = {
  id: number
  saleNumber: string
  customerId: number | null
  customerName: string | null
  userName: string
  saleDate: string
  subTotal: number
  discount: number
  totalAmount: number
  paymentMethod: string
  status: string
  items: SaleItem[]
  cars: CarSaleItem[]
  invoiceNumber: string | null
  invoiceId: number | null
}

export type Invoice = {
  id: number
  invoiceNumber: string
  saleId: number
  saleNumber: string
  customerId: number | null
  customerName: string | null
  customerAddress: string | null
  invoiceDate: string
  dueDate: string | null
  subTotal: number
  discount: number
  taxAmount: number
  totalAmount: number
  status: string
  paymentMethods: string[]
  amountPaid: number
  items: SaleItem[]
  cars: CarSaleItem[]
}

export type QuoteItem = {
  id: number
  itemType: string
  partId: number | null
  carInventoryId: number | null
  description: string
  details: string | null
  quantity: number
  unitPrice: number
  discount: number
  totalPrice: number
}

export type Quote = {
  id: number
  quoteNumber: string
  customerId: number
  customerName: string
  customerAddress: string | null
  createdAt: string
  subTotal: number
  discount: number
  taxAmount: number
  totalAmount: number
  status: string
  convertedSaleId: number | null
  items: QuoteItem[]
}

export type Payment = {
  id: number
  invoiceId: number
  invoiceNumber: string
  amount: number
  paymentMethod: string
  paymentDate: string
  reference: string | null
  status: string
  receivedByName: string
}

export type ReturnRecord = {
  id: number
  saleId: number
  saleNumber: string
  saleItemId: number
  partName: string
  reason: string
  returnDate: string
  refundAmount: number
  status: string
  notes: string | null
  processedByName: string
}

export type Dashboard = {
  inventory: {
    totalParts: number
    availableParts: number
    soldParts: number
    reservedParts: number
    damagedParts: number
    lowStockParts: number
    totalCars: number
    availableCars: number
    soldCars: number
  }
  sales: {
    todaySales: number
    weeklySales: number
    monthlySales: number
    transactionCount: number
  }
  financial: {
    totalRevenue: number
    costOfGoods: number
    estimatedProfit: number
  }
  recentSales: Sale[]
  recentParts: Part[]
  recentMovements: StockMovement[]
  recentReturns: ReturnRecord[]
}
