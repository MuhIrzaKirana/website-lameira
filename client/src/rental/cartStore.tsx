import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { storeConfig } from '../config/storeConfig'
import { defaultRentalWindow } from '../lib/format'
import { rentalApi } from './rentalApi'
import type { CartItem, CartTotals, GearSummary } from '../interface'

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(loadPersistedCart, [])
  const [items, setItems] = useState<CartItem[]>(initial.items)
  const [pickupAt, setPickupAtState] = useState<string>(initial.pickupAt)
  const [returnAt, setReturnAtState] = useState<string>(initial.returnAt)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    const payload: PersistedCart = { items, pickupAt, returnAt }
    localStorage.setItem(storeConfig.storageKeys.cart, JSON.stringify(payload))
  }, [items, pickupAt, returnAt])

  const setWindow = (nextPickup: string, nextReturn: string) => {
    const pTime = Date.parse(nextPickup)
    const rTime = Date.parse(nextReturn)
    if (Number.isNaN(pTime)) return
    setPickupAtState(new Date(pTime).toISOString())
    if (Number.isNaN(rTime) || rTime <= pTime) {
      setReturnAtState(new Date(pTime + 24 * 3_600_000).toISOString())
      return
    }
    setReturnAtState(new Date(rTime).toISOString())
  }

  const addItem = (product: GearSummary, qty = 1, openDrawer = false) => {
    if (product.availableStock <= 0 || qty <= 0) return
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id)
      if (existing) {
        const nextQty = Math.min(existing.quantity + qty, product.availableStock)
        return prev.map((i) =>
          i.productId === product.id
            ? { ...i, quantity: nextQty, availableStock: product.availableStock, unitPrice: product.price }
            : i,
        )
      }
      return [
        ...prev,
        {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          slug: product.slug,
          categoryNameId: product.categoryNameId,
          categoryNameEn: product.categoryNameEn,
          transactionType: product.transactionType,
          unitPrice: product.price,
          quantity: Math.min(qty, product.availableStock),
          availableStock: product.availableStock,
          primaryImageUrl: product.primaryImageUrl,
        },
      ]
    })
    if (openDrawer) setIsOpen(true)
  }

  const setQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.productId !== productId))
      return
    }
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId ? { ...i, quantity: Math.min(quantity, Math.max(i.availableStock, 1)) } : i,
      ),
    )
  }

  const removeItem = (productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId))
  }

  const clearCart = () => setItems([])

  const syncStockFromCatalog = (catalog: GearSummary[]) => {
    const map = new Map(catalog.map((g) => [g.id, g]))
    setItems((prev) =>
      prev.map((item) => {
        const fresh = map.get(item.productId)
        if (!fresh) return item
        return {
          ...item,
          availableStock: fresh.availableStock,
          unitPrice: fresh.price,
          primaryImageUrl: fresh.primaryImageUrl,
        }
      }),
    )
  }

  const totals = useMemo(() => rentalApi.calculateTotals(items, pickupAt, returnAt), [items, pickupAt, returnAt])

  return (
    <CartContext.Provider
      value={{
        items,
        pickupAt,
        returnAt,
        totals,
        isOpen,
        openCart: () => setIsOpen(true),
        closeCart: () => setIsOpen(false),
        setWindow,
        addItem,
        setQuantity,
        removeItem,
        clearCart,
        syncStockFromCatalog,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}

function loadPersistedCart(): PersistedCart {
  const fallback = defaultRentalWindow()
  const raw = localStorage.getItem(storeConfig.storageKeys.cart)
  if (!raw) return { items: [], ...fallback }
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedCart>
    const pTime = parsed.pickupAt ? Date.parse(parsed.pickupAt) : NaN
    const rTime = parsed.returnAt ? Date.parse(parsed.returnAt) : NaN
    const validWindow = !Number.isNaN(pTime) && !Number.isNaN(rTime) && rTime > pTime && pTime > Date.now() - 3_600_000
    return {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      pickupAt: validWindow ? parsed.pickupAt! : fallback.pickupAt,
      returnAt: validWindow ? parsed.returnAt! : fallback.returnAt,
    }
  } catch {
    return { items: [], ...fallback }
  }
}

interface PersistedCart {
  items: CartItem[]
  pickupAt: string
  returnAt: string
}

interface CartContextValue {
  items: CartItem[]
  pickupAt: string
  returnAt: string
  totals: CartTotals
  isOpen: boolean
  openCart: () => void
  closeCart: () => void
  setWindow: (pickupAt: string, returnAt: string) => void
  addItem: (product: GearSummary, qty?: number, openDrawer?: boolean) => void
  setQuantity: (productId: string, quantity: number) => void
  removeItem: (productId: string) => void
  clearCart: () => void
  syncStockFromCatalog: (catalog: GearSummary[]) => void
}
