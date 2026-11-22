// Stripe por REST (sin SDK): peticiones form-encoded + verificación de firma de webhooks.

const STRIPE_API = 'https://api.stripe.com/v1'

export class StripeError extends Error {
  constructor(public status: number, public code: string | undefined, message: string, public raw?: any) {
    super(message)
  }
}

// Aplana objetos anidados al formato de Stripe: a[b][0][c]=v
function encode(obj: Record<string, unknown>, prefix = '', out: string[] = []): string[] {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue
    const key = prefix ? `${prefix}[${k}]` : k
    if (Array.isArray(v)) {
      v.forEach((item, i) => {
        if (item !== null && typeof item === 'object') encode(item as Record<string, unknown>, `${key}[${i}]`, out)
        else out.push(`${encodeURIComponent(`${key}[${i}]`)}=${encodeURIComponent(String(item))}`)
      })
    } else if (typeof v === 'object') {
      encode(v as Record<string, unknown>, key, out)
    } else {
      out.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`)
    }
  }
  return out
}

export async function stripe(path: string, init: { method?: 'GET' | 'POST'; body?: Record<string, unknown>; idempotencyKey?: string } = {}): Promise<any> {
  const key = Deno.env.get('STRIPE_SECRET_KEY')
  if (!key) throw new StripeError(500, 'config', 'Falta STRIPE_SECRET_KEY')
  const method = init.method || (init.body ? 'POST' : 'GET')
  const headers: Record<string, string> = {
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/x-www-form-urlencoded',
  }
  if (init.idempotencyKey) headers['Idempotency-Key'] = init.idempotencyKey
  const res = await fetch(`${STRIPE_API}${path}`, {
    method,
    headers,
    body: init.body ? encode(init.body).join('&') : undefined,
  })
  const data = await res.json()
  if (!res.ok) {
    const e = data?.error || {}
    throw new StripeError(res.status, e.code || e.decline_code, e.message || `Stripe ${res.status}`, data)
  }
  return data
}

// Verifica la cabecera Stripe-Signature (t=...,v1=...) con HMAC-SHA256.
export async function verifyStripeSignature(payload: string, header: string | null, secret: string, toleranceSec = 300): Promise<boolean> {
  if (!header) return false
  const parts = Object.fromEntries(
    header.split(',').map((p) => {
      const i = p.indexOf('=')
      return [p.slice(0, i), p.slice(i + 1)]
    }),
  ) as Record<string, string>
  const t = parts.t
  const sigs = header.split(',').filter((p) => p.startsWith('v1=')).map((p) => p.slice(3))
  if (!t || !sigs.length) return false
  if (Math.abs(Date.now() / 1000 - Number(t)) > toleranceSec) return false

  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${payload}`))
  const expected = Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, '0')).join('')
  // Comparación en tiempo constante
  return sigs.some((s) => s.length === expected.length && [...s].reduce((acc, c, i) => acc | (c.charCodeAt(0) ^ expected.charCodeAt(i)), 0) === 0)
}
