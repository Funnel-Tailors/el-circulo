/**
 * LessonPlayer — reproductor de clases de La Bóveda.
 *
 * - Controles propios (sin menú nativo): play, ±10s, barra, mute, fullscreen.
 * - Anti-descarga "suficiente": nodownload, sin PiP, sin menú contextual.
 * - Marca de agua con el email del alumno que cambia de posición.
 * - Retoma donde lo dejó y reporta progreso.
 * - `previewLimit` (segundos) para tráilers de módulos bloqueados.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Lock, Maximize, Minimize, Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface LessonPlayerProps {
  src: string | null;
  watermark?: string | null;
  startAt?: number;
  previewLimit?: number;
  autoPlay?: boolean;
  onProgress?: (seconds: number, duration: number) => void;
  onEnded?: () => void;
  onPreviewEnd?: () => void;
  className?: string;
}

const fmt = (t: number) => {
  if (!Number.isFinite(t)) return "0:00";
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
};

const WATERMARK_SPOTS = [
  { top: "8%", left: "6%" },
  { top: "12%", right: "8%" },
  { bottom: "22%", left: "10%" },
  { bottom: "26%", right: "6%" },
  { top: "45%", left: "35%" },
];

export const LessonPlayer = ({
  src,
  watermark,
  startAt = 0,
  previewLimit,
  autoPlay = false,
  onProgress,
  onEnded,
  onPreviewEnd,
  className,
}: LessonPlayerProps) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastReport = useRef(0);
  const hideTimer = useRef<number>();
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [spot, setSpot] = useState(0);
  const [previewEnded, setPreviewEnded] = useState(false);

  // Marca de agua que salta de sitio
  useEffect(() => {
    if (!watermark) return;
    const id = window.setInterval(() => setSpot((s) => (s + 1 + Math.floor(Math.random() * 3)) % WATERMARK_SPOTS.length), 9000);
    return () => window.clearInterval(id);
  }, [watermark]);

  useEffect(() => {
    const onFs = () => setFullscreen(document.fullscreenElement === wrapRef.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Al cambiar de clase, resetea el estado
  useEffect(() => {
    setPlaying(false);
    setTime(0);
    setDuration(0);
    setPreviewEnded(false);
  }, [src]);

  const bumpControls = useCallback(() => {
    setShowControls(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) setShowControls(false);
    }, 2600);
  }, []);

  const toggle = useCallback(() => {
    const v = videoRef.current;
    if (!v || previewEnded) return;
    if (v.paused) void v.play();
    else v.pause();
    bumpControls();
  }, [bumpControls, previewEnded]);

  const seekBy = (delta: number) => {
    const v = videoRef.current;
    if (!v) return;
    const max = previewLimit ? Math.min(previewLimit, v.duration || previewLimit) : v.duration;
    v.currentTime = Math.max(0, Math.min(max, v.currentTime + delta));
    bumpControls();
  };

  const seekTo = (e: React.PointerEvent<HTMLDivElement>) => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const max = previewLimit ? Math.min(previewLimit, v.duration) : v.duration;
    v.currentTime = ratio * max;
    bumpControls();
  };

  const toggleFullscreen = async () => {
    const el = wrapRef.current;
    const v = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      if (el.requestFullscreen) {
        await el.requestFullscreen();
        try {
          await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.("landscape");
        } catch {
          /* no soportado: se queda en vertical */
        }
      } else if (v?.webkitEnterFullscreen) {
        // iOS Safari: solo deja fullscreen nativo del <video>
        v.webkitEnterFullscreen();
      }
    } catch {
      /* ignore */
    }
  };

  if (!src) {
    return (
      <div className={cn("relative aspect-video w-full overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.02]", className)}>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">
          <Play className="h-7 w-7 text-foreground/20" />
          <p className="font-display text-xs font-black uppercase tracking-[0.18em] text-foreground/35">Clase en camino</p>
        </div>
      </div>
    );
  }

  const max = previewLimit && duration ? Math.min(previewLimit, duration) : duration;
  const pct = max ? (time / max) * 100 : 0;

  return (
    <div
      ref={wrapRef}
      className={cn(
        "group relative w-full select-none overflow-hidden bg-black",
        fullscreen ? "flex h-full items-center" : "aspect-video rounded-xl border border-white/[0.08]",
        className,
      )}
      onContextMenu={(e) => e.preventDefault()}
      onPointerMove={bumpControls}
    >
      <video
        ref={videoRef}
        src={src}
        className="h-full w-full object-contain"
        playsInline
        preload="metadata"
        autoPlay={autoPlay}
        muted={muted}
        controls={false}
        controlsList="nodownload noplaybackrate noremoteplayback"
        disablePictureInPicture
        disableRemotePlayback
        onClick={toggle}
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          setDuration(v.duration);
          if (startAt > 0 && startAt < v.duration - 5) v.currentTime = startAt;
        }}
        onPlay={() => {
          setPlaying(true);
          bumpControls();
        }}
        onPause={() => {
          setPlaying(false);
          setShowControls(true);
        }}
        onWaiting={() => setLoading(true)}
        onPlaying={() => setLoading(false)}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          setTime(v.currentTime);
          if (previewLimit && v.currentTime >= previewLimit) {
            v.pause();
            setPreviewEnded(true);
            onPreviewEnd?.();
            return;
          }
          if (onProgress && Math.abs(v.currentTime - lastReport.current) > 5) {
            lastReport.current = v.currentTime;
            onProgress(v.currentTime, v.duration);
          }
        }}
        onEnded={(e) => {
          onProgress?.(e.currentTarget.duration, e.currentTarget.duration);
          onEnded?.();
        }}
      />

      {/* Marca de agua */}
      {watermark && (
        <span
          aria-hidden
          className="pointer-events-none absolute z-10 font-mono text-[10px] text-white/[0.22] transition-all duration-[1500ms] sm:text-xs"
          style={WATERMARK_SPOTS[spot]}
        >
          {watermark}
        </span>
      )}

      {/* Play grande */}
      {!playing && !previewEnded && (
        <button
          type="button"
          onClick={toggle}
          aria-label="Reproducir"
          className="absolute inset-0 z-20 flex items-center justify-center bg-black/30"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/25 bg-white/10 backdrop-blur-md transition-transform hover:scale-105 shadow-[0_0_40px_rgba(255,255,255,0.15)]">
            <Play className="ml-1 h-7 w-7 fill-white text-white" />
          </span>
        </button>
      )}

      {loading && playing && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-white/70" />
        </div>
      )}

      {/* Fin del tráiler */}
      {previewEnded && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-black/80 backdrop-blur-sm text-center px-6">
          <Lock className="h-6 w-6 text-white/70" />
          <p className="font-display text-sm font-black uppercase tracking-[-0.01em] text-white">Hasta aquí el adelanto</p>
          <p className="text-xs text-white/55">Desbloquéalo para ver la clase entera</p>
        </div>
      )}

      {/* Controles */}
      <div
        className={cn(
          "absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/50 to-transparent px-3 pb-2.5 pt-10 transition-opacity duration-300",
          showControls || !playing ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        <div className="group/bar relative mb-2.5 h-4 cursor-pointer touch-none" onPointerDown={seekTo}>
          <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/15" />
          <div
            className="absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.6)]"
            style={{ width: `${pct}%` }}
          />
          <div
            className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.8)]"
            style={{ left: `${pct}%` }}
          />
        </div>
        <div className="flex items-center gap-1 text-white">
          <CtrlButton label={playing ? "Pausa" : "Reproducir"} onClick={toggle}>
            {playing ? <Pause className="h-4 w-4 fill-white" /> : <Play className="h-4 w-4 fill-white" />}
          </CtrlButton>
          <CtrlButton label="Atrás 10 segundos" onClick={() => seekBy(-10)}>
            <RotateCcw className="h-4 w-4" />
          </CtrlButton>
          <CtrlButton label="Adelante 10 segundos" onClick={() => seekBy(10)}>
            <RotateCw className="h-4 w-4" />
          </CtrlButton>
          <span className="ml-1 font-mono text-[11px] tabular-nums text-white/70">
            {fmt(time)} / {fmt(max)}
          </span>
          <div className="ml-auto flex items-center gap-1">
            <CtrlButton label={muted ? "Activar sonido" : "Silenciar"} onClick={() => setMuted((m) => !m)}>
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </CtrlButton>
            <CtrlButton label="Pantalla completa" onClick={toggleFullscreen}>
              {fullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
            </CtrlButton>
          </div>
        </div>
      </div>
    </div>
  );
};

const CtrlButton = ({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) => (
  <button
    type="button"
    aria-label={label}
    onClick={onClick}
    className="flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-white/10 active:bg-white/15"
  >
    {children}
  </button>
);

export default LessonPlayer;
