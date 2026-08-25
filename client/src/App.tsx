import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { lazy, Suspense } from "react";
import { Redirect, Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import TramaHome from "./pages/TramaHome";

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
      <Route path={"/tutoriaisdeia"} component={Home} />
      <Route path={"/tutoriaisdeia/news"} component={News} />
      <Route path={"/tutoriaisdeia/guias"} component={GuidesPage} />
      <Route path={"/tutoriaisdeia/workflows"} component={WorkflowLibrary} />
      <Route path={"/tutoriaisdeia/trilhas"} component={LearningPathsPage} />
      <Route path={"/tutoriaisdeia/trilhas/:slug"} component={LearningPathDetailPage} />
      <Route path={"/tutoriaisdeia/topicos"} component={TopicsPage} />
      <Route path={"/tutoriaisdeia/topicos/:category"} component={TopicDetailPage} />
      <Route path={"/tutoriaisdeia/pro"} component={ProPage} />
      <Route path={"/tutoriaisdeia/equipes"} component={TeamsPage} />
      <Route path={"/tutoriaisdeia/biblioteca"} component={ReaderLibrary} />
      <Route path={"/tutoriaisdeia/conteudo/:slug"} component={ContentDetail} />
      <Route path={"/news"}><Redirect to="/tutoriaisdeia/news" /></Route>
      <Route path={"/guias"}><Redirect to="/tutoriaisdeia/guias" /></Route>
      <Route path={"/workflows"}><Redirect to="/tutoriaisdeia/workflows" /></Route>
      <Route path={"/trilhas"}><Redirect to="/tutoriaisdeia/trilhas" /></Route>
      <Route path={"/trilhas/:slug"}>{({ slug }) => <Redirect to={`/tutoriaisdeia/trilhas/${slug}`} />}</Route>
      <Route path={"/topicos"}><Redirect to="/tutoriaisdeia/topicos" /></Route>
      <Route path={"/topicos/:category"}>{({ category }) => <Redirect to={`/tutoriaisdeia/topicos/${category}`} />}</Route>
      <Route path={"/pro"}><Redirect to="/tutoriaisdeia/pro" /></Route>
      <Route path={"/equipes"}><Redirect to="/tutoriaisdeia/equipes" /></Route>
      <Route path={"/biblioteca"}><Redirect to="/tutoriaisdeia/biblioteca" /></Route>
      <Route path={"/conteudo/:slug"}>{({ slug }) => <Redirect to={`/tutoriaisdeia/conteudo/${slug}`} />}</Route>
      <Route path={"/preview/:previewId"} component={ContentPreview} />
      <Route path={"/admin"} component={PublicationAdminEntry} />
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
      <Route path={"/p/:publicationSlug/admin/audiencia"} component={PublicationAudience} />
      <Route path={"/p/:publicationSlug/admin/analytics"} component={PublicationAnalytics} />
      <Route path={"/p/:publicationSlug/admin/acesso"} component={PublicationAccess} />
      <Route path={"/p/:publicationSlug/admin/historico"} component={PublicationAudit} />
      <Route path={"/p/:publicationSlug/admin/saude"} component={PublicationHealth} />
      <Route path={"/p/:publicationSlug/admin/exportar"} component={PublicationExport} />
      <Route path={"/p/:publicationSlug/admin/audiencia/relatorio"} component={PublicationAudienceReport} />
      <Route path={"/p/:publicationSlug/admin/equipe"} component={PublicationTeam} />
      <Route path={"/p/:publicationSlug/admin/autoras"} component={PublicationAuthorProfiles} />
      <Route path={"/p/:publicationSlug/preferencias"} component={ReaderNewsletterPreferences} />
      <Route path={"/p/:publicationSlug/biblioteca"} component={ReaderLibrary} />
      <Route path={"/p/:publicationSlug/conta"} component={ReaderAccount} />
      <Route path={"/p/:publicationSlug/pro"} component={PublicationOffers} />
      <Route path={"/p/:publicationSlug/arquivo"} component={PublicationArchive} />
      <Route path={"/p/:publicationSlug/autora/:authorUserId"} component={PublicationAuthorArchive} />
      <Route path={"/p/:publicationSlug/tags/:tagSlug"} component={PublicationTagArchive} />
      <Route path={"/p/:publicationSlug/admin/integracoes"} component={PublicationIntegrations} />
      <Route path={"/p/:publicationSlug/admin/tags"} component={PublicationTags} />
      <Route path={"/p/:publicationSlug/conteudo/:slug"} component={PublicationContentDetail} />
      <Route path={"/p/:publicationSlug/busca"} component={PublicationSearch} />
      <Route path={"/p/:publicationSlug/trilhas"} component={PublicationLearningPaths} />
      <Route path={"/p/:publicationSlug"} component={PublicationPublic} />
      <Route path={"/admin/publicacoes"}><Redirect to="/admin" /></Route>
      <Route path={"/admin/publicacoes/:publicationSlug/editor"}>{({ publicationSlug }) => <Redirect to={`/p/${publicationSlug}/admin/editor`} />}</Route>
      <Route path={"/admin/publicacoes/:publicationSlug/navegacao"}>{({ publicationSlug }) => <Redirect to={`/p/${publicationSlug}/admin/navegacao`} />}</Route>
      <Route path={"/admin/publicacoes/:publicationSlug/configuracoes"}>{({ publicationSlug }) => <Redirect to={`/p/${publicationSlug}/admin/configuracoes`} />}</Route>
      <Route path={"/admin/publicacoes/:publicationSlug/trilhas"}>{({ publicationSlug }) => <Redirect to={`/p/${publicationSlug}/admin/trilhas`} />}</Route>
      <Route path={"/admin/publicacoes/:publicationSlug"}>{({ publicationSlug }) => <Redirect to={`/p/${publicationSlug}/admin`} />}</Route>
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
