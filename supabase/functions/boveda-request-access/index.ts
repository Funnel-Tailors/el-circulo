// POST público. "Envíame el acceso" de /boveda/entrar: genera un enlace firmado
// nuevo, lo deja en el custom field de GHL y re-dispara la tag
// `boveda-acceso-solicitado` (el workflow de GHL manda el email).
// Responde siempre lo mismo para no revelar quién es alumno.
import { corsHeaders, json, serviceClient } from '../_shared/auth.ts'
import { EMAIL_RE, accessUrl, syncGhl, type Member } from '../_shared/boveda.ts'

const COOLDOWN_MS = 60 * 1000

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const ok = json({ ok: true })
  try {
    const { email: raw, website } = await req.json()
    if (website) return ok
    const email = String(raw || '').trim().toLowerCase()
    if (!EMAIL_RE.test(email)) return json({ error: 'Email inválido' }, 400)

    const supabase = serviceClient()
    const { data: member } = await supabase.from('boveda_members').select('*').eq('email', email).maybeSingle()
    if (!member) return ok
    if (member.last_access_request_at && Date.now() - new Date(member.last_access_request_at).getTime() < COOLDOWN_MS) return ok

    await supabase.from('boveda_members').update({ last_access_request_at: new Date().toISOString() }).eq('user_id', member.user_id)
    await syncGhl(supabase, member as Member, {
      email,
      accessLink: await accessUrl(member.user_id),
      retriggerTags: ['boveda-acceso-solicitado'],
    })
    return ok
  } catch (e) {
    console.error('boveda-request-access', e)
    return ok
  }
})
