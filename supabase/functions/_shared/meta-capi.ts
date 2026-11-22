// Meta Conversions API directa (sin pasar por GHL). Cada evento lleva el mismo
// event_id que el disparado por el pixel en el navegador → Meta deduplica.

const PIXEL_ID = '557247343765576'
const GRAPH = 'https://graph.facebook.com/v21.0'

async function sha256(value: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value.trim().toLowerCase()))
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

export interface CapiEvent {
  eventName: 'InitiateCheckout' | 'Purchase' | 'AddToCart' | 'ViewContent'
  eventId: string
  sourceUrl?: string
  email?: string
  externalId?: string
  fbp?: string
  fbc?: string
  ip?: string
  userAgent?: string
  valueCents?: number
  contentIds?: string[]
}

// Nunca rompe el flujo de compra: si falla, se loguea y ya.
export async function sendCapi(ev: CapiEvent): Promise<void> {
  const token = Deno.env.get('META_CAPI_TOKEN')
  if (!token) {
    console.warn('META_CAPI_TOKEN no configurado; CAPI omitido', ev.eventName)
    return
  }
  try {
    const user_data: Record<string, unknown> = {}
    if (ev.email) user_data.em = [await sha256(ev.email)]
    if (ev.externalId) user_data.external_id = [await sha256(ev.externalId)]
    if (ev.fbp) user_data.fbp = ev.fbp
    if (ev.fbc) user_data.fbc = ev.fbc
    if (ev.ip) user_data.client_ip_address = ev.ip
    if (ev.userAgent) user_data.client_user_agent = ev.userAgent

    const custom_data: Record<string, unknown> = { currency: 'EUR' }
    if (ev.valueCents !== undefined) custom_data.value = ev.valueCents / 100
    if (ev.contentIds?.length) {
      custom_data.content_ids = ev.contentIds
      custom_data.content_type = 'product'
    }

    const body: Record<string, unknown> = {
      data: [{
        event_name: ev.eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_id: ev.eventId,
        action_source: 'website',
        event_source_url: ev.sourceUrl,
        user_data,
        custom_data,
      }],
    }
    const testCode = Deno.env.get('META_CAPI_TEST_CODE')
    if (testCode) body.test_event_code = testCode

    const res = await fetch(`${GRAPH}/${PIXEL_ID}/events?access_token=${token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) console.error('CAPI error', ev.eventName, res.status, (await res.text()).slice(0, 300))
  } catch (e) {
    console.error('CAPI exception', ev.eventName, e)
  }
}

export const clientIp = (req: Request) =>
  (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('cf-connecting-ip') || undefined
