/**
 * Carta de ventas low ticket /cobra-x10 (Fase 1: estructura).
 *
 * Reutiliza el marcado de la carta de / (__subrayado__, *itálica*) y sus tipos
 * de bloque, y añade los propios del low ticket. Los `slot` son huecos de copy
 * que Mikel escribe en la Fase 2 (se ven como cajas punteadas).
 * Más adelante se guardará en app_settings.cobra_carta_blocks, editable desde admin.
 */
import type { CartaBlock } from "@/config/carta";

export type CobraBlock =
  | CartaBlock
  | { id: string; type: "slot"; title: string; note: string }
  | { id: string; type: "case"; name: string }
  | { id: string; type: "stack" }
  /** Tanda de pantallazos (sin `count` = todos desde `from`) */
  | { id: string; type: "shots"; from: number; count?: number }
  | { id: string; type: "checkout" };

export const COBRA_CARTA_SETTINGS_KEY = "cobra_carta_blocks";

const slot = (id: string, title: string, note: string): CobraBlock => ({ id, type: "slot", title, note });

export const COBRA_DEFAULT_BLOCKS: CobraBlock[] = [
  { id: "h1", type: "heading", text: "Cobra *diez veces más* por el mismo servicio" },
  slot("s-lead", "Apertura", "El gancho de las primeras líneas. Quién eres tú (el lector), qué te pasa con los precios y por qué esta carta es para ti y no para el que vende plantillas a 5€."),
  slot("s-70k", "La historia de los 70.000€", "Cómo vendiste 20 rebrandings sin enseñar ni un solo portfolio. Cifras reales, el antes y el después, el momento en que lo viste claro."),
  slot("s-problema", "El problema", "Competir por precio, depender del boca a boca, las propuestas y presupuestos, borrar el precio quince veces. Por qué no es culpa del sector."),
  slot("s-mecanismo", "El mecanismo: la oferta x10", "Qué cambia cuando dejas de vender horas o entregables y empiezas a vender un resultado. La idea central de la clase, sin regalarla entera."),
  slot("s-nicho", "\"Esto en mi sector no funciona\"", "Objeción de nicho. Diseñadores, filmmakers, agencias, arch-viz: casos de sectores distintos que dicen lo mismo."),
  slot("s-incluye", "Qué te llevas", "Presentación de lo que hay dentro, con tu voz. Debajo se pinta automáticamente la lista de lo incluido."),
  { id: "stack", type: "stack" },
  slot("s-precio", "Por qué 27€", "El ancla: lo que cuesta un proyecto mal cobrado frente a lo que cuesta esto. Por qué es tan barato (y por qué no es una trampa)."),
  slot("s-garantia", "Garantía", "Decidir los términos (p.ej. 14 o 30 días, devolución sin preguntas) y contarlo con tu voz."),
  { id: "checkout", type: "checkout" },
  slot("s-pd", "P.D.", "El remate para el que ha bajado directo al final sin leer."),
  // Testimonios todos juntos, como en el resto de páginas (vídeos + muro de pantallazos)
  { id: "videos", type: "videos" },
  { id: "screenshots", type: "screenshots" },
  { id: "checkout-final", type: "checkout" },
];
