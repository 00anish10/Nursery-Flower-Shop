declare global {
  interface Window {
    KhaltiCheckout: new (config: KhaltiConfig) => KhaltiInstance
  }
}

interface KhaltiConfig {
  publicKey: string
  productIdentity: string
  productName: string
  productUrl: string
  paymentPreference: string[]
  eventHandler: {
    onSuccess: (payload: { token: string }) => void
    onError: (error: any) => void
    onClose: () => void
  }
}

interface KhaltiInstance {
  show: (options: { amount: number }) => void
}

const KHALTI_PUBLIC_KEY = import.meta.env.VITE_KHALTI_PUBLIC_KEY || 'your_public_key_here'

export function showKhaltiCheckout(params: {
  amount: number
  productIdentity: string
  productName: string
  onSuccess: (token: string) => void
  onError?: (error: any) => void
}) {
  if (typeof window.KhaltiCheckout === 'undefined') {
    params.onError?.(new Error('KhaltiCheckout not loaded'))
    return
  }

  const config: KhaltiConfig = {
    publicKey: KHALTI_PUBLIC_KEY,
    productIdentity: params.productIdentity,
    productName: params.productName,
    productUrl: window.location.origin,
    paymentPreference: ['KHALTI', 'EBANKING', 'MOBILE_BANKING', 'CONNECT_IPS', 'SCT'],
    eventHandler: {
      onSuccess: (payload) => params.onSuccess(payload.token),
      onError: (error) => params.onError?.(error),
      onClose: () => {},
    },
  }

  const checkout = new window.KhaltiCheckout(config)
  checkout.show({ amount: Math.round(params.amount * 100) })
}
