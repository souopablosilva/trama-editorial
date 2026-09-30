import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PublicationRouteScope } from "@/components/PublicationRouteScope";
import { PlanFeatureGate } from "@/components/PlanFeatureGate";
import NotFound from "@/pages/NotFound";
import { lazy, Suspense, useEffect } from "react";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { resolveRouteTitle } from "./lib/routeTitles";
import TramaHome from "./pages/TramaHome";
import { AcceptInvitationPage, CreateAccountPage, LoginPage, ResetPasswordPage, VerifyEmailPage } from "./pages/AuthAccess";

const PublicationContentDetail = lazy(() => import("./pages/PublicationContentDetail"));
const ContentPreview = lazy(() => import("./pages/ContentPreview"));
const PublicationPublic = lazy(() => import("./pages/PublicationPublic"));
const PublicationWorkspace = lazy(() => import("./pages/PublicationManager").then(module => ({ default: module.PublicationWorkspace })));
const PublicationEditor = lazy(() => import("./pages/PublicationEditor"));
const PublicationContentManager = lazy(() => import("./pages/PublicationContentManager"));
const PublicationNavigation = lazy(() => import("./pages/PublicationNavigation"));
const PublicationThemes = lazy(() => import("./pages/PublicationThemes"));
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
const PlatformTeam = lazy(() => import("./pages/PlatformTeam"));
const PlatformSchedule = lazy(() => import("./pages/PlatformSchedule"));
const RootRouteEntry = lazy(() => import("./pages/RootRouteEntry"));
const AccountOverviewPage = lazy(() => import("./pages/AccountOverviewPage"));
const AccountTeamPage = lazy(() => import("./pages/AccountTeamPage"));
const AccountLicensePage = lazy(() => import("./pages/AccountLicensePage"));
const AccountAuditPage = lazy(() => import("./pages/AccountAuditPage"));
const AccountClosurePage = lazy(() => import("./pages/AccountClosurePage"));
const PublicationSchedule = lazy(() => import("./pages/PublicationSchedule"));
const ReaderLibrary = lazy(() => import("./pages/ReaderLibrary"));
const ReaderNewsletterPreferences = lazy(() => import("./pages/ReaderNewsletterPreferences"));
const ReaderAccount = lazy(() => import("./pages/ReaderAccount"));
const PublicationOffers = lazy(() => import("./pages/PublicationOffers"));
const PublicationTagArchive = lazy(() => import("./pages/PublicationTagArchive"));
const BillingResult = lazy(() => import("./pages/BillingResult").then(module => ({ default: module.BillingResult })));

function RouteDocumentTitle() {
  const [location] = useLocation();
  useEffect(() => {
    const title = resolveRouteTitle(location);
    if (title) document.title = title;
  }, [location]);
  return null;
}

function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <><RouteDocumentTitle /><Switch>
      <Route path={"/"} component={TramaHome} />
      <Route path={"/login"}>{() => <LoginPage />}</Route>
      <Route path={"/create-account"} component={CreateAccountPage} />
      <Route path={"/accept-invitation"} component={AcceptInvitationPage} />
      <Route path={"/verify-email"} component={VerifyEmailPage} />
      <Route path={"/reset-password"} component={ResetPasswordPage} />
      <Route path={"/billing/success"}>{() => <BillingResult status="success" />}</Route>
      <Route path={"/billing/cancelled"}>{() => <BillingResult status="cancelled" />}</Route>
      <Route path={"/preview/:previewId"} component={ContentPreview} />
      <Route path={"/admin/accounts/:accountSlug"} component={PlatformAccountDetail} />
      <Route path={"/admin/accounts"} component={PlatformOperations} />
      <Route path={"/admin/health"} component={PlatformHealth} />
      <Route path={"/admin/team"} component={PlatformTeam} />
      <Route path={"/admin/schedule"} component={PlatformSchedule} />
      <Route path={"/admin"} component={PlatformDashboard} />
      <Route path={"/:accountSlug/admin"}>{({ accountSlug }) => <AccountOverviewPage accountSlug={accountSlug} />}</Route>
      <Route path={"/:accountSlug/admin/team"}>{({ accountSlug }) => <AccountTeamPage accountSlug={accountSlug} />}</Route>
      <Route path={"/:accountSlug/admin/license"}>{({ accountSlug }) => <AccountLicensePage accountSlug={accountSlug} />}</Route>
      <Route path={"/:accountSlug/admin/audit"}>{({ accountSlug }) => <AccountAuditPage accountSlug={accountSlug} />}</Route>
      <Route path={"/:accountSlug/admin/closure"}>{({ accountSlug }) => <AccountClosurePage accountSlug={accountSlug} />}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin"} component={PublicationWorkspace} />
      <Route path={"/:accountSlug/:publicationSlug/admin/content"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationContentManager /></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/schedule"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="scheduling" featureName="Agenda"><PublicationSchedule /></PlanFeatureGate></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/editor"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationEditor /></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/navigation"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationNavigation /></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/themes"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationThemes /></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/settings"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationSettings /></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/paths"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationPathsAdmin /></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/templates"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="templates" featureName="Templates"><PublicationTemplates /></PlanFeatureGate></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/audience/report"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="newsletter" featureName="Newsletter"><PublicationAudienceReport /></PlanFeatureGate></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/audience"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="newsletter" featureName="Newsletter"><PublicationAudience /></PlanFeatureGate></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/analytics"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="advancedAnalytics" featureName="Analytics"><PublicationAnalytics /></PlanFeatureGate></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/access"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="proAccess" featureName="Acesso Pro"><PublicationAccess /></PlanFeatureGate></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/history"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="advancedOperations" featureName="Histórico"><PublicationAudit /></PlanFeatureGate></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/health"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="advancedOperations" featureName="Saúde"><PublicationHealth /></PlanFeatureGate></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/export"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="portability" featureName="Importação e exportação"><PublicationExport /></PlanFeatureGate></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/team"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="team" featureName="Equipe"><PublicationTeam /></PlanFeatureGate></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/authors"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationAuthorProfiles /></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/integrations"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PlanFeatureGate accountSlug={accountSlug} publicationSlug={publicationSlug} capability="integrations" featureName="Integrações"><PublicationIntegrations /></PlanFeatureGate></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/tags"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationTags /></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/preferences"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><ReaderNewsletterPreferences /></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/library"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><ReaderLibrary /></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/account"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><ReaderAccount /></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/pro"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationOffers /></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/archive"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationArchive /></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/author/:authorUserId"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationAuthorArchive /></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/tags/:tagSlug"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationTagArchive /></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/content/:slug"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationContentDetail /></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/search"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationSearch /></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/paths"}>{({ accountSlug, publicationSlug }) => <PublicationRouteScope accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationLearningPaths /></PublicationRouteScope>}</Route>
      <Route path={"/:accountSlug/:publicationSlug"}>{({ accountSlug, publicationSlug }) => <PublicationPublic accountSlug={accountSlug} publicationSlug={publicationSlug} />}</Route>
      <Route path={"/:rootSlug"} component={RootRouteEntry} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch></>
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
