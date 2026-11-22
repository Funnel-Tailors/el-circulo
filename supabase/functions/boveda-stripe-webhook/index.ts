// Webhook de Stripe (sin JWT, verifica la firma). Fuente de verdad de las compras:
// checkout.session.completed → alumno + pedido + accesos + GHL + CAPI Purchase.
// charge.refunded → marca el pedido como devuelto y quita los accesos.
import { json, serviceClient } from '../_shared/auth.ts'
import { verifyStripeSignature } from '../_shared/stripe.ts'
import { processCheckoutSession } from '../_shared/boveda.ts'

Deno.serve(async (req) => {
  const secret = Deno.env.get('STRIPE_WEBHOOK_SECRET')
  if (!secret) return json({ error: 'Falta STRIPE_WEBHOOK_SECRET' }, 500)

  const payload = await req.text()
  if (!(await verifyStripeSignature(payload, req.headers.get('stripe-signature'), secret))) {
    return json({ error: 'Firma no válida' }, 400)
  }

  const event = JSON.parse(payload)
  const supabase = serviceClient()
  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded': {
        // Solo las sesiones de la Bóveda (otros productos del Círculo pueden usar la misma cuenta)
        const kind = event.data.object.metadata?.kind
        if (kind === 'checkout' || kind === 'unlock') await processCheckoutSession(supabase, event.data.object.id)
        break
      }
      case 'charge.refunded': {
        const pi = event.data.object.payment_intent
        const { data: order } = await supabase
          .from('boveda_orders')
          .update({ status: 'refunded' })
          .eq('stripe_payment_intent', pi)
          .select('id')
          .maybeSingle()
        if (order) await supabase.from('boveda_entitlements').delete().eq('order_id', order.id)
        break
      }
    }
    return json({ received: true })
  } catch (e) {
    console.error('boveda-stripe-webhook', event.type, e)
    // 500 → Stripe reintenta; el procesado es idempotente
    return json({ error: 'processing_failed' }, 500)
  }
})
