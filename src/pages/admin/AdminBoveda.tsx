/**
 * /admin/boveda — panel del low ticket.
 * Resumen (ventas y take rates) · Pedidos · Alumnos (dar acceso, fundadores, enlace) · Catálogo (precios, clases, recursos).
 * Leer/editar tablas va directo con la RLS de admin; crear alumnos y firmar enlaces va por la función `boveda-admin`.
 */
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Crown, Loader2, Plus, RefreshCw, Save, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";

// Las tablas boveda_* no están en los tipos generados
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

interface Product { slug: string; name: string; kind: string; price_cents: number; unlocks: string[]; pitch: string | null; description: string | null; sort: number; active: boolean; coming_soon: boolean }
interface Section { slug: string; product_slug: string; title: string; subtitle: string | null; sort: number; coming_soon: boolean }
interface Lesson { id: string; section_slug: string; title: string; description: string | null; video_url: string | null; sort: number }
interface Resource { id: string; section_slug: string; kind: string; title: string; url: string; sort: number }
interface Order { id: string; kind: string; email: string; items: string[]; amount_cents: number; status: string; parent_order_id: string | null; created_at: string; utm: Record<string, string> }
interface Member { user_id: string; email: string; founder: boolean; created_at: string; stripe_payment_method: string | null; ghl_contact_id: string | null }
interface Entitlement { user_id: string; product_slug: string; source: string }

const eur = (cents: number) => `${(cents / 100).toLocaleString("es-ES", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}€`;
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");
const fecha = (iso: string) => new Date(iso).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

async function adminCall<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("boveda-admin", { body });
  if (error) {
    let msg = error.message;
    try { msg = (await (error as { context?: Response }).context?.json())?.error ?? msg; } catch { /* sin cuerpo */ }
    throw new Error(msg);
  }
  return data as T;
}

function useBovedaAdmin() {
  return useQuery({
    queryKey: ["admin-boveda"],
    queryFn: async () => {
      const [p, s, l, r, o, m, e] = await Promise.all([
        db.from("boveda_products").select("*").order("sort"),
        db.from("boveda_sections").select("*").order("sort"),
        db.from("boveda_lessons").select("*").order("sort"),
        db.from("boveda_resources").select("*").order("sort"),
        db.from("boveda_orders").select("*").order("created_at", { ascending: false }).limit(1000),
        db.from("boveda_members").select("*").order("created_at", { ascending: false }),
        db.from("boveda_entitlements").select("user_id,product_slug,source"),
      ]);
      const err = [p, s, l, r, o, m, e].find((x) => x.error)?.error;
      if (err) throw err;
      return {
        products: p.data as Product[],
        sections: s.data as Section[],
        lessons: l.data as Lesson[],
        resources: r.data as Resource[],
        orders: o.data as Order[],
        members: m.data as Member[],
        entitlements: e.data as Entitlement[],
      };
    },
  });
}

type Data = NonNullable<ReturnType<typeof useBovedaAdmin>["data"]>;

export default function AdminBoveda() {
  const q = useBovedaAdmin();
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">La Bóveda</h1>
          <p className="text-sm text-muted-foreground">Cobra x10 + bumps + OTO. Ventas, alumnos y contenido.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => q.refetch()} disabled={q.isFetching}>
          <RefreshCw className={`mr-2 h-4 w-4 ${q.isFetching ? "animate-spin" : ""}`} /> Actualizar
        </Button>
      </div>

      {q.isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : q.error ? (
        <p className="text-sm text-destructive">{String((q.error as Error).message)}</p>
      ) : q.data ? (
        <Tabs defaultValue="resumen">
          <TabsList>
            <TabsTrigger value="resumen">Resumen</TabsTrigger>
            <TabsTrigger value="pedidos">Pedidos</TabsTrigger>
            <TabsTrigger value="alumnos">Alumnos</TabsTrigger>
            <TabsTrigger value="catalogo">Catálogo</TabsTrigger>
          </TabsList>
          <TabsContent value="resumen"><Resumen data={q.data} /></TabsContent>
          <TabsContent value="pedidos"><Pedidos data={q.data} /></TabsContent>
          <TabsContent value="alumnos"><Alumnos data={q.data} /></TabsContent>
          <TabsContent value="catalogo"><Catalogo data={q.data} /></TabsContent>
        </Tabs>
      ) : null}
    </div>
  );
}

// ── Resumen ─────────────────────────────────────────────────────────────────

function Kpi({ title, value, hint }: { title: string; value: string | number; hint?: string }) {
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle></CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

function Resumen({ data }: { data: Data }) {
  const s = useMemo(() => {
    const paid = data.orders.filter((o) => o.status === "paid" && o.kind !== "manual");
    const checkouts = paid.filter((o) => o.kind === "checkout");
    const revenue = paid.reduce((t, o) => t + o.amount_cents, 0);
    const refunded = data.orders.filter((o) => o.status === "refunded");
    const bumps = data.products.filter((p) => p.kind === "bump");
    const childrenOf = (id: string, kind: string) => paid.some((o) => o.parent_order_id === id && o.kind === kind);
    const oto = checkouts.filter((c) => childrenOf(c.id, "oto")).length;
    const declinedOto = checkouts.filter((c) => !childrenOf(c.id, "oto"));
    const down = declinedOto.filter((c) => childrenOf(c.id, "downsell")).length;
    const unlocks = paid.filter((o) => o.kind === "unlock");
    return { paid, checkouts, revenue, refunded, bumps, oto, declinedOto, down, unlocks };
  }, [data]);

  const funnelRevenue = s.revenue - s.unlocks.reduce((t, o) => t + o.amount_cents, 0);

  return (
    <div className="space-y-6 pt-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi title="Compradores" value={s.checkouts.length} hint={`${data.members.length} alumnos en total (con fundadores y altas manuales)`} />
        <Kpi title="Facturado" value={eur(s.revenue)} hint={s.refunded.length ? `${s.refunded.length} reembolsos (ya descontados)` : "Sin reembolsos"} />
        <Kpi title="Carrito medio" value={s.checkouts.length ? eur(funnelRevenue / s.checkouts.length) : "—"} hint="Checkout + bumps + OTO/downsell por comprador" />
        <Kpi title="Desbloqueos sueltos" value={s.unlocks.length} hint={eur(s.unlocks.reduce((t, o) => t + o.amount_cents, 0))} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Take rates</CardTitle>
          <CardDescription>Sobre los {s.checkouts.length} checkouts pagados.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Oferta</TableHead><TableHead className="text-right">Se lo llevan</TableHead><TableHead className="text-right">%</TableHead></TableRow></TableHeader>
            <TableBody>
              {s.bumps.map((b) => {
                const n = s.checkouts.filter((c) => c.items.includes(b.slug)).length;
                return <TableRow key={b.slug}><TableCell>Bump · {b.name}</TableCell><TableCell className="text-right">{n}</TableCell><TableCell className="text-right">{pct(n, s.checkouts.length)}</TableCell></TableRow>;
              })}
              <TableRow><TableCell>OTO · Bóveda completa</TableCell><TableCell className="text-right">{s.oto}</TableCell><TableCell className="text-right">{pct(s.oto, s.checkouts.length)}</TableCell></TableRow>
              <TableRow><TableCell>Downsell · Embudo 70k <span className="text-xs text-muted-foreground">(de los que dicen no al OTO)</span></TableCell><TableCell className="text-right">{s.down}</TableCell><TableCell className="text-right">{pct(s.down, s.declinedOto.length)}</TableCell></TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Pedidos ─────────────────────────────────────────────────────────────────

const KIND_LABEL: Record<string, string> = { checkout: "Checkout", oto: "OTO", downsell: "Downsell", unlock: "Desbloqueo", manual: "Manual" };

function Pedidos({ data }: { data: Data }) {
  const [q, setQ] = useState("");
  const names = new Map(data.products.map((p) => [p.slug, p.name]));
  const rows = data.orders.filter((o) => !q || o.email.includes(q.toLowerCase()));
  return (
    <Card className="mt-4">
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle className="text-base">{rows.length} pedidos</CardTitle>
        <Input placeholder="Buscar email…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader><TableRow><TableHead>Fecha</TableHead><TableHead>Email</TableHead><TableHead>Tipo</TableHead><TableHead>Productos</TableHead><TableHead>Origen</TableHead><TableHead className="text-right">Importe</TableHead></TableRow></TableHeader>
          <TableBody>
            {rows.slice(0, 300).map((o) => (
              <TableRow key={o.id} className={o.status !== "paid" ? "opacity-50" : undefined}>
                <TableCell className="whitespace-nowrap text-xs">{fecha(o.created_at)}</TableCell>
                <TableCell className="text-sm">{o.email}</TableCell>
                <TableCell><Badge variant="outline">{KIND_LABEL[o.kind] ?? o.kind}</Badge></TableCell>
                <TableCell className="text-xs">{o.items.map((i) => names.get(i) ?? i).join(" · ")}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{o.utm?.utm_campaign || o.utm?.utm_source || "—"}</TableCell>
                <TableCell className="whitespace-nowrap text-right">
                  {eur(o.amount_cents)} {o.status !== "paid" && <Badge variant="destructive" className="ml-1">{o.status === "refunded" ? "Reembolsado" : "Fallido"}</Badge>}
                </TableCell>
              </TableRow>
            ))}
            {!rows.length && <TableRow><TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">Todavía no hay pedidos.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

// ── Alumnos ─────────────────────────────────────────────────────────────────

function Alumnos({ data }: { data: Data }) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-boveda"] });
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const sellable = data.products.filter((p) => p.kind !== "oto");
  const byUser = useMemo(() => {
    const m = new Map<string, Entitlement[]>();
    data.entitlements.forEach((e) => m.set(e.user_id, [...(m.get(e.user_id) ?? []), e]));
    return m;
  }, [data.entitlements]);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try { await fn(); } catch (e) { toast({ variant: "destructive", title: "Error", description: (e as Error).message }); } finally { setBusy(null); }
  };

  const copyLink = (email: string) => run(`link-${email}`, async () => {
    const { link } = await adminCall<{ link: string }>({ action: "access_link", email });
    await navigator.clipboard.writeText(link);
    toast({ title: "Enlace copiado", description: "Válido 30 días. Entra directo a su Bóveda." });
  });
  const toggleFounder = (m: Member) => run(`f-${m.user_id}`, async () => {
    if (m.founder) await adminCall({ action: "revoke", email: m.email, product: "founder" });
    else await adminCall({ action: "grant", email: m.email, founder: true });
    await refresh();
  });

  const rows = data.members.filter((m) => !q || m.email.includes(q.toLowerCase()));
  return (
    <div className="space-y-6 pt-4">
      <div className="grid gap-6 lg:grid-cols-2">
        <GrantForm products={sellable} onDone={refresh} />
        <FoundersForm onDone={refresh} />
      </div>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
          <CardTitle className="text-base">{data.members.length} alumnos · {data.members.filter((m) => m.founder).length} fundadores</CardTitle>
          <Input placeholder="Buscar email…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Email</TableHead><TableHead>Acceso</TableHead><TableHead>Alta</TableHead><TableHead className="text-right">Acciones</TableHead></TableRow></TableHeader>
            <TableBody>
              {rows.map((m) => (
                <TableRow key={m.user_id}>
                  <TableCell className="text-sm">{m.email}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {m.founder && <Badge className="bg-amber-500/20 text-amber-300 hover:bg-amber-500/20"><Crown className="mr-1 h-3 w-3" />Fundador</Badge>}
                      {(byUser.get(m.user_id) ?? []).map((e) => (
                        <Badge key={e.product_slug} variant={e.source === "purchase" ? "secondary" : "outline"} title={e.source}>{e.product_slug}</Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs">{fecha(m.created_at)}</TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    <Button size="sm" variant="ghost" onClick={() => copyLink(m.email)} disabled={!!busy} title="Copiar enlace de acceso">
                      {busy === `link-${m.email}` ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => toggleFounder(m)} disabled={!!busy} title={m.founder ? "Quitar fundador" : "Hacer fundador"}>
                      {busy === `f-${m.user_id}` ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crown className={`h-4 w-4 ${m.founder ? "text-amber-400" : ""}`} />}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!rows.length && <TableRow><TableCell colSpan={4} className="py-10 text-center text-sm text-muted-foreground">Sin alumnos todavía.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function GrantForm({ products, onDone }: { products: Product[]; onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [founder, setFounder] = useState(false);
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setLink(null);
    try {
      const res = await adminCall<{ link: string }>({ action: "grant", email, products: picked, founder, notify });
      setLink(res.link);
      toast({ title: "Acceso dado", description: notify ? "Se le manda el email de acceso desde GHL." : "Copia el enlace y mándaselo tú." });
      setEmail(""); setPicked([]); setFounder(false);
      onDone();
    } catch (e) {
      toast({ variant: "destructive", title: "Error", description: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Dar acceso a mano</CardTitle>
        <CardDescription>Crea la cuenta si no existe. Sin cobrar.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Input type="email" placeholder="email@cliente.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <div className="grid gap-2 sm:grid-cols-2">
          {products.map((p) => (
            <label key={p.slug} className="flex items-center gap-2 text-sm">
              <Checkbox checked={picked.includes(p.slug)} onCheckedChange={(v) => setPicked((x) => (v ? [...x, p.slug] : x.filter((s) => s !== p.slug)))} />
              {p.name}
            </label>
          ))}
        </div>
        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm"><Switch checked={founder} onCheckedChange={setFounder} /> Fundador (todo + dorado)</label>
          <label className="flex items-center gap-2 text-sm"><Switch checked={notify} onCheckedChange={setNotify} /> Mandar email (GHL)</label>
        </div>
        <Button onClick={submit} disabled={busy || !email || (!picked.length && !founder)}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />} Dar acceso
        </Button>
        {link && <LinkBox link={link} />}
      </CardContent>
    </Card>
  );
}

function FoundersForm({ onDone }: { onDone: () => void }) {
  const [text, setText] = useState("");
  const [notify, setNotify] = useState(false);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<{ ok: boolean; email: string; error?: string }[] | null>(null);
  const emails = text.split(/[\s,;]+/).map((e) => e.trim()).filter((e) => e.includes("@"));

  const submit = async () => {
    setBusy(true);
    try {
      const res = await adminCall<{ results: { ok: boolean; email: string; error?: string }[] }>({ action: "founders", emails, notify });
      setResults(res.results);
      onDone();
    } catch (e) {
      toast({ variant: "destructive", title: "Error", description: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Alta de fundadores (Ascendidos)</CardTitle>
        <CardDescription>Pega los emails de la comunidad: uno por línea o separados por comas. Les da todo y el acceso dorado.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Textarea rows={6} placeholder={"nico@…\nariadna@…"} value={text} onChange={(e) => setText(e.target.value)} />
        <label className="flex items-center gap-2 text-sm"><Switch checked={notify} onCheckedChange={setNotify} /> Mandarles ya el email de acceso (GHL)</label>
        <Button onClick={submit} disabled={busy || !emails.length}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Crown className="mr-2 h-4 w-4" />} Dar acceso de fundador a {emails.length}
        </Button>
        {results && (
          <p className="text-sm text-muted-foreground">
            {results.filter((r) => r.ok).length} dados de alta.{" "}
            {results.filter((r) => !r.ok).map((r) => <span key={r.email} className="block text-destructive">{r.email}: {r.error}</span>)}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function LinkBox({ link }: { link: string }) {
  return (
    <div className="flex items-center gap-2 rounded-md border p-2">
      <code className="min-w-0 flex-1 truncate text-xs">{link}</code>
      <Button size="sm" variant="ghost" onClick={() => navigator.clipboard.writeText(link).then(() => toast({ title: "Copiado" }))}><Copy className="h-4 w-4" /></Button>
    </div>
  );
}

// ── Catálogo ────────────────────────────────────────────────────────────────

function useSaver() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const save = async (key: string, op: () => PromiseLike<{ error: { message: string } | null }>, ok = "Guardado") => {
    setBusy(key);
    const { error } = await op();
    setBusy(null);
    if (error) toast({ variant: "destructive", title: "Error", description: error.message });
    else { toast({ title: ok }); qc.invalidateQueries({ queryKey: ["admin-boveda"] }); }
  };
  return { busy, save };
}

function Catalogo({ data }: { data: Data }) {
  return (
    <div className="space-y-6 pt-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Productos y precios</CardTitle>
          <CardDescription>El precio cambia al momento en el checkout (Stripe cobra lo que pone aquí). El OTO baja a 47€ solo si ya tiene los 3 bumps. Lo que está en “Próximamente” se enseña pero no se puede comprar; el OTO solo sale cuando no queda nada en “Próximamente”.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {data.products.map((p) => <ProductRow key={p.slug} p={p} />)}
        </CardContent>
      </Card>
      {data.sections.map((s) => (
        <SectionCard
          key={s.slug}
          section={s}
          lessons={data.lessons.filter((l) => l.section_slug === s.slug)}
          resources={data.resources.filter((r) => r.section_slug === s.slug)}
        />
      ))}
    </div>
  );
}

function ProductRow({ p }: { p: Product }) {
  const { busy, save } = useSaver();
  const [f, setF] = useState({ name: p.name, price: String(p.price_cents / 100), pitch: p.pitch ?? "", description: p.description ?? "", active: p.active, coming_soon: p.coming_soon });
  const dirty = f.name !== p.name || f.price !== String(p.price_cents / 100) || f.pitch !== (p.pitch ?? "") || f.description !== (p.description ?? "") || f.active !== p.active || f.coming_soon !== p.coming_soon;
  return (
    <div className="grid gap-2 rounded-md border p-3 md:grid-cols-[1fr_90px_1fr_auto_auto] md:items-start">
      <div className="space-y-1">
        <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <p className="text-xs text-muted-foreground">{p.slug} · {p.kind}</p>
      </div>
      <div className="relative">
        <Input inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} className="pr-6" />
        <span className="absolute right-2 top-2 text-sm text-muted-foreground">€</span>
      </div>
      <div className="space-y-1">
        <Input placeholder="Pitch corto (checkout)" value={f.pitch} onChange={(e) => setF({ ...f, pitch: e.target.value })} />
        <Textarea rows={2} placeholder="Descripción" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </div>
      <div className="space-y-2 pt-2">
        <label className="flex items-center gap-2 text-xs"><Switch checked={f.active} onCheckedChange={(v) => setF({ ...f, active: v })} /> Activo</label>
        {p.kind !== "oto" && (
          <label className="flex items-center gap-2 text-xs"><Switch checked={f.coming_soon} onCheckedChange={(v) => setF({ ...f, coming_soon: v })} /> Próximamente</label>
        )}
      </div>
      <Button
        size="sm"
        disabled={!dirty || busy === p.slug}
        onClick={() => {
          const cents = Math.round(parseFloat(f.price.replace(",", ".")) * 100);
          if (!Number.isFinite(cents) || cents < 0) return toast({ variant: "destructive", title: "Precio no válido" });
          save(p.slug, () => db.from("boveda_products").update({ name: f.name, price_cents: cents, pitch: f.pitch || null, description: f.description || null, active: f.active, coming_soon: f.coming_soon, updated_at: new Date().toISOString() }).eq("slug", p.slug));
        }}
      >
        {busy === p.slug ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
      </Button>
    </div>
  );
}

function SectionCard({ section, lessons, resources }: { section: Section; lessons: Lesson[]; resources: Resource[] }) {
  const { busy, save } = useSaver();
  const nextSort = (lessons.at(-1)?.sort ?? 0) + 1;
  const addLesson = () =>
    save(`add-${section.slug}`, () => db.from("boveda_lessons").insert({ id: `${section.slug}-${Date.now().toString(36)}`, section_slug: section.slug, title: "Clase nueva", sort: nextSort }), "Clase añadida");
  const addResource = () =>
    save(`addr-${section.slug}`, () => db.from("boveda_resources").insert({ section_slug: section.slug, kind: "pdf", title: "Recurso nuevo", url: "https://", sort: (resources.at(-1)?.sort ?? 0) + 1 }), "Recurso añadido");

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="text-base">{section.title}</CardTitle>
          <CardDescription>{section.subtitle} · producto <code>{section.product_slug}</code></CardDescription>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <label className="mr-2 flex items-center gap-2 text-xs">
            <Switch
              checked={section.coming_soon}
              disabled={!!busy}
              onCheckedChange={(v) => save(`soon-${section.slug}`, () => db.from("boveda_sections").update({ coming_soon: v }).eq("slug", section.slug))}
            /> Próximamente
          </label>
          <Button size="sm" variant="outline" onClick={addResource} disabled={!!busy}><Plus className="mr-1 h-4 w-4" />Recurso</Button>
          <Button size="sm" variant="outline" onClick={addLesson} disabled={!!busy}><Plus className="mr-1 h-4 w-4" />Clase</Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {lessons.map((l) => <LessonRow key={l.id} l={l} />)}
        {!lessons.length && <p className="text-sm text-muted-foreground">Sin clases.</p>}
        {resources.length > 0 && <Label className="block pt-2 text-xs uppercase tracking-wide text-muted-foreground">Recursos</Label>}
        {resources.map((r) => <ResourceRow key={r.id} r={r} />)}
      </CardContent>
    </Card>
  );
}

function LessonRow({ l }: { l: Lesson }) {
  const { busy, save } = useSaver();
  const [f, setF] = useState({ title: l.title, video_url: l.video_url ?? "", description: l.description ?? "", sort: String(l.sort) });
  const dirty = f.title !== l.title || f.video_url !== (l.video_url ?? "") || f.description !== (l.description ?? "") || f.sort !== String(l.sort);
  return (
    <div className="grid gap-2 rounded-md border p-3 md:grid-cols-[56px_1fr_1.4fr_auto] md:items-start">
      <Input value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })} title="Orden" />
      <div className="space-y-1">
        <Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <Textarea rows={2} placeholder="Descripción (opcional)" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </div>
      <div className="space-y-1">
        <Input placeholder="URL del mp4 en la media library de GHL" value={f.video_url} onChange={(e) => setF({ ...f, video_url: e.target.value })} />
        <p className="text-xs text-muted-foreground">{f.video_url ? "Con vídeo" : "Sin vídeo: sale como “Próximamente”"} · id {l.id}</p>
      </div>
      <div className="flex gap-1">
        <Button size="sm" disabled={!dirty || busy === l.id} onClick={() => save(l.id, () => db.from("boveda_lessons").update({ title: f.title, video_url: f.video_url.trim() || null, description: f.description || null, sort: parseInt(f.sort) || 0 }).eq("id", l.id))}>
          {busy === l.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        </Button>
        <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => confirm(`¿Borrar “${l.title}”? Se pierde el progreso de los alumnos en esta clase.`) && save(l.id, () => db.from("boveda_lessons").delete().eq("id", l.id), "Clase borrada")}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

const RESOURCE_KINDS = ["pdf", "plantilla", "swipe", "gpt"];

function ResourceRow({ r }: { r: Resource }) {
  const { busy, save } = useSaver();
  const [f, setF] = useState({ kind: r.kind, title: r.title, url: r.url });
  const dirty = f.kind !== r.kind || f.title !== r.title || f.url !== r.url;
  return (
    <div className="grid gap-2 md:grid-cols-[110px_1fr_1.4fr_auto] md:items-center">
      <select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })} className="h-10 rounded-md border bg-background px-2 text-sm">
        {RESOURCE_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
      </select>
      <Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      <Input value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} />
      <div className="flex gap-1">
        <Button size="sm" disabled={!dirty || busy === r.id} onClick={() => save(r.id, () => db.from("boveda_resources").update(f).eq("id", r.id))}>
          {busy === r.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        </Button>
        <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => confirm(`¿Borrar “${r.title}”?`) && save(r.id, () => db.from("boveda_resources").delete().eq("id", r.id), "Recurso borrado")}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
