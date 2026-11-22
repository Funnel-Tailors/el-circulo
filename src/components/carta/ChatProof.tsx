/**
 * Mensaje de un alumno (bloque `chat` de la carta). Con `image` se muestra el
 * pantallazo real; sin ella, se recrea en código (nombre, hora y texto).
 */
export const ChatProof = ({ name, time, text, image }: { name: string; time?: string; text: string; image?: string }) =>
  image ? (
    <img
      src={image}
      alt={`${name}: ${text}`}
      className="w-full rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.45)]"
      loading="eager"
      decoding="async"
    />
  ) : (
  <figure className="rounded-2xl border border-white/10 bg-[#2f2f2f] px-4 py-3 shadow-[0_8px_30px_rgba(0,0,0,0.45)] sm:px-5 sm:py-4">
    <figcaption className="flex items-baseline justify-between gap-3">
      <span className="font-semibold text-[#e6e6e6]">{name}</span>
      {time && <span className="shrink-0 text-sm text-[#9a9a9a]">{time}</span>}
    </figcaption>
    <blockquote className="mt-1 text-[17px] leading-snug text-[#dcdcdc]">{text}</blockquote>
  </figure>
);
