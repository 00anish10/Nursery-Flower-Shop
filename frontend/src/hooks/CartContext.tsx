import { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react'
import { apiFetch } from './useApi'

interface CartItem {
  id: number
  plant_id: number
  quantity: number
  name?: string
  price?: string
  image_svg?: string
  stock?: number
}

interface CartContextType {
  items: CartItem[]
  total: number
  count: number
  loading: boolean
  error: string | null
  addToCart: (plantId: number, quantity?: number) => Promise<void>
  updateQuantity: (itemId: number, quantity: number) => Promise<void>
  removeItem: (itemId: number) => Promise<void>
  clearCart: () => void
  refetch: () => void
}

const CartContext = createContext<CartContextType | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await apiFetch<{ items: CartItem[]; total: number }>('/cart')
      setItems(data.items)
      setTotal(data.total)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refetch()
  }, [refetch])

  const count = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items])

  const addToCart = useCallback(async (plantId: number, quantity = 1) => {
    try {
      await apiFetch('/cart/add', {
        method: 'POST',
        body: JSON.stringify({ plant_id: plantId, quantity }),
      })
      await refetch()
      window.dispatchEvent(new CustomEvent('cart:item-added'))
    } catch (err: any) {
      setError(err.message)
      throw err
    }
  }, [refetch])

  const updateQuantity = useCallback(async (itemId: number, quantity: number) => {
    try {
      await apiFetch(`/cart/update/${itemId}`, {
        method: 'PUT',
        body: JSON.stringify({ quantity }),
      })
      await refetch()
    } catch (err: any) {
      setError(err.message)
    }
  }, [refetch])

  const removeItem = useCallback(async (itemId: number) => {
    try {
      await apiFetch(`/cart/remove/${itemId}`, { method: 'DELETE' })
      await refetch()
    } catch (err: any) {
      setError(err.message)
    }
  }, [refetch])

  const clearCart = useCallback(() => {
    setItems([])
    setTotal(0)
  }, [])

  return (
    <CartContext.Provider
      value={{
        items, total, count, loading, error,
        addToCart, updateQuantity, removeItem, clearCart, refetch,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}
