// POST. Cobros 1-click con la tarjeta guardada.
//
//  · offer = 'oto' | 'downsell'  → tras el checkout. Auth: session_id de Stripe
//    (llega en la success_url; válido 6h). Sin JWT porque aún no hay sesión.
//  · offer = 'unlock'            → desbloquear un curso desde la Bóveda. Auth: JWT.
//
// Si el banco pide verificación (SCA) o no hay tarjeta, devuelve `checkout_url`
// para pagar en Stripe Checkout (Apple/Google Pay) como fallback.
import { corsHeaders, json, serviceClient } from '../_shared/auth.ts'
import { stripe } from '../_shared/stripe.ts'
import { clientIp } from '../_shared/meta-capi.ts'
import {
  DOWNSELL_SLUG, OTO_SLUG, chargeSavedCard, downsellAvailable, isSellable, otoAvailable, returnBase, loadProducts, otoPriceCents, ownedSlugs,
  processCheckoutSession, recordCharge, unlockedProducts, type Member,
} from '../_shared/boveda.ts'

const SESSION_WINDOW_MS = 6 * 3600 * 1000

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const body = await req.json()
    const offer = String(body.offer || '')
    const supabase = serviceClient()
    const products = await loadProducts(supabase)
    const capi = {
      fbp: body.fbp, fbc: body.fbc, ip: clientIp(req),
      ua: req.headers.get('user-agent') || undefined, sourceUrl: body.source_url,
    }

    // ── OTO / downsell tras el checkout ──
    if (offer === 'oto' || offer === 'downsell') {
      if (!(offer === 'oto' ? otoAvailable(products) : downsellAvailable(products))) return json({ error: 'Oferta no disponible todavía' }, 400)
      const sessionId = String(body.session_id || '')
      if (!sessionId.startsWith('cs_')) return json({ error: 'Sesión no válida' }, 400)
      const session = await stripe(`/checkout/sessions/${sessionId}?expand[]=payment_intent`)
      if (session.metadata?.kind !== 'checkout') return json({ error: 'Sesión no válida' }, 400)
      if (Date.now() - session.created * 1000 > SESSION_WINDOW_MS) return json({ error: 'Oferta caducada' }, 410)

      // Por si el webhook todavía no ha llegado
      const done = await processCheckoutSession(supabase, session)
      if (!done) return json({ error: 'Pago pendiente' }, 409)
      const { member, orderId } = done

      // Solo una mejora por pedido (OTO o downsell)
      const { data: prev } = await supabase.from('boveda_orders').select('id').eq('parent_order_id', orderId).in('kind', ['oto', 'downsell']).limit(1)
      if (prev?.length) return json({ ok: true, already: true })

      const owned = await ownedSlugs(supabase, member.user_id)
      const slug = offer === 'oto' ? OTO_SLUG : DOWNSELL_SLUG
      const amount = offer === 'oto' ? otoPriceCents(owned, products) : products.get(DOWNSELL_SLUG)!.price_cents

      const res = await chargeSavedCard(member, amount, { kind: offer, items: slug, parent_order: orderId }, `${offer}-${sessionId}`)
      if (!res.ok) {
        console.warn('1-click fallido', offer, res.reason)
        return json({ error: 'No se pudo cobrar en tu tarjeta', reason: res.reason }, 402)
      }
      await recordCharge(supabase, member, {
        kind: offer, items: [slug], amountCents: amount, paymentIntentId: res.paymentIntentId,
        parentOrderId: orderId, eventId: body.event_id, capi,
      })
      return json({ ok: true })
    }

    // ── Desbloqueo desde la Bóveda ──
    if (offer === 'unlock') {
      const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
      const { data: u } = await supabase.auth.getUser(jwt)
      if (!u?.user) return json({ error: 'No autenticado' }, 401)
      const { data: member } = await supabase.from('boveda_members').select('*').eq('user_id', u.user.id).maybeSingle()
      if (!member) return json({ error: 'No eres alumno' }, 403)

      const slug = String(body.product_slug || '')
      const product = products.get(slug)
      if (!isSellable(product) || product.kind === 'oto') return json({ error: 'Producto no disponible' }, 400)
      const owned = await ownedSlugs(supabase, member.user_id)
      if (unlockedProducts(owned, products, member.founder).has(slug)) return json({ ok: true, already: true })

      const res = await chargeSavedCard(member as Member, product.price_cents, { kind: 'unlock', items: slug }, `unlock-${member.user_id}-${slug}-${body.event_id || Date.now()}`)
      if (res.ok) {
        await recordCharge(supabase, member as Member, {
          kind: 'unlock', items: [slug], amountCents: product.price_cents, paymentIntentId: res.paymentIntentId, eventId: body.event_id, capi,
        })
        return json({ ok: true })
      }

      // Fallback: Stripe Checkout con el cliente ya creado
      const session = await stripe('/checkout/sessions', {
        body: {
          mode: 'payment',
          ...(member.stripe_customer_id ? { customer: member.stripe_customer_id } : { customer_email: member.email, customer_creation: 'always' }),
          line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: product.price_cents, product_data: { name: product.name } } }],
          payment_intent_data: { setup_future_usage: 'off_session' },
          locale: 'es',
          success_url: `${returnBase(req)}/boveda/curso/${slug}?desbloqueado=1`,
          cancel_url: `${returnBase(req)}/boveda`,
          metadata: { kind: 'unlock', items: slug, event_id: body.event_id || '', fbp: body.fbp || '', fbc: body.fbc || '' },
        },
      })
      return json({ ok: false, checkout_url: session.url })
    }

    return json({ error: 'Oferta desconocida' }, 400)
  } catch (e) {
    console.error('boveda-charge', e)
    return json({ error: 'Error procesando el cobro' }, 500)
  }
})
