// GET/POST con JWT. La biblioteca del alumno: catálogo completo (escaparate),
// con URLs de vídeo y recursos SOLO de lo desbloqueado, más sus accesos,
// progreso y, si es fundador, la línea directa.
import { corsHeaders, json, serviceClient } from '../_shared/auth.ts'
import { loadProducts, ownedSlugs, unlockedProducts } from '../_shared/boveda.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const supabase = serviceClient()
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
    const { data: u } = await supabase.auth.getUser(jwt)
    if (!u?.user) return json({ error: 'No autenticado' }, 401)
    const userId = u.user.id

    const [{ data: member }, products, owned, sections, lessons, resources, progress] = await Promise.all([
      supabase.from('boveda_members').select('email, founder').eq('user_id', userId).maybeSingle(),
      loadProducts(supabase),
      ownedSlugs(supabase, userId),
      supabase.from('boveda_sections').select('*').order('sort'),
      supabase.from('boveda_lessons').select('*').order('sort'),
      supabase.from('boveda_resources').select('*').order('sort'),
      supabase.from('boveda_progress').select('lesson_id, seconds, duration, completed, updated_at').eq('user_id', userId),
    ])
    if (!member) return json({ error: 'No eres alumno' }, 403)

    const unlocked = unlockedProducts(owned, products, member.founder)
    const sectionProduct = new Map((sections.data || []).map((s: any) => [s.slug, s.product_slug]))
    const soonSections = new Set(
      (sections.data || []).filter((s: any) => s.coming_soon || products.get(s.product_slug)?.coming_soon).map((s: any) => s.slug),
    )
    const isOpen = (sectionSlug: string) => !soonSections.has(sectionSlug) && unlocked.has(sectionProduct.get(sectionSlug) as string)
    // `available` distingue "bloqueado" de "en camino": a ambos les llega la URL a null
    const hasUrl = (url: string | null) => /^https?:\/\/[^/\s]+/.test(url || '')
    const available = (sectionSlug: string, url: string | null) => !soonSections.has(sectionSlug) && hasUrl(url)

    const { data: full } = await supabase
      .from('boveda_products').select('slug, name, kind, price_cents, unlocks, pitch, description, sort').eq('active', true).order('sort')

    let founderLine = null
    if (member.founder) {
      const { data } = await supabase.from('app_settings').select('value').eq('key', 'boveda_founder_line').maybeSingle()
      founderLine = data?.value ?? null
    }

    return json({
      email: member.email,
      founder: member.founder,
      owned,
      unlocked: [...unlocked],
      products: (full || []).map((p: any) => ({ ...p, coming_soon: !!products.get(p.slug)?.coming_soon })),
      sections: (sections.data || []).map((s: any) => ({ ...s, coming_soon: soonSections.has(s.slug) })),
      lessons: (lessons.data || []).map((l: any) => ({ ...l, available: available(l.section_slug, l.video_url), video_url: isOpen(l.section_slug) ? l.video_url : null })),
      resources: (resources.data || []).map((r: any) => ({ ...r, available: available(r.section_slug, r.url), url: isOpen(r.section_slug) && hasUrl(r.url) ? r.url : null })),
      progress: progress.data || [],
      founder_line: founderLine,
    })
  } catch (e) {
    console.error('boveda-library', e)
    return json({ error: 'No se pudo cargar la Bóveda' }, 500)
  }
})
