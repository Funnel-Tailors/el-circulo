// Carta de / en modo LOW TICKET (Cobra x10, 27€).
//
// Default = la carta de producción (app_settings.carta_blocks, editada el
// 24/09/2026) con el ajuste mínimo de las frases que hablaban del vídeo gratis
// por email. Editable aparte desde /admin/carta → "Low ticket"; se guarda en
// app_settings.carta_blocks_low_ticket y no toca la versión del lead magnet.
//
// En este modo los bloques `form` no son formularios de email:
//   · el de `carta_final` es el checkout completo (email + bumps)
//   · los demás son botones que bajan a ese checkout
import type { CartaBlock } from "@/config/carta";
import { BOVEDA_LIVE } from "@/hooks/useBoveda";

export const CARTA_LOW_TICKET_KEY = "carta_blocks_low_ticket";

/** `form` que hace de checkout completo (el resto son botones que bajan hasta él). */
export const CHECKOUT_FORM_SOURCE = "carta_final";

export type CartaMode = "low_ticket" | "lead_magnet";

/**
 * low_ticket con el backend de la Bóveda encendido (VITE_BOVEDA_LIVE=1) o en local;
 * en producción sin backend se queda el lead magnet, para no publicar un checkout falso.
 * `?modo=lead` / `?modo=low` lo fuerza (para revisar las dos).
 */
export const cartaMode = (): CartaMode => {
  try {
    const forced = new URLSearchParams(window.location.search).get("modo");
    if (forced === "lead") return "lead_magnet";
    if (forced === "low") return "low_ticket";
  } catch {
    /* ignore */
  }
  return BOVEDA_LIVE || import.meta.env.DEV ? "low_ticket" : "lead_magnet";
};

export const CARTA_LOW_TICKET_DEFAULT_BLOCKS: CartaBlock[] = [
  {"id": "a62637b7-c5a9-4260-a6da-e0c61ade7b95", "text": "~La forma más fácil de pasar de cobrar~ 300 *(míseros)* euros ~por tu servicio~ a cobrar 5.000", "type": "heading"},
  {"id": "lt-chat-cristobal", "type": "chat", "name": "Cristobal Martinez Cermeño", "time": "7:19pm", "text": "Señoooor le he dado la vuelta al cliente de la clínica, me acaba de pagar 5k", "image": "/testimonials/cristobal-5k-clinica.png"},
  {"id": "lt-subhead", "text": "siendo el mismo malito que eres ahora - sólo pareciendo que sabes lo que haces:", "type": "p"},
  {"id": "71de51b6-a5b3-466c-b210-0533b8995e06", "text": "Y como utilizarlo para convertirte *en la opción evidente:*", "type": "p"},
  {"id": "76d809aa-a373-4815-ae7d-0d5c66a4553e", "text": "35 minutos que podrían cambiar como vendes lo que haces para siempre y te harán entender por qué todo el mundo te regatea ahora mismo (y no es por tu portfolio, bro)", "type": "p"},
  {"id": "2dc59fd1-9222-4bae-88c4-77b168ab821e", "type": "form", "source": "carta_namberuan"},
  {"id": "714c5f5c-ab0e-4ad9-b3c8-95006c4d9c1b", "text": "No te parece *injusto*?", "type": "p"},
  {"id": "1b95aade-fcd6-4cea-bdf3-6d97aaedbd36", "text": "Quiero decir.", "type": "p"},
  {"id": "d69be294-fd0d-4d8e-9b54-a5dc9b0d83c5", "text": "Eres __un soplo de calidad en un sector mediocre__ lleno de servicios basura", "type": "p"},
  {"id": "9730e00a-4716-4115-b482-966b22df4006", "text": "Que el *“entrepreneur”* medio dice que vas a desaparecer por culpa de la IA.", "type": "p"},
  {"id": "dd539b02-d606-4787-ba3e-712c5a750e4a", "text": "Una __aguja de oro en un pajar__ en el que cada hebra se genera con chatgpt creando una *amalgama de mediocridad infumable*.", "type": "p"},
  {"id": "9bc89f0c-757d-4404-bb67-fec64bebd490", "text": "Digo.", "type": "p"},
  {"id": "8416fe89-c484-42df-86fe-a9f32f20e3bb", "text": "Y aún así __no paras de compararte__ con otra gente de tu sector que __firma los clientes que tu no consigues__ pese a ser *no-tan-buenos*, eh?", "type": "p"},
  {"id": "22d59129-c1c0-4f68-82f2-d3e0da73cd63", "text": "Por mucho que  __te plantees si has elegido la opción correcta a la que dedicarte__", "type": "p"},
  {"id": "6274aa61-b0d1-4e15-acc9-6adc0074556b", "text": "O te entren *arrebatos de hacer contenido*, o lo que sea que te haya dicho el gurú de turno para conseguir clientes.", "type": "p"},
  {"id": "e1c62d1b-9b1d-4b5f-9b3a-fb092075614c", "text": "Pero mañana suena el despertador y el mundo sigue girando y __tu agenda sigue vacía y tu cuenta temblando__.", "type": "p"},
  {"id": "a722a2a5-b201-4cfe-a266-113794584ab5", "text": "Todo mientras la fecha del trimestre o de la cuota de autónomos avanza *inexorable*.", "type": "p"},
  {"id": "839685d7-6735-4619-9ba2-7652e3503a90", "text": "*Jo-der.*", "type": "p"},
  {"id": "e5003ea8-3f06-48b4-9adb-149cc4a2c280", "text": "Puede que en algún momento hayas pensado cosas como que *la gente no paga*.", "type": "p"},
  {"id": "05bba2d8-21fb-4c98-9ff2-22c4f9f16e70", "text": "Que - *inserte sector aquí* - está fatal.", "type": "p"},
  {"id": "20a4ffde-9907-43b2-ae93-a700d59c524a", "text": "Que la gente a la que va bien tiene *mucha suerte* o *mucho privilegio* o está *enchufado por nosequién*.", "type": "p"},
  {"id": "16f8bb83-2069-4435-8ee7-682a4b746920", "text": "Pero si buscas a alguien que te de la razón…", "type": "p"},
  {"id": "33c7fee4-9350-4eaf-9259-4ae2b4ae6fac", "text": "__Aquí no es.__", "type": "p"},
  {"id": "e22a22b6-48bd-4bbf-aa01-fe501f625798", "text": "Ahora bien…", "type": "p"},
  {"id": "4d0e6990-b442-49c3-9d61-9276d8803eda", "text": "Si eres un poco más *espabilati con tomati* y has entendido que __debe haber “algo” que se te escapa__ para que haya agencias que se aprovechan del trabajo de pobres diablos (*como tú*))", "type": "p"},
  {"id": "394fb175-6d57-4754-a6a9-682144b6b3dd", "text": "“Algo” que hace que __cierran proyectos millonarios__ mientras se nutren del trabajo de gente buena pero irrelevante a la que le pagan *un 1% de lo que ganan*…", "type": "p"},
  {"id": "0379edec-033b-4b8c-aa09-01878afd45d2", "text": "“Algo” que hace que __clientes con pasta__ y con muy pocas ganas de darte chapas interminables por whatsapp __estén deseando trabajar contigo__. (*aunque no seas el más barato*)", "type": "p"},
  {"id": "2995c28d-7fbc-47bb-ae68-d1210874b310", "text": "“Algo” que sabe la gente que __cobra por adelantado__ sin tener que lidiar con retrasos ni *cincuentaporcientos* a la entrega del proyecto que se alarga más de lo que tenías previsto.", "type": "p"},
  {"id": "0d0b8de0-03a7-4df6-a5dc-0d2897e23568", "text": "“Algo”, *maifren*, que puedes aprender __por lo que te costaría comerte una smash burger de colorines__ si cumples dos condiciones que todo hijo de vecino podría:", "type": "p"},
  {"id": "df4e97dd-4d7d-4d57-8c93-26bc896e0f3f", "type": "list", "items": ["La primera, que encadenes las neuronas suficientes para prestar __35 minutos de atención__ a una clase que *no encontrarás en ningún otro sitio*", "La segunda, que __sueltes 27 euros aquí abajo__."]},
  {"id": "d-form1", "type": "form", "source": "carta_condiciones"},
  {"id": "3767feeb-f720-41c6-b7d6-5c29061b6d92", "text": "Y es que te voy a ser honesto, __ese algo funciona__.", "type": "p"},
  {"id": "22ea7c8a-b66c-4cf0-9444-fd8d8a248cd0", "text": "Funcionó para que Nico pasara de __cobrar 200€ por una web a cobrar los 4000__ que pide ahora (*cerrando varios proyectos cada mes*)", "type": "p"},
  {"id": "1b542753-e57e-4d9f-bd1f-b8fe5e3a7319", "text": "Funcionó también para que Diego, que venía *temeroso de cobrar 100 eurillos* por un video y encadenaba excusas, encadene proyectos ahora por los que __le pagan 4 cifras__ (*2.200€ por el último*)", "type": "p"},
  {"id": "466f9e89-9b1d-46ae-ab8a-50766cbe92a8", "text": "O para que Cris o Cynthia o un montón de gente entendiera cómo hacer que la gente __les pagara más de 3000 euros__ por lo que hacían.", "type": "p"},
  {"id": "f4dda40e-8fe1-403d-8661-780010817cd8", "text": "Pero esto no va de mi", "type": "p"},
  {"id": "16e53063-023b-4669-9d1b-714778bf7dd4", "text": "*No, no.*", "type": "p"},
  {"id": "bbaf7293-e6c0-48fe-a98b-63de5c2cb8ef", "text": "Va de __lo que hagas tú hoy__ para estar en la lista interminable de gente que ha conseguido __multiplicar sus precios__ y que puedes ver aquí abajo.", "type": "p"},
  {"id": "8f62b8c0-2d13-476b-ad42-48d6313d43cb", "text": "De lo que __llevas haciendo mal puede que años__ y que te mantiene *tieso como una rata atropellada hace dos semanas en la autovía*.", "type": "p"},
  {"id": "048ac56f-2bcc-45f0-87c5-a89adb8c0498", "text": "Cosas como:", "type": "p"},
  {"id": "cec11bde-d52c-4e00-9e3b-7071693251d4", "type": "list", "items": ["Decir *gracias por la oportunidad*.", "__Mandar propuestas y presupuestos__", "__Borrar el precio__ al final de esas propuestas y presupuestos *15 veces* hasta llegar a una cifra lo suficientemente baja como para asegurarte de que si te aceptan el proyecto, *es una putada*.", "Pensar que lo que quieres es dar __un servicio recurrente__ para asegurar (*pusi*)", "__Crear contenido__ (*que se te da fatal*) contando tres trucos para nosequé esperando que si se hace viral tu negocio cambie por completo (*jajajajaja*)", "Ser __el mejor en lo tuyo__ pero verte adelantado por gente más jóven que si que __entiende como tener un negocio__ te pase por la derecha como cuando *tu primillo chico te humilla a los videojuegos*."]},
  {"id": "073e1f69-ad46-45f9-be7b-7dccd8e37b23", "text": "*Sigo?*", "type": "p"},
  {"id": "05d15afd-e0b4-4800-a898-b9d9cfc89e4b", "type": "list", "items": ["Pensar que __actualizar la web o el portfolio__ es más importante que *salir a tocar puertas* de gente que podría pagarte __5 veces más__ de lo que has cobrado jamás por algo.", "Que tú lo que quieres es __crear un producto más accesible__ pensando que te lo va a comprar más gente y que si lo compran 20, 50 o 100 llegarás a un objetivo (*cuando no eres capaz de vender una unidad de NADA*)", "Que te tienes que __comprar un mejor equipo__ para desempeñar mejor una labor que *de momento no has sido capaz de que te pida nadie*."]},
  {"id": "5a169c3d-36e6-4d27-b92e-00a89ab3e7f5", "text": "__35 minutos__ para pegarle una paliza al fifa a tu primillo chico *aprendiendo por fin los botones que tienes que tocar para ganar*.", "type": "p"},
  {"id": "449a4818-e89e-45c6-8d96-b237c6444204", "text": "__Entrando aquí.__", "type": "strong"},
  {"id": "d-form2", "type": "form", "source": "carta_final"},
  {"id": "d-videos", "type": "videos"},
  {"id": "d-screens", "type": "screenshots"},
  {"id": "d-form3", "type": "form", "source": "carta_testimonios"},
];
