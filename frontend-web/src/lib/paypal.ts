/** Carga perezosa del SDK de PayPal. Portado de `cargarPaypalSdk`. */

export type PaypalInstancia = {
  render: (el: HTMLElement) => Promise<void>
  close?: () => void
}

export type PaypalSDK = {
  Buttons: (opciones: Record<string, unknown>) => PaypalInstancia
}

let sdk: Promise<PaypalSDK> | null = null

export function cargarPaypalSdk(clientId: string): Promise<PaypalSDK> {
  const global = window as unknown as { paypal?: PaypalSDK }
  if (global.paypal) return Promise.resolve(global.paypal)
  if (sdk) return sdk
  sdk = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src =
      'https://www.paypal.com/sdk/js?client-id=' +
      encodeURIComponent(clientId) +
      '&currency=USD&intent=capture&components=buttons'
    script.async = true
    script.onload = () => {
      const pp = (window as unknown as { paypal?: PaypalSDK }).paypal
      if (pp) resolve(pp)
      else reject(new Error('PayPal no se pudo inicializar'))
    }
    script.onerror = () => {
      sdk = null
      reject(new Error('No se pudo cargar PayPal'))
    }
    document.head.append(script)
  })
  return sdk
}
