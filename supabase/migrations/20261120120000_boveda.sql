-- ============================================================================
-- LA BÓVEDA — low ticket "Cobra x10" + plataforma de cursos propia
-- ----------------------------------------------------------------------------
-- Catálogo (productos → secciones → lecciones/recursos), pedidos de Stripe,
-- accesos (entitlements), alumnos y progreso.
--
-- Seguridad: el contenido (URLs de vídeo y recursos) NO se lee desde el cliente.
-- Lo sirve la edge function `boveda-library` con service role y solo para lo
-- comprado. El cliente solo lee: productos (precios de la carta), sus propios
-- accesos/alumno y su progreso (que también escribe).
-- ============================================================================

-- ── Catálogo ────────────────────────────────────────────────────────────────

-- Un producto = un curso del aula (salvo el OTO, que desbloquea '*').
CREATE TABLE public.boveda_products (
  slug          TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  kind          TEXT NOT NULL CHECK (kind IN ('front', 'bump', 'oto', 'downsell', 'addon')),
  price_cents   INTEGER NOT NULL CHECK (price_cents >= 0),
  -- Productos que desbloquea. '{*}' = todos (OTO). Por defecto, él mismo.
  unlocks       TEXT[] NOT NULL DEFAULT '{}',
  pitch         TEXT,
  description   TEXT,
  sort          INTEGER NOT NULL DEFAULT 0,
  active        BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Secciones del panel lateral de cada curso.
CREATE TABLE public.boveda_sections (
  slug          TEXT PRIMARY KEY,
  product_slug  TEXT NOT NULL REFERENCES public.boveda_products(slug) ON UPDATE CASCADE ON DELETE CASCADE,
  title         TEXT NOT NULL,
  subtitle      TEXT,
  testimonial   TEXT,               -- nombre en successCases (src/data/roadmap.ts)
  exclusive     BOOLEAN NOT NULL DEFAULT false,
  sort          INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX boveda_sections_product_idx ON public.boveda_sections(product_slug, sort);

CREATE TABLE public.boveda_lessons (
  id            TEXT PRIMARY KEY,
  section_slug  TEXT NOT NULL REFERENCES public.boveda_sections(slug) ON UPDATE CASCADE ON DELETE CASCADE,
  title         TEXT NOT NULL,
  description   TEXT,
  video_url     TEXT,               -- media library de GHL; NULL = clase en camino
  sort          INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX boveda_lessons_section_idx ON public.boveda_lessons(section_slug, sort);

-- Recursos de una sección: descargables y GPTs.
CREATE TABLE public.boveda_resources (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_slug  TEXT NOT NULL REFERENCES public.boveda_sections(slug) ON UPDATE CASCADE ON DELETE CASCADE,
  kind          TEXT NOT NULL CHECK (kind IN ('pdf', 'plantilla', 'swipe', 'gpt')),
  title         TEXT NOT NULL,
  description   TEXT,
  url           TEXT NOT NULL,
  icon          TEXT,
  sort          INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX boveda_resources_section_idx ON public.boveda_resources(section_slug, sort);

-- ── Alumnos, pedidos y accesos ──────────────────────────────────────────────

CREATE TABLE public.boveda_members (
  user_id                 UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email                   TEXT NOT NULL UNIQUE,
  founder                 BOOLEAN NOT NULL DEFAULT false,   -- comunidad original (Ascendidos)
  stripe_customer_id      TEXT,
  stripe_payment_method   TEXT,                             -- para cobros 1-click (OTO / desbloqueos)
  ghl_contact_id          TEXT,
  last_access_request_at  TIMESTAMPTZ,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.boveda_orders (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind                    TEXT NOT NULL CHECK (kind IN ('checkout', 'oto', 'downsell', 'unlock', 'manual')),
  email                   TEXT NOT NULL,
  user_id                 UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  items                   TEXT[] NOT NULL,
  amount_cents            INTEGER NOT NULL,
  currency                TEXT NOT NULL DEFAULT 'eur',
  status                  TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'refunded', 'failed')),
  stripe_session_id       TEXT UNIQUE,         -- checkout inicial / unlock por Checkout
  stripe_payment_intent   TEXT UNIQUE,         -- cobros off-session (OTO, downsell, unlock)
  parent_order_id         UUID REFERENCES public.boveda_orders(id) ON DELETE SET NULL,
  utm                     JSONB NOT NULL DEFAULT '{}'::jsonb,
  meta_event_id           TEXT,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX boveda_orders_user_idx ON public.boveda_orders(user_id, created_at DESC);
CREATE INDEX boveda_orders_email_idx ON public.boveda_orders(lower(email));

CREATE TABLE public.boveda_entitlements (
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_slug  TEXT NOT NULL REFERENCES public.boveda_products(slug) ON UPDATE CASCADE,
  order_id      UUID REFERENCES public.boveda_orders(id) ON DELETE SET NULL,
  source        TEXT NOT NULL DEFAULT 'purchase' CHECK (source IN ('purchase', 'founder', 'manual')),
  granted_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_slug)
);

CREATE TABLE public.boveda_progress (
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id   TEXT NOT NULL REFERENCES public.boveda_lessons(id) ON UPDATE CASCADE ON DELETE CASCADE,
  seconds     NUMERIC NOT NULL DEFAULT 0,
  duration    NUMERIC NOT NULL DEFAULT 0,
  completed   BOOLEAN NOT NULL DEFAULT false,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);

-- ── RLS ─────────────────────────────────────────────────────────────────────

ALTER TABLE public.boveda_products     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.boveda_sections     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.boveda_lessons      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.boveda_resources    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.boveda_members      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.boveda_orders       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.boveda_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.boveda_progress     ENABLE ROW LEVEL SECURITY;

-- Admin: todo
CREATE POLICY "Admins manage boveda_products"     ON public.boveda_products     FOR ALL USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins manage boveda_sections"     ON public.boveda_sections     FOR ALL USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins manage boveda_lessons"      ON public.boveda_lessons      FOR ALL USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins manage boveda_resources"    ON public.boveda_resources    FOR ALL USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins manage boveda_members"      ON public.boveda_members      FOR ALL USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins manage boveda_orders"       ON public.boveda_orders       FOR ALL USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins manage boveda_entitlements" ON public.boveda_entitlements FOR ALL USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins manage boveda_progress"     ON public.boveda_progress     FOR ALL USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Público: solo los productos activos (la carta necesita nombres y precios)
CREATE POLICY "Anyone reads active boveda_products" ON public.boveda_products FOR SELECT USING (active);

-- Alumno: lo suyo
CREATE POLICY "Members read own member row"   ON public.boveda_members      FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Members read own entitlements" ON public.boveda_entitlements FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Members read own orders"       ON public.boveda_orders       FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Members read own progress"     ON public.boveda_progress     FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Members insert own progress"   ON public.boveda_progress     FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Members update own progress"   ON public.boveda_progress     FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── Helpers (solo service role) ─────────────────────────────────────────────

-- Busca un usuario de Auth por email (la API admin no tiene getUserByEmail).
CREATE OR REPLACE FUNCTION public.boveda_user_id_by_email(p_email TEXT)
RETURNS UUID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT id FROM auth.users WHERE lower(email) = lower(p_email) LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.boveda_user_id_by_email(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.boveda_user_id_by_email(TEXT) TO service_role;

-- ── Seed del catálogo (mismo contenido que el prototipo src/data/boveda-mock.ts) ──

INSERT INTO public.boveda_products (slug, name, kind, price_cents, unlocks, pitch, description, sort) VALUES
  ('cobra-x10',       'Cobra x10',                                   'front',    2700, '{cobra-x10}',   'La oferta + el avatar',                 'La oferta que te deja cobrar diez veces más por el mismo servicio, y a quién vendérsela.', 1),
  ('anuncios',        'Kit completo de anuncios',                    'bump',     2700, '{anuncios}',    'Ads, campaña y cualificación',          'Del anuncio que vende tu servicio a la campaña que filtra a los que pagan.', 2),
  ('llamadas',        'Masterclass de llamadas de venta',            'bump',     2700, '{llamadas}',    'Cierra sin perseguir a nadie',          'Cómo cerrar sin sonar a vendedor de seguros.', 3),
  ('landing-vsl',     'Landing + VSL',                               'bump',     2700, '{landing-vsl}', 'La página y el vídeo que venden por ti', 'La página y el vídeo que venden por ti mientras duermes.', 4),
  ('embudo-70k',      'El embudo de los 70.000€',                    'downsell', 2700, '{embudo-70k}',  'El embudo completo con todos sus assets', 'Cómo vendí 20 rebrandings sin enseñar ni un solo portfolio. Carta, landing, VSL y anuncios.', 5),
  ('mentorias',       'Archivo de mentorías',                        'addon',    4700, '{mentorias}',   'Las mentorías grabadas, por tema',      'Las mentorías del Círculo grabadas y troceadas por tema. Gente real resolviendo su oferta, sus anuncios y sus llamadas en directo.', 6),
  ('boveda-completa', 'Bóveda completa + El embudo de los 70.000€', 'oto',      6700, '{*}',           'Todo lo que te falta + el embudo + el archivo de mentorías', NULL, 7)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.boveda_sections (slug, product_slug, title, subtitle, testimonial, exclusive, sort) VALUES
  ('cobra-x10',   'cobra-x10',   'Cobra x10',                        'La oferta que te deja cobrar diez veces más por el mismo servicio', 'Nico',    false, 1),
  ('avatar',      'cobra-x10',   'Avatar de cliente',                'A quién le vendes, qué le quita el sueño y cuánto puede pagar',     'Ariadna', false, 2),
  ('anuncios',    'anuncios',    'Kit completo de anuncios',         'Del anuncio que vende tu servicio a la campaña que filtra a los que pagan', 'Carlos', false, 1),
  ('llamadas',    'llamadas',    'Masterclass de llamadas de venta', 'Cómo cerrar sin sonar a vendedor de seguros',                       'Cris',    false, 1),
  ('landing-vsl', 'landing-vsl', 'Landing + VSL',                    'La página y el vídeo que venden por ti mientras duermes',           'Felipe',  false, 1),
  ('embudo-70k',  'embudo-70k',  'El embudo de los 70.000€',         'Cómo vendí 20 rebrandings sin enseñar ni un solo portfolio',        'Bruno',   true,  1),
  ('mentorias',   'mentorias',   'Archivo de mentorías',             'Las mentorías grabadas del Círculo, troceadas por tema',            'Dani',    true,  1)
ON CONFLICT (slug) DO NOTHING;

-- Vídeos: placeholders de La Senda hasta que se suban las clases de Skool.
INSERT INTO public.boveda_lessons (id, section_slug, title, video_url, sort) VALUES
  ('cobra-1',    'cobra-x10',   'Cobra x10: la oferta',                     'https://storage.googleapis.com/msgsndr/83pruKn109rLBViefs9A/media/68a5a72e44d0ded5ced1e47e.mp4', 1),
  ('avatar-1',   'avatar',      'Tu cliente ideal',                         'https://storage.googleapis.com/msgsndr/83pruKn109rLBViefs9A/media/68a61c61440c5b7ed66facfc.mp4', 1),
  ('anuncios-1', 'anuncios',    'Cómo escribir ads que vendan tu servicio', 'https://storage.googleapis.com/msgsndr/83pruKn109rLBViefs9A/media/68a61c742e6d103270ef1685.mp4', 1),
  ('anuncios-2', 'anuncios',    'Cómo crear tu campaña',                    'https://storage.googleapis.com/msgsndr/83pruKn109rLBViefs9A/media/68a61c742e6d103270ef1685.mp4', 2),
  ('anuncios-3', 'anuncios',    'Cualificación',                            'https://storage.googleapis.com/msgsndr/83pruKn109rLBViefs9A/media/68a61c6ba7a35b20bc919233.mp4', 3),
  ('llamadas-1', 'llamadas',    'Masterclass: llamadas de venta',           'https://storage.googleapis.com/msgsndr/83pruKn109rLBViefs9A/media/68af36e8123b93670b1fc364.mp4', 1),
  ('landing-1',  'landing-vsl', 'Tu landing page',                          NULL, 1),
  ('vsl-1',      'landing-vsl', 'Tu VSL',                                   NULL, 2),
  ('embudo-1',   'embudo-70k',  'El embudo completo, de principio a fin',   NULL, 1),
  ('mentoria-1', 'mentorias',   'Hot seat: subir precios sin perder clientes', NULL, 1),
  ('mentoria-2', 'mentorias',   'Hot seat: revisión de anuncios en directo',   NULL, 2),
  ('mentoria-3', 'mentorias',   'Hot seat: la llamada que se escapó',          NULL, 3)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.boveda_resources (section_slug, kind, title, description, url, icon, sort) VALUES
  ('cobra-x10', 'plantilla', 'Plantilla de oferta x10', NULL, '#', NULL, 1),
  ('cobra-x10', 'gpt', 'Asistente de Oferta', 'Diseña tu oferta x10 paso a paso', 'https://chatgpt.com/g/g-6809dc1e5108819194b0bccf15a275e8-001-ofertas', '🤖', 2),
  ('avatar', 'plantilla', 'Hoja de avatar', NULL, '#', NULL, 1),
  ('avatar', 'gpt', 'Asistente de Avatar', 'Saca a tu cliente ideal de la cabeza al papel', 'https://chatgpt.com/g/g-6809dd7ea5e88191ad371f04685a8f6f-002-avatar', '🪞', 2),
  ('anuncios', 'swipe', 'Swipe de anuncios que funcionan', NULL, '#', NULL, 1),
  ('anuncios', 'pdf', 'Checklist de campaña', NULL, '#', NULL, 2),
  ('anuncios', 'gpt', 'Anuncios Express', 'Escribe anuncios que vendan tu servicio', 'https://chatgpt.com/g/g-68972dce4d6081919017a23b9a1984df-anuncios-express-el-circulo', '📣', 3),
  ('anuncios', 'gpt', 'Formularios Express', 'Preguntas que filtran a la peña que no puede pagarte', 'https://chatgpt.com/g/g-68972fc1d97081918fe2af2820a000bb-formularios-express-el-circulo', '🧲', 4),
  ('llamadas', 'plantilla', 'Guion de llamada', NULL, '#', NULL, 1),
  ('llamadas', 'gpt', 'Guiones de Venta', 'Tu guion de llamada adaptado a tu servicio', 'https://chatgpt.com/g/g-6899f7887c648191925f790ccceb8299-guiones-de-venta-el-circulo', '📞', 2),
  ('llamadas', 'gpt', 'Cliente del Círculo', 'Practica la llamada con un cliente difícil', 'https://chatgpt.com/g/g-68a4634fe12c81918e514fb812f40fa8-cliente-del-circulo', '🎭', 3),
  ('landing-vsl', 'plantilla', 'Estructura de VSL', NULL, '#', NULL, 1),
  ('embudo-70k', 'swipe', 'Carta de ventas del rebranding', NULL, '#', NULL, 1),
  ('embudo-70k', 'swipe', 'Landing del rebranding', NULL, '#', NULL, 2),
  ('embudo-70k', 'swipe', 'Guion del VSL', NULL, '#', NULL, 3),
  ('embudo-70k', 'swipe', 'Anuncios que usé', NULL, '#', NULL, 4);

-- Línea directa del acceso fundador (WhatsApp). TODO: número real.
INSERT INTO public.app_settings (key, value)
VALUES ('boveda_founder_line', '{"whatsapp": "", "message": "Hola Mikel, soy fundador de la Bóveda y quería preguntarte una cosa:"}'::jsonb)
ON CONFLICT (key) DO NOTHING;
