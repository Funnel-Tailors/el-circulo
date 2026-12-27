// POST público. Canjea un acceso por una sesión de Supabase (el cliente hace
// verifyOtp con el token_hash y queda dentro):
//  · { t }          → enlace firmado del email (/boveda/acceso?t=…, 30 días)
//  · { session_id } → recién comprado, al salir del OTO/downsell (24h)
// También devuelve el estado del pedido para la página de OTO.
import { corsHeaders, json, serviceClient } from '../_shared/auth.ts'
import { stripe } from '../_shared/stripe.ts'
import { downsellAvailable, loadProducts, otoAvailable, otoPriceCents, ownedSlugs, processCheckoutSession, sessionTokenFor, verifyAccessToken } from '../_shared/boveda.ts'

const SESSION_LOGIN_WINDOW_MS = 24 * 3600 * 1000

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const body = await req.json()
    const supabase = serviceClient()

    if (body.t) {
      const userId = await verifyAccessToken(String(body.t))
      if (!userId) return json({ error: 'Enlace caducado o no válido' }, 401)
      const { data: member } = await supabase.from('boveda_members').select('email').eq('user_id', userId).maybeSingle()
      if (!member) return json({ error: 'Alumno no encontrado' }, 404)
      return json({ token_hash: await sessionTokenFor(supabase, member.email), email: member.email })
    }

    const sessionId = String(body.session_id || '')
    if (!sessionId.startsWith('cs_')) return json({ error: 'Falta el acceso' }, 400)
    const session = await stripe(`/checkout/sessions/${sessionId}?expand[]=payment_intent`)
    if (session.metadata?.kind !== 'checkout') return json({ error: 'Sesión no válida' }, 400)
    if (Date.now() - session.created * 1000 > SESSION_LOGIN_WINDOW_MS) return json({ error: 'Sesión caducada' }, 410)

    const done = await processCheckoutSession(supabase, session)
    if (!done) return json({ error: 'Pago pendiente' }, 409)

    const products = await loadProducts(supabase)
    const owned = await ownedSlugs(supabase, done.member.user_id)
    const res: Record<string, unknown> = {
      email: done.member.email,
      owned,
      oto_price_cents: otoPriceCents(owned, products),
      oto_available: otoAvailable(products),
      downsell_available: downsellAvailable(products),
      checkout_total_cents: session.amount_total,
    }
    // El login solo cuando lo pide (al terminar el funnel), no al pintar el OTO
    if (body.login) res.token_hash = await sessionTokenFor(supabase, done.member.email)
    return json(res)
  } catch (e) {
    console.error('boveda-redeem', e)
    return json({ error: 'No se pudo acceder' }, 500)
  }
})
