/** Filas de recursos descargables y GPTs de un módulo. */
import { Bot, Clock, Download, ExternalLink, FileText } from "lucide-react";
import { SpotlightCard } from "@/components/premium";
import { resourceReady, type BovedaGpt, type BovedaResource } from "@/data/boveda-mock";

const KIND_LABEL: Record<BovedaResource["kind"], string> = { pdf: "PDF", plantilla: "Plantilla", swipe: "Swipe" };

/** Recurso todavía sin subir: se enseña, pero sin enlace. */
const SoonRow = ({ title }: { title: string }) => (
  <div className="flex items-center gap-3 rounded-xl border border-dashed border-white/10 p-3.5">
    <Clock className="h-4 w-4 shrink-0 text-foreground/30" />
    <p className="min-w-0 flex-1 truncate text-sm text-foreground/45">{title}</p>
    <span className="shrink-0 text-[11px] text-foreground/40">Próximamente</span>
  </div>
);

export const ResourceRow = ({ resource }: { resource: BovedaResource }) => !resourceReady(resource) ? <SoonRow title={resource.title} /> : (
  <a href={resource.url} target="_blank" rel="noopener noreferrer" className="group block">
    <SpotlightCard padded={false} className="p-3.5">
      <div className="flex items-center gap-3">
      <div className="rounded-lg border border-white/10 bg-white/[0.04] p-2">
        <FileText className="h-4 w-4 text-foreground/60" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground/85 group-hover:text-foreground">{resource.title}</p>
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-foreground/35">{KIND_LABEL[resource.kind]}</p>
      </div>
      <Download className="h-4 w-4 shrink-0 text-foreground/30 group-hover:text-foreground/60" />
      </div>
    </SpotlightCard>
  </a>
);

export const GptRow = ({ gpt }: { gpt: BovedaGpt }) => !resourceReady(gpt) ? <SoonRow title={gpt.name} /> : (
  <a href={gpt.url} target="_blank" rel="noopener noreferrer" className="group block">
    <SpotlightCard padded={false} className="p-3.5">
      <div className="flex items-center gap-3">
      <div className="rounded-lg border border-white/10 bg-white/[0.04] p-1.5 text-base leading-none">{gpt.icon || <Bot className="h-4 w-4" />}</div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground/85 group-hover:text-foreground">{gpt.name}</p>
        <p className="truncate text-xs text-foreground/40">{gpt.description}</p>
      </div>
      <ExternalLink className="h-4 w-4 shrink-0 text-foreground/30 group-hover:text-foreground/60" />
      </div>
    </SpotlightCard>
  </a>
);
