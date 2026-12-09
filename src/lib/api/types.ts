// Bentuk respons backend. Swagger 2.0 menandai semua field opsional dan tidak
// menyatakan null, jadi keduanya ditegaskan di sini di atas hasil generate.
import type { components } from './schema'

type Schemas = components['schemas']
type DeepRequired<T> = T extends (infer U)[] ? DeepRequired<U>[] : T extends object ? { [K in keyof T]-?: DeepRequired<T[K]> } : T
type Model<K extends keyof Schemas> = DeepRequired<Schemas[K]>
type Nullable<T, K extends keyof T> = Omit<T, K> & { [P in K]: T[P] | null }

export type Session = Model<'auth.SessionResponse'>
export type Category = Model<'catalog.Category'>
export type Brand = Model<'catalog.Brand'>
export type MeasureUnit = Model<'catalog.MeasureUnit'>
export type ProductUnit = Nullable<Model<'catalog.ProductUnit'>, 'selling_price_rp' | 'restricted_packaging_code'>
export type PackagingEdge = Model<'catalog.PackagingEdge'>
export type Product = Omit<Nullable<Model<'catalog.Product'>, 'brand_id'>, 'units'> & { units: ProductUnit[] }
export type Balance = Omit<Model<'inventory.Balance'>, 'value_rp' | 'average_cost_per_base'> & { value_rp?: string; average_cost_per_base?: string }
export type UnpackStep = Model<'inventory.UnpackStep'>
export type Quote = Model<'sales.Quote'>
export type Shift = Nullable<Model<'cashier.View'>, 'actual_cash_rp' | 'variance_rp' | 'close_note' | 'closed_at'>
export type Register = Model<'settings.RegisterTerminal'>
export type Supplier = Model<'purchasing.Supplier'>
export type RecipeLine = { id: string; product_id: string; ingredient_product_unit_id: string; qty_per_base_unit: string }
export type ProductionOrderSummary = { id: string; number: string; product_id: string; product_unit_id: string; product_name: string; unit_name: string; quantity: string; cogs_rp: string; notes: string | null; produced_at: string; created_at: string }
export type ProductionItem = { id: string; ingredient_product_unit_id: string; ingredient_name: string; qty: string; cost_rp: string }
export type ProductionOrder = ProductionOrderSummary & { items: ProductionItem[] }
