import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CanonicalPublicationRouteBridge } from "@/components/CanonicalPublicationRouteBridge";
import { CanonicalPublicRouteBridge } from "@/components/CanonicalPublicRouteBridge";
import NotFound from "@/pages/NotFound";
import { lazy, Suspense } from "react";
import { Redirect, Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import TramaHome from "./pages/TramaHome";
import { AcceptInvitationPage, LoginPage } from "./pages/AuthAccess";

const ContentDetail = lazy(() => import("./pages/ContentDetail"));
const PublicationContentDetail = lazy(() => import("./pages/PublicationContentDetail"));
const ContentPreview = lazy(() => import("./pages/ContentPreview"));
const LearningPathDetailPage = lazy(() => import("./pages/LearningPaths").then(module => ({ default: module.LearningPathDetailPage })));
const LearningPathsPage = lazy(() => import("./pages/LearningPaths").then(module => ({ default: module.LearningPathsPage })));
const TopicDetailPage = lazy(() => import("./pages/LearningPaths").then(module => ({ default: module.TopicDetailPage })));
const TopicsPage = lazy(() => import("./pages/LearningPaths").then(module => ({ default: module.TopicsPage })));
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
const PublicationAdminEntry = lazy(() => import("./pages/PublicationAdminEntry"));
const PlatformOperations = lazy(() => import("./pages/PlatformOperations"));
const PlatformAccountDetail = lazy(() => import("./pages/PlatformAccountDetail"));
const PlatformDashboard = lazy(() => import("./pages/PlatformDashboard"));
const PlatformHealth = lazy(() => import("./pages/PlatformHealth"));
const PlatformSchedule = lazy(() => import("./pages/PlatformSchedule"));
const RootRouteEntry = lazy(() => import("./pages/RootRouteEntry"));
const PublicationSchedule = lazy(() => import("./pages/PublicationSchedule"));
const News = lazy(() => import("./pages/News"));
const GuidesPage = lazy(() => import("./pages/SitePages").then(module => ({ default: module.GuidesPage })));
const ProPage = lazy(() => import("./pages/SitePages").then(module => ({ default: module.ProPage })));
const TeamsPage = lazy(() => import("./pages/SitePages").then(module => ({ default: module.TeamsPage })));
const WorkflowLibrary = lazy(() => import("./pages/WorkflowLibrary"));
const ReaderLibrary = lazy(() => import("./pages/ReaderLibrary"));
const ReaderNewsletterPreferences = lazy(() => import("./pages/ReaderNewsletterPreferences"));
const ReaderAccount = lazy(() => import("./pages/ReaderAccount"));
const PublicationOffers = lazy(() => import("./pages/PublicationOffers"));
const PublicationTagArchive = lazy(() => import("./pages/PublicationTagArchive"));

function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <Switch>
      <Route path={"/"} component={TramaHome} />
      <Route path={"/login"} component={LoginPage} />
      <Route path={"/create-account"} component={AcceptInvitationPage} />
      <Route path={"/acessar/convite"}><Redirect to="/create-account" /></Route>
      <Route path={"/acessar"}><Redirect to="/login" /></Route>
      <Route path={"/preview/:previewId"} component={ContentPreview} />
      <Route path={"/admin/contas/:accountSlug"} component={PlatformAccountDetail} />
      <Route path={"/admin/contas"} component={PlatformOperations} />
      <Route path={"/admin/saude"} component={PlatformHealth} />
      <Route path={"/admin/agenda"} component={PlatformSchedule} />
      <Route path={"/admin"} component={PlatformDashboard} />
      <Route path={"/admin/editorial-legado"}><Redirect to="/admin" /></Route>
      <Route path={"/admin/trilhas"}><Redirect to="/admin" /></Route>
      <Route path={"/p/:publicationSlug/admin"} component={PublicationWorkspace} />
      <Route path={"/p/:publicationSlug/admin/conteudo"} component={PublicationContentManager} />
      <Route path={"/p/:publicationSlug/admin/agenda"} component={PublicationSchedule} />
      <Route path={"/p/:publicationSlug/admin/editor"} component={PublicationEditor} />
      <Route path={"/p/:publicationSlug/admin/navegacao"} component={PublicationNavigation} />
      <Route path={"/p/:publicationSlug/admin/configuracoes"} component={PublicationSettings} />
      <Route path={"/p/:publicationSlug/admin/trilhas"} component={PublicationPathsAdmin} />
      <Route path={"/p/:publicationSlug/admin/templates"} component={PublicationTemplates} />
      <Route path={"/p/:publicationSlug/admin/audiencia/relatorio"} component={PublicationAudienceReport} />
      <Route path={"/p/:publicationSlug/admin/audiencia"} component={PublicationAudience} />
      <Route path={"/p/:publicationSlug/admin/analytics"} component={PublicationAnalytics} />
      <Route path={"/p/:publicationSlug/admin/acesso"} component={PublicationAccess} />
      <Route path={"/p/:publicationSlug/admin/historico"} component={PublicationAudit} />
      <Route path={"/p/:publicationSlug/admin/saude"} component={PublicationHealth} />
      <Route path={"/p/:publicationSlug/admin/exportar"} component={PublicationExport} />
      <Route path={"/p/:publicationSlug/admin/equipe"} component={PublicationTeam} />
      <Route path={"/p/:publicationSlug/admin/autoras"} component={PublicationAuthorProfiles} />
      <Route path={"/p/:publicationSlug/admin/integracoes"} component={PublicationIntegrations} />
      <Route path={"/p/:publicationSlug/admin/tags"} component={PublicationTags} />
      <Route path={"/:accountSlug/:publicationSlug/admin"} component={PublicationWorkspace} />
      <Route path={"/:accountSlug/:publicationSlug/admin/conteudo"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationContentManager /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/agenda"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationSchedule /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/editor"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationEditor /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/navegacao"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationNavigation /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/configuracoes"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationSettings /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/trilhas"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationPathsAdmin /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/templates"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationTemplates /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/audiencia/relatorio"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationAudienceReport /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/audiencia"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationAudience /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/analytics"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationAnalytics /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/acesso"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationAccess /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/historico"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationAudit /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/saude"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationHealth /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/exportar"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationExport /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/equipe"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationTeam /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/autoras"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationAuthorProfiles /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/integracoes"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationIntegrations /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/admin/tags"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicationRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><PublicationTags /></CanonicalPublicationRouteBridge>}</Route>
      <Route path={"/:accountSlug/:publicationSlug/preferencias"}>{({ accountSlug, publicationSlug }) => <CanonicalPublicRouteBridge accountSlug={accountSlug} publicationSlug={publicationSlug}><ReaderNewsletterPreferences /></CanonicalPublicRouteBridge>}</Route>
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
