// POST (JWT de admin). Acciones de /admin/boveda que necesitan service role
// (crear el usuario de Auth, firmar enlaces de acceso):
//   { action: 'grant', email, products?: string[], founder?: boolean, notify?: boolean }
//   { action: 'founders', emails: string[], notify?: boolean }    → alta masiva de Ascendidos
//   { action: 'revoke', email, product }
//   { action: 'access_link', email }                               → enlace firmado para mandarlo a mano
// Lo que solo es leer/editar tablas (catálogo, pedidos) lo hace el panel directo con RLS de admin.
import { corsHeaders, json, serviceClient } from '../_shared/auth.ts'
import { EMAIL_RE, accessUrl, ensureMember, grant, loadProducts, syncGhl, type Member } from '../_shared/boveda.ts'

async function requireAdmin(req: Request, supabase: any): Promise<string | Response> {
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim()
  if (!jwt) return json({ error: 'No autenticado' }, 401)
  const { data, error } = await supabase.auth.getUser(jwt)
  const userId = data?.user?.id
  if (error || !userId) return json({ error: 'Sesión no válida' }, 401)
  const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', userId).eq('role', 'admin').limit(1)
  if (!roles?.length) return json({ error: 'Solo admin' }, 403)
  return userId
}

async function grantOne(supabase: any, rawEmail: string, products: string[], founder: boolean, notify: boolean) {
  const email = rawEmail.trim().toLowerCase()
  if (!EMAIL_RE.test(email)) throw new Error(`Email inválido: ${rawEmail}`)
  const member: Member = await ensureMember(supabase, email, founder ? { founder: true } : {})
  if (products.length) {
    const catalog = await loadProducts(supabase)
    const valid = products.filter((p) => catalog.has(p))
    const { data: order } = await supabase
      .from('boveda_orders')
      .insert({ kind: 'manual', email, user_id: member.user_id, items: valid, amount_cents: 0 })
      .select('id')
      .single()
    await grant(supabase, member.user_id, valid, order?.id ?? null, 'manual')
  }
  const link = await accessUrl(member.user_id)
  if (notify) {
    await syncGhl(supabase, member, {
      email,
      accessLink: link,
      addTags: founder ? ['boveda-fundador'] : [],
      retriggerTags: ['boveda-acceso-solicitado'],
    })
  }
  return { email, user_id: member.user_id, founder: member.founder, link }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const supabase = serviceClient()
  const admin = await requireAdmin(req, supabase)
  if (admin instanceof Response) return admin

  try {
    const body = await req.json()
    switch (body.action) {
      case 'grant': {
        const res = await grantOne(supabase, String(body.email || ''), body.products || [], !!body.founder, !!body.notify)
        return json(res)
      }
      case 'founders': {
        const emails: string[] = (body.emails || []).map((e: string) => String(e).trim()).filter(Boolean)
        const results = []
        for (const e of emails) {
          try {
            results.push({ ok: true, ...(await grantOne(supabase, e, [], true, !!body.notify)) })
          } catch (err) {
            results.push({ ok: false, email: e, error: String((err as Error).message || err) })
          }
        }
        return json({ results })
      }
      case 'revoke': {
        const email = String(body.email || '').trim().toLowerCase()
        const { data: m } = await supabase.from('boveda_members').select('user_id').eq('email', email).maybeSingle()
        if (!m) return json({ error: 'No es alumno' }, 404)
        if (body.product === 'founder') await supabase.from('boveda_members').update({ founder: false }).eq('user_id', m.user_id)
        else await supabase.from('boveda_entitlements').delete().eq('user_id', m.user_id).eq('product_slug', String(body.product))
        return json({ ok: true })
      }
      case 'access_link': {
        const email = String(body.email || '').trim().toLowerCase()
        const { data: m } = await supabase.from('boveda_members').select('user_id').eq('email', email).maybeSingle()
        if (!m) return json({ error: 'No es alumno' }, 404)
        return json({ link: await accessUrl(m.user_id) })
      }
      default:
        return json({ error: 'Acción desconocida' }, 400)
    }
  } catch (e) {
    console.error('boveda-admin', e)
    return json({ error: String((e as Error).message || e) }, 500)
  }
})
