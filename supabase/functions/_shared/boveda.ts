// Lógica común de La Bóveda (low ticket): catálogo, alumnos, accesos, enlaces
// de acceso firmados, cobros 1-click y sincronización con GHL.

import { stripe, StripeError } from './stripe.ts'
import { sendCapi } from './meta-capi.ts'

export const SITE_URL = (Deno.env.get('BOVEDA_SITE_URL') || 'https://www.vendenautomatico.com').replace(/\/$/, '')
export const BUMP_SLUGS = ['anuncios', 'llamadas', 'landing-vsl']
export const OTO_SLUG = 'boveda-completa'
export const DOWNSELL_SLUG = 'embudo-70k'
export const OTO_REDUCED_CENTS = 4700
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Origen al que vuelve Stripe: el de la petición si es de confianza (local, previews de Vercel), si no producción. */
export function returnBase(req: Request): string {
  const origin = (req.headers.get('origin') || '').replace(/\/$/, '')
  const trusted =
    origin === SITE_URL ||
    /^https:\/\/(www\.)?vendenautomatico\.com$/.test(origin) ||
    /^http:\/\/localhost:\d+$/.test(origin) ||
    /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin)
  return trusted ? origin : SITE_URL
}

export interface Product {
  slug: string
  name: string
  kind: 'front' | 'bump' | 'oto' | 'downsell' | 'addon'
  price_cents: number
  unlocks: string[]
  active: boolean
  /** En camino: no se vende ni se sirve. También si todas sus secciones lo están. */
  coming_soon: boolean
  /** Alguna de sus secciones está en camino */
  partial: boolean
}

export async function loadProducts(supabase: any): Promise<Map<string, Product>> {
  const [{ data, error }, { data: sections, error: secError }] = await Promise.all([
    supabase.from('boveda_products').select('slug, name, kind, price_cents, unlocks, active, coming_soon'),
    supabase.from('boveda_sections').select('product_slug, coming_soon'),
  ])
  if (error || secError) throw error || secError
  return new Map((data as Product[]).map((p) => {
    const own = (sections || []).filter((s: any) => s.product_slug === p.slug)
    const allSoon = own.length > 0 && own.every((s: any) => s.coming_soon)
    return [p.slug, { ...p, coming_soon: p.coming_soon || allSoon, partial: own.some((s: any) => s.coming_soon) }]
  }))
}

/** Se puede cobrar: activo y no está en "Próximamente". */
export const isSellable = (p?: Product): p is Product => !!p?.active && !p.coming_soon

export const downsellAvailable = (products: Map<string, Product>) => isSellable(products.get(DOWNSELL_SLUG))

/** El OTO vende la Bóveda entera: solo sale si no queda nada en camino. */
export const otoAvailable = (products: Map<string, Product>) =>
  isSellable(products.get(OTO_SLUG)) &&
  [...products.values()].filter((p) => p.active && p.kind !== 'oto').every((p) => !p.coming_soon && !p.partial)

/** OTO adaptativo: 47€ si ya tiene los 3 bumps, si no el precio del producto (67€). */
export const otoPriceCents = (owned: string[], products: Map<string, Product>) =>
  BUMP_SLUGS.every((b) => owned.includes(b)) ? OTO_REDUCED_CENTS : products.get(OTO_SLUG)!.price_cents

/** Productos (cursos) que quedan desbloqueados con un conjunto de compras. */
export function unlockedProducts(owned: string[], products: Map<string, Product>, founder = false): Set<string> {
  const out = new Set<string>()
  const all = () => [...products.values()].filter((p) => p.kind !== 'oto').forEach((p) => out.add(p.slug))
  if (founder) all()
  for (const slug of owned) {
    const p = products.get(slug)
    if (!p) continue
    if (p.unlocks.includes('*')) all()
    else (p.unlocks.length ? p.unlocks : [slug]).forEach((s) => out.add(s))
  }
  return out
}

// ── Alumnos ─────────────────────────────────────────────────────────────────

export interface Member {
  user_id: string
  email: string
  founder: boolean
  stripe_customer_id: string | null
  stripe_payment_method: string | null
  ghl_contact_id: string | null
}

/** Busca o crea el usuario de Auth (sin contraseña) y su fila de alumno. */
export async function ensureMember(supabase: any, rawEmail: string, patch: Partial<Member> = {}): Promise<Member> {
  const email = rawEmail.trim().toLowerCase()
  let { data: userId } = await supabase.rpc('boveda_user_id_by_email', { p_email: email })
  if (!userId) {
    const { data, error } = await supabase.auth.admin.createUser({ email, email_confirm: true })
    if (error) {
      // Carrera con otra petición que lo acaba de crear
      const retry = await supabase.rpc('boveda_user_id_by_email', { p_email: email })
      if (!retry.data) throw error
      userId = retry.data
    } else {
      userId = data.user.id
    }
  }
  const clean = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined && v !== null))
  const { data: member, error } = await supabase
    .from('boveda_members')
    .upsert({ user_id: userId, email, ...clean }, { onConflict: 'user_id' })
    .select()
    .single()
  if (error) throw error
  return member as Member
}

export async function ownedSlugs(supabase: any, userId: string): Promise<string[]> {
  const { data } = await supabase.from('boveda_entitlements').select('product_slug').eq('user_id', userId)
  return (data || []).map((r: any) => r.product_slug)
}

export async function grant(supabase: any, userId: string, slugs: string[], orderId: string | null, source: 'purchase' | 'founder' | 'manual' = 'purchase') {
  if (!slugs.length) return
  const rows = slugs.map((product_slug) => ({ user_id: userId, product_slug, order_id: orderId, source }))
  const { error } = await supabase.from('boveda_entitlements').upsert(rows, { onConflict: 'user_id,product_slug', ignoreDuplicates: true })
  if (error) throw error
}

// ── Enlaces de acceso firmados (largos, reutilizables) ──────────────────────
// Los magic links de Supabase caducan en 1h y uno nuevo invalida el anterior,
// así que el email lleva /boveda/acceso?t=<firma> y `boveda-redeem` lo canjea
// por una sesión al momento.

const LINK_TTL_DAYS = 30

const b64url = (buf: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(buf as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

async function hmac(data: string): Promise<string> {
  const secret = Deno.env.get('BOVEDA_LINK_SECRET')
  if (!secret) throw new Error('Falta BOVEDA_LINK_SECRET')
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return b64url(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data)))
}

export async function signAccessToken(userId: string): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + LINK_TTL_DAYS * 86400
  const payload = `${userId}.${exp}`
  return `${payload}.${await hmac(payload)}`
}

export async function verifyAccessToken(token: string): Promise<string | null> {
  const [userId, exp, sig] = (token || '').split('.')
  if (!userId || !exp || !sig) return null
  if (Number(exp) < Date.now() / 1000) return null
  return (await hmac(`${userId}.${exp}`)) === sig ? userId : null
}

export const accessUrl = async (userId: string) => `${SITE_URL}/boveda/acceso?t=${await signAccessToken(userId)}`

/** token_hash de un magic link recién generado → el cliente hace verifyOtp y queda dentro. */
export async function sessionTokenFor(supabase: any, email: string): Promise<string> {
  const { data, error } = await supabase.auth.admin.generateLink({ type: 'magiclink', email, options: { redirectTo: `${SITE_URL}/boveda` } })
  if (error) throw error
  return data.properties.hashed_token as string
}

// ── GHL (sub-cuenta del Círculo) ─────────────────────────────────────────────

const GHL_BASE = 'https://services.leadconnectorhq.com'
let cfCache: Record<string, string> | null = null

async function ghlFetch(path: string, method = 'GET', body?: unknown) {
  const key = Deno.env.get('GHL_API_TOKEN')
  if (!key) throw new Error('Falta GHL_API_TOKEN')
  const res = await fetch(`${GHL_BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      Version: '2021-07-28',
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await res.text()
  if (!res.ok) throw new Error(`GHL ${method} ${path.split('?')[0]} → ${res.status} ${text.slice(0, 200)}`)
  return text ? JSON.parse(text) : {}
}

/** ids de los custom fields `boveda_*` por su fieldKey (contact.boveda_access_link…). */
async function customFieldIds(loc: string): Promise<Record<string, string>> {
  if (cfCache) return cfCache
  const d = await ghlFetch(`/locations/${loc}/customFields?model=contact`)
  cfCache = Object.fromEntries((d.customFields || []).map((f: any) => [String(f.fieldKey || '').replace(/^contact\./, ''), f.id]))
  return cfCache
}

export interface GhlSync {
  email: string
  accessLink?: string
  products?: string[] // nombres legibles
  totalCents?: number
  addTags?: string[]
  /** Se quitan y se vuelven a poner para re-disparar un workflow */
  retriggerTags?: string[]
}

/** Nunca rompe la compra: si GHL falla se loguea. Devuelve el contactId si lo consigue. */
export async function syncGhl(supabase: any, member: Member, s: GhlSync): Promise<string | null> {
  try {
    const loc = Deno.env.get('GHL_LOCATION_ID')
    if (!loc) throw new Error('Falta GHL_LOCATION_ID')
    const ids = await customFieldIds(loc)
    const customFields: { id: string; field_value: unknown }[] = []
    const cf = (k: string, v: unknown) => {
      if (v === undefined) return
      if (ids[k]) customFields.push({ id: ids[k], field_value: v })
      else console.warn(`GHL: falta el custom field ${k}`)
    }
    cf('boveda_access_link', s.accessLink)
    cf('boveda_productos', s.products?.join(', '))
    cf('boveda_total', s.totalCents !== undefined ? s.totalCents / 100 : undefined)

    const up = await ghlFetch('/contacts/upsert', 'POST', {
      locationId: loc,
      email: s.email,
      source: 'boveda',
      ...(customFields.length ? { customFields } : {}),
    })
    const contactId: string | undefined = up.contact?.id
    if (!contactId) throw new Error('GHL upsert sin id')

    if (s.retriggerTags?.length) await ghlFetch(`/contacts/${contactId}/tags`, 'DELETE', { tags: s.retriggerTags })
    const tags = [...(s.addTags || []), ...(s.retriggerTags || [])]
    if (tags.length) await ghlFetch(`/contacts/${contactId}/tags`, 'POST', { tags })

    if (member.ghl_contact_id !== contactId) {
      await supabase.from('boveda_members').update({ ghl_contact_id: contactId }).eq('user_id', member.user_id)
    }
    return contactId
  } catch (e) {
    console.error('GHL sync error', e)
    return null
  }
}

export const productTag = (slug: string) =>
  slug === OTO_SLUG ? 'boveda-oto' : slug === 'cobra-x10' ? 'boveda-comprador' : `boveda-${slug}`

// ── Checkout de Stripe completado (webhook y, por si llega antes, OTO/redeem) ──

export interface ProcessedCheckout {
  orderId: string
  member: Member
  items: string[]
  fresh: boolean
}

/** Idempotente: el primero que inserta el pedido hace los efectos (GHL, CAPI). */
export async function processCheckoutSession(supabase: any, sessionOrId: any): Promise<ProcessedCheckout | null> {
  const session = typeof sessionOrId === 'string'
    ? await stripe(`/checkout/sessions/${sessionOrId}?expand[]=payment_intent`)
    : sessionOrId
  if (session.payment_status !== 'paid') return null

  const md = session.metadata || {}
  const items: string[] = String(md.items || '').split(',').filter(Boolean)
  const email: string = (session.customer_details?.email || session.customer_email || '').toLowerCase()
  if (!email || !items.length) throw new Error(`Sesión ${session.id} sin email o items`)

  const pi = typeof session.payment_intent === 'string'
    ? await stripe(`/payment_intents/${session.payment_intent}`)
    : session.payment_intent
  const member = await ensureMember(supabase, email, {
    stripe_customer_id: session.customer || undefined,
    stripe_payment_method: (typeof pi?.payment_method === 'string' ? pi.payment_method : pi?.payment_method?.id) || undefined,
  })

  const kind = md.kind === 'unlock' ? 'unlock' : 'checkout'
  const { data: inserted, error } = await supabase
    .from('boveda_orders')
    .upsert({
      kind,
      email,
      user_id: member.user_id,
      items,
      amount_cents: session.amount_total ?? 0,
      currency: session.currency || 'eur',
      stripe_session_id: session.id,
      stripe_payment_intent: pi?.id ?? null,
      utm: md.utm ? JSON.parse(md.utm) : {},
      meta_event_id: md.event_id || null,
    }, { onConflict: 'stripe_session_id', ignoreDuplicates: true })
    .select('id')
  if (error) throw error

  const fresh = !!inserted?.length
  const { data: order } = await supabase.from('boveda_orders').select('id').eq('stripe_session_id', session.id).single()
  await grant(supabase, member.user_id, items, order.id)

  if (fresh) {
    const products = await loadProducts(supabase)
    const owned = await ownedSlugs(supabase, member.user_id)
    await syncGhl(supabase, member, {
      email,
      accessLink: await accessUrl(member.user_id),
      products: owned.map((s) => products.get(s)?.name || s),
      totalCents: session.amount_total ?? undefined,
      addTags: items.map(productTag),
    })
    await sendCapi({
      eventName: 'Purchase',
      eventId: md.event_id ? `${md.event_id}_purchase` : `order_${order.id}`,
      sourceUrl: md.source_url,
      email,
      externalId: member.user_id,
      fbp: md.fbp,
      fbc: md.fbc,
      ip: md.ip,
      userAgent: md.ua,
      valueCents: session.amount_total ?? undefined,
      contentIds: items,
    })
  }
  return { orderId: order.id, member, items, fresh }
}

// ── Cobro 1-click (tarjeta guardada) ─────────────────────────────────────────

export type ChargeResult =
  | { ok: true; paymentIntentId: string }
  | { ok: false; needsCheckout: true; reason: string }

export async function chargeSavedCard(member: Member, amountCents: number, metadata: Record<string, string>, idempotencyKey: string): Promise<ChargeResult> {
  if (!member.stripe_customer_id || !member.stripe_payment_method) return { ok: false, needsCheckout: true, reason: 'sin_tarjeta' }
  try {
    const pi = await stripe('/payment_intents', {
      idempotencyKey,
      body: {
        amount: amountCents,
        currency: 'eur',
        customer: member.stripe_customer_id,
        payment_method: member.stripe_payment_method,
        off_session: true,
        confirm: true,
        description: `La Bóveda · ${metadata.items}`,
        metadata,
      },
    })
    if (pi.status === 'succeeded') return { ok: true, paymentIntentId: pi.id }
    return { ok: false, needsCheckout: true, reason: pi.status }
  } catch (e) {
    if (e instanceof StripeError) return { ok: false, needsCheckout: true, reason: e.code || e.message }
    throw e
  }
}

/** Registra un cobro 1-click ya hecho y hace los efectos (accesos, GHL, CAPI). */
export async function recordCharge(
  supabase: any,
  member: Member,
  o: { kind: 'oto' | 'downsell' | 'unlock'; items: string[]; amountCents: number; paymentIntentId: string; parentOrderId?: string; eventId?: string; capi?: { fbp?: string; fbc?: string; ip?: string; ua?: string; sourceUrl?: string } },
) {
  const { data: order, error } = await supabase
    .from('boveda_orders')
    .insert({
      kind: o.kind,
      email: member.email,
      user_id: member.user_id,
      items: o.items,
      amount_cents: o.amountCents,
      stripe_payment_intent: o.paymentIntentId,
      parent_order_id: o.parentOrderId ?? null,
      meta_event_id: o.eventId ?? null,
    })
    .select('id')
    .single()
  if (error) throw error
  await grant(supabase, member.user_id, o.items, order.id)

  const products = await loadProducts(supabase)
  const owned = await ownedSlugs(supabase, member.user_id)
  await syncGhl(supabase, member, {
    email: member.email,
    products: owned.map((s) => products.get(s)?.name || s),
    addTags: o.items.map(productTag),
  })
  await sendCapi({
    eventName: 'Purchase',
    eventId: o.eventId || `order_${order.id}`,
    sourceUrl: o.capi?.sourceUrl,
    email: member.email,
    externalId: member.user_id,
    fbp: o.capi?.fbp,
    fbc: o.capi?.fbc,
    ip: o.capi?.ip,
    userAgent: o.capi?.ua,
    valueCents: o.amountCents,
    contentIds: o.items,
  })
  return order.id as string
}
