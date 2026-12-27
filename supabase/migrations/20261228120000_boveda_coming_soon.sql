-- La Bóveda: "Próximamente" por producto y por sección.
-- Lo marcado no se puede cobrar (lo comprueban las edge functions) y su contenido no se sirve.
-- Lanzamiento mínimo: solo a la venta Cobra x10 (clase de la oferta + su GPT).

ALTER TABLE public.boveda_products ADD COLUMN coming_soon BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.boveda_sections ADD COLUMN coming_soon BOOLEAN NOT NULL DEFAULT false;

UPDATE public.boveda_products SET coming_soon = true
WHERE slug IN ('anuncios', 'llamadas', 'landing-vsl', 'embudo-70k', 'mentorias');

-- Avatar es una sección de Cobra x10: quien ya compró la recibe cuando salga.
UPDATE public.boveda_sections SET coming_soon = true WHERE slug = 'avatar';

UPDATE public.boveda_products
SET pitch = 'La clase de la oferta x10',
    description = 'La oferta que te deja cobrar diez veces más por el mismo servicio.',
    updated_at = now()
WHERE slug = 'cobra-x10';

-- Repetía el vídeo de "Cómo crear tu campaña". Solo si sigue el provisional.
UPDATE public.boveda_lessons SET video_url = NULL
WHERE id = 'anuncios-1' AND video_url LIKE '%/68a61c742e6d103270ef1685.mp4';

-- La carta necesita saber qué secciones están en camino. Aquí no hay URLs, solo títulos.
CREATE POLICY "Anyone reads boveda_sections" ON public.boveda_sections FOR SELECT USING (true);
