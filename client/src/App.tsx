import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CanonicalPublicationRouteBridge } from "@/components/CanonicalPublicationRouteBridge";
import { CanonicalPublicRouteBridge } from "@/components/CanonicalPublicRouteBridge";
import { PlanFeatureGate } from "@/components/PlanFeatureGate";
import NotFound from "@/pages/NotFound";
import { lazy, Suspense } from "react";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import TramaHome from "./pages/TramaHome";
import { AcceptInvitationPage, CreateAccountPage, LoginPage, ResetPasswordPage, VerifyEmailPage } from "./pages/AuthAccess";

const PublicationContentDetail = lazy(() => import("./pages/PublicationContentDetail"));
const ContentPreview = lazy(() => import("./pages/ContentPreview"));
const PublicationPublic = lazy(() => import("./pages/PublicationPublic"));
const PublicationWorkspace = lazy(() => import("./pages/PublicationManager").then(module => ({ default: module.PublicationWorkspace })));
const PublicationEditor = lazy(() => import("./pages/PublicationEditor"));
const PublicationContentManager = lazy(() => import("./pages/PublicationContentManager"));
const PublicationNavigation = lazy(() => import("./pages/PublicationNavigation"));
const PublicationLearningPaths = lazy(() => import("./pages/PublicationLearningPaths"));
const PublicationSettings = lazy(() => import("./pages/PublicationSettings"));
const PublicationSearch = lazy(() => import("./pages/PublicationSearch"));
const PublicationAudience = lazy(() => import("./pages/PublicationAudience"));
const PublicationAnalytics = lazy(() => import("./pages/PublicationAnalytics"));
const PublicationAccess = lazy(() => import("./pages/PublicationAccess"));
const PublicationAudit = lazy(() => import("./pages/PublicationAudit"));
const PublicationHealth = lazy(() => import("./pages/PublicationHealth"));
const PublicationExport = lazy(() => import("./pages/PublicationExport"));
const PublicationAudienceReport = lazy(() => import("./pages/PublicationAudienceReport"));
const PublicationTeam = lazy(() => import("./pages/PublicationTeam"));
const PublicationAuthorProfiles = lazy(() => import("./pages/PublicationAuthorProfiles"));
const PublicationArchive = lazy(() => import("./pages/PublicationArchive"));
const PublicationAuthorArchive = lazy(() => import("./pages/PublicationAuthorArchive"));
const PublicationIntegrations = lazy(() => import("./pages/PublicationIntegrations"));
const PublicationTags = lazy(() => import("./pages/PublicationTags"));
const PublicationPathsAdmin = lazy(() => import("./pages/PublicationPathsAdmin"));
const PublicationTemplates = lazy(() => import("./pages/PublicationTemplates"));
const PlatformOperations = lazy(() => import("./pages/PlatformOperations"));
const PlatformAccountDetail = lazy(() => import("./pages/PlatformAccountDetail"));
const PlatformDashboard = lazy(() => import("./pages/PlatformDashboard"));
const PlatformHealth = lazy(() => import("./pages/PlatformHealth"));
const PlatformSchedule = lazy(() => import("./pages/PlatformSchedule"));
const RootRouteEntry = lazy(() => import("./pages/RootRouteEntry"));
const PublicationSchedule = lazy(() => import("./pages/PublicationSchedule"));
const ReaderLibrary = lazy(() => import("./pages/ReaderLibrary"));
const ReaderNewsletterPreferences = lazy(() => import("./pages/ReaderNewsletterPreferences"));
const ReaderAccount = lazy(() => import("./pages/ReaderAccount"));
const PublicationOffers = lazy(() => import("./pages/PublicationOffers"));
const PublicationTagArchive = lazy(() => import("./pages/PublicationTagArchive"));
const BillingResult = lazy(() => import("./pages/BillingResult").then(module => ({ default: module.BillingResult })));

function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <Switch>
      <Route path={"/"} component={TramaHome} />
      <Route path={"/login"} component={LoginPage} />
      <Route path={"/create-account"} component={CreateAccountPage} />
      <Route path={"/accept-invitation"} component={AcceptInvitationPage} />
      <Route path={"/verify-email"} component={VerifyEmailPage} />
      <Route path={"/reset-password"} component={ResetPasswordPage} />
      <Route path={"/billing/success"}>{() => <BillingResult status="success" />}</Route>
      <Route path={"/billing/cancelled"}>{() => <BillingResult status="cancelled" />}</Route>
      <Route path={"/preview/:previewId"} component={ContentPreview} />
      <Route path={"/admin/contas/:accountSlug"} component={PlatformAccountDetail} />
      <Route path={"/admin/contas"} component={PlatformOperations} />
      <Route path={"/admin/saude"} component={PlatformHealth} />
      <Route path={"/admin/agenda"} component={PlatformSchedule} />
      <Route path={"/admin"} component={PlatformDashboard} />
      <Route path={"/:accountSlug/:publicationSlug/admin"} component={PublicationWorkspace} />
      <Route path={"/:accountSlug/:publicationSlug/admin/conteudo"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationContentManager /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/agenda"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="scheduling" featureName="Agenda"><PublicationSchedule /></PlanFeatureGate></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/editor"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationEditor /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/navegacao"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationNavigation /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/configuracoes"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationSettings /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/trilhas"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationPathsAdmin /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/templates"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="templates" featureName="Templates"><PublicationTemplates /></PlanFeatureGate></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/audiencia/relatorio"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="newsletter" featureName="Newsletter"><PublicationAudienceReport /></PlanFeatureGate></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/audiencia"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="newsletter" featureName="Newsletter"><PublicationAudience /></PlanFeatureGate></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/analytics"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="advancedAnalytics" featureName="Analytics"><PublicationAnalytics /></PlanFeatureGate></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/acesso"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="proAccess" featureName="Acesso Pro"><PublicationAccess /></PlanFeatureGate></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/historico"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="advancedOperations" featureName="Histórico"><PublicationAudit /></PlanFeatureGate></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/saude"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="advancedOperations" featureName="Saúde"><PublicationHealth /></PlanFeatureGate></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/exportar"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="portability" featureName="Importação e exportação"><PublicationExport /></PlanFeatureGate></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/equipe"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="team" featureName="Equipe"><PublicationTeam /></PlanFeatureGate></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/autoras"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationAuthorProfiles /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/integracoes"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="integrations" featureName="Integrações"><PublicationIntegrations /></PlanFeatureGate></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/tags"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationTags /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/preferences"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><ReaderNewsletterPreferences /></CanonicalPublicRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/biblioteca"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><ReaderLibrary /></CanonicalPublicRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/conta"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><ReaderAccount /></CanonicalPublicRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/pro"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationOffers /></CanonicalPublicRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/arquivo"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationArchive /></CanonicalPublicRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/autora/:authorUserId"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationAuthorArchive /></CanonicalPublicRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/tags/:tagSlug"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationTagArchive /></CanonicalPublicRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/conteudo/:slug"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationContentDetail /></CanonicalPublicRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/busca"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationSearch /></CanonicalPublicRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/trilhas"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationLearningPaths /></CanonicalPublicRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug"}>{({ accountSlug, publicationSlug }) => <PublicationPublic accountSlug={accountSlug} publicationSlug={publicationSlug} />}</Route>
      <Route path={"/:rootSlug"} component={RootRouteEntry} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <Suspense fallback={<div className="min-h-screen bg-[#FFF9ED]" />}><Router /></Suspense>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
