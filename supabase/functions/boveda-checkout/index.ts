// POST público. Crea la Stripe Checkout Session del funnel /cobra-x10:
// front (Cobra x10) + bumps marcados. Guarda la tarjeta (setup_future_usage)
// para el OTO 1-click. Precios desde boveda_products (price_data inline).
// También sirve para desbloquear un curso desde la Bóveda cuando no hay
// tarjeta guardada (kind=unlock, lo llama boveda-charge).
import { corsHeaders, json, serviceClient } from '../_shared/auth.ts'
import { stripe } from '../_shared/stripe.ts'
import { clientIp, sendCapi } from '../_shared/meta-capi.ts'
import { BUMP_SLUGS, EMAIL_RE, SITE_URL, isSellable, loadProducts, returnBase } from '../_shared/boveda.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const body = await req.json()
    if (body.website) return json({ url: null }) // honeypot

    const email = String(body.email || '').trim().toLowerCase()
    if (!EMAIL_RE.test(email)) return json({ error: 'Email inválido' }, 400)

    const supabase = serviceClient()
    const products = await loadProducts(supabase)
    // Los bumps en "Próximamente" se descartan aunque los pida el cliente
    const bumps: string[] = Array.isArray(body.bumps)
      ? body.bumps.filter((b: string) => BUMP_SLUGS.includes(b) && isSellable(products.get(b)))
      : []
    const items = ['cobra-x10', ...new Set(bumps)]
    const line_items = items.map((slug) => {
      const p = products.get(slug)
      if (!isSellable(p)) throw new Error(`Producto no disponible: ${slug}`)
      return { quantity: 1, price_data: { currency: 'eur', unit_amount: p.price_cents, product_data: { name: p.name } } }
    })

    const eventId = String(body.event_id || crypto.randomUUID())
    const ip = clientIp(req)
    const ua = req.headers.get('user-agent') || undefined
    const sourceUrl = String(body.source_url || `${SITE_URL}/`)

    const session = await stripe('/checkout/sessions', {
      body: {
        mode: 'payment',
        customer_email: email,
        customer_creation: 'always',
        line_items,
        payment_intent_data: { setup_future_usage: 'off_session' },
        allow_promotion_codes: 'false',
        locale: 'es',
        success_url: `${returnBase(req)}/cobra-x10/oferta?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${returnBase(req)}/#entrar`,
        metadata: {
          kind: 'checkout',
          items: items.join(','),
          event_id: eventId,
          fbp: body.fbp || '',
          fbc: body.fbc || '',
          ip: ip || '',
          ua: (ua || '').slice(0, 450),
          source_url: sourceUrl.slice(0, 450),
          utm: JSON.stringify(body.utm || {}).slice(0, 450),
        },
      },
    })

    await sendCapi({
      eventName: 'InitiateCheckout',
      eventId: `${eventId}_ic`,
      sourceUrl,
      email,
      fbp: body.fbp,
      fbc: body.fbc,
      ip,
      userAgent: ua,
      valueCents: session.amount_total,
      contentIds: items,
    })

    return json({ url: session.url, event_id: eventId })
  } catch (e) {
    console.error('boveda-checkout', e)
    return json({ error: 'No se pudo iniciar el pago' }, 500)
  }
})
