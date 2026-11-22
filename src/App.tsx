import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { lazy, Suspense } from "react";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Gracias from "./pages/Gracias";
import Artefacto from "./pages/Artefacto";
import Carta from "./pages/Carta";
import NotFound from "./pages/NotFound";

// Consultoría DFY (público, lazy para no engordar el bundle principal)
const Consultoria = lazy(() => import("./pages/Consultoria"));
const ConsultoriaOnboarding = lazy(() => import("./pages/ConsultoriaOnboarding"));
const Portal = lazy(() => import("./pages/Portal"));

// La Bóveda (low ticket) — prototipo Fase 0 con datos mock
const BovedaHome = lazy(() => import("./pages/boveda/BovedaHome"));
const BovedaCurso = lazy(() => import("./pages/boveda/BovedaCurso"));
const BovedaRecursos = lazy(() => import("./pages/boveda/BovedaRecursos"));
const BovedaCuenta = lazy(() => import("./pages/boveda/BovedaCuenta"));
const BovedaEntrar = lazy(() => import("./pages/boveda/BovedaEntrar"));
const BovedaAcceso = lazy(() => import("./pages/boveda/BovedaAcceso"));

// Funnel low ticket Cobra x10 — prototipo Fase 1 (mock, sin Stripe)
// const CobraCarta = lazy(() => import("./pages/cobra/CobraCarta")); // sustituida por / en modo low ticket
const CobraOto = lazy(() => import("./pages/cobra/CobraOto"));
const CobraDownsell = lazy(() => import("./pages/cobra/CobraDownsell"));

// Lazy load admin (legacy public landings killed — redirect to /)
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const AdminOverview = lazy(() => import("./pages/admin/AdminOverview"));
const AdminQuizFunnel = lazy(() => import("./pages/admin/AdminQuizFunnel"));
const AdminMetaPixel = lazy(() => import("./pages/admin/AdminMetaPixel"));
const AdminDevTools = lazy(() => import("./pages/admin/AdminDevTools"));
const Showcase = lazy(() => import("./pages/admin/Showcase"));
const PremiumEffectsDemo = lazy(() => import("./components/premium/PremiumEffectsDemo"));
const AdminTestimonials = lazy(() => import("./pages/admin/AdminTestimonials"));
const AdminConsultoria = lazy(() => import("./pages/admin/AdminConsultoria"));
const AdminConfirmation = lazy(() => import("./pages/admin/AdminConfirmation"));
const AdminClientes = lazy(() => import("./pages/admin/AdminClientes"));
const AdminCarta = lazy(() => import("./pages/admin/AdminCarta"));
const AdminBoveda = lazy(() => import("./pages/admin/AdminBoveda"));

const queryClient = new QueryClient();

const AdminFallback = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Carta />} />
          <Route path="/vsl" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/gracias" element={<Gracias />} />

          {/* Consultoría DFY */}
          <Route path="/consultoria" element={<Suspense fallback={<AdminFallback />}><Consultoria /></Suspense>} />
          <Route path="/consultoria/onboarding" element={<Suspense fallback={<AdminFallback />}><ConsultoriaOnboarding /></Suspense>} />
          <Route path="/portal" element={<Suspense fallback={<AdminFallback />}><Portal /></Suspense>} />

          {/* La Bóveda */}
          <Route path="/boveda" element={<Suspense fallback={<AdminFallback />}><BovedaHome /></Suspense>} />
          <Route path="/boveda/curso/:slug" element={<Suspense fallback={<AdminFallback />}><BovedaCurso /></Suspense>} />
          <Route path="/boveda/recursos" element={<Suspense fallback={<AdminFallback />}><BovedaRecursos /></Suspense>} />
          <Route path="/boveda/cuenta" element={<Suspense fallback={<AdminFallback />}><BovedaCuenta /></Suspense>} />
          <Route path="/boveda/entrar" element={<Suspense fallback={<AdminFallback />}><BovedaEntrar /></Suspense>} />
          <Route path="/boveda/acceso" element={<Suspense fallback={<AdminFallback />}><BovedaAcceso /></Suspense>} />

          {/* Funnel low ticket */}
          {/* La carta low ticket ahora es la propia / (Carta en modo low_ticket). CobraCarta queda sin ruta. */}
          <Route path="/cobra-x10" element={<Navigate to="/" replace />} />
          <Route path="/cobra-x10/oferta" element={<Suspense fallback={<AdminFallback />}><CobraOto /></Suspense>} />
          <Route path="/cobra-x10/ultima" element={<Suspense fallback={<AdminFallback />}><CobraDownsell /></Suspense>} />

          {/* Admin routes */}
          <Route path="/admin" element={
            <Suspense fallback={<AdminFallback />}>
              <AdminLayout />
            </Suspense>
          }>
            <Route index element={<Suspense fallback={<AdminFallback />}><AdminOverview /></Suspense>} />
            <Route path="quiz" element={<Suspense fallback={<AdminFallback />}><AdminQuizFunnel /></Suspense>} />
            <Route path="meta" element={<Suspense fallback={<AdminFallback />}><AdminMetaPixel /></Suspense>} />
            <Route path="dev" element={<Suspense fallback={<AdminFallback />}><AdminDevTools /></Suspense>} />
            <Route path="showcase" element={<Suspense fallback={<AdminFallback />}><Showcase /></Suspense>} />
            <Route path="premium" element={<Suspense fallback={<AdminFallback />}><PremiumEffectsDemo /></Suspense>} />
            <Route path="testimonials" element={<Suspense fallback={<AdminFallback />}><AdminTestimonials /></Suspense>} />
            <Route path="consultoria" element={<Suspense fallback={<AdminFallback />}><AdminConsultoria /></Suspense>} />
            <Route path="carta" element={<Suspense fallback={<AdminFallback />}><AdminCarta /></Suspense>} />
            <Route path="boveda" element={<Suspense fallback={<AdminFallback />}><AdminBoveda /></Suspense>} />
            <Route path="gracias" element={<Suspense fallback={<AdminFallback />}><AdminConfirmation /></Suspense>} />
            <Route path="clientes" element={<Suspense fallback={<AdminFallback />}><AdminClientes /></Suspense>} />
          </Route>
          
          {/* Redirects */}
          <Route path="/analytics" element={<Navigate to="/admin" replace />} />
          <Route path="/test-vault" element={<Navigate to="/admin/dev" replace />} />
          
          <Route path="/artefacto" element={<Artefacto />} />
          
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
