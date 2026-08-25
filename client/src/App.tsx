import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Redirect, Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import ContentDetail from "./pages/ContentDetail";
import PublicationContentDetail from "./pages/PublicationContentDetail";
import ContentPreview from "./pages/ContentPreview";
import Home from "./pages/Home";
import { LearningPathDetailPage, LearningPathsPage, TopicDetailPage, TopicsPage } from "./pages/LearningPaths";
import PublicationPublic from "./pages/PublicationPublic";
import { PublicationManager, PublicationWorkspace } from "./pages/PublicationManager";
import PublicationEditor from "./pages/PublicationEditor";
import PublicationContentManager from "./pages/PublicationContentManager";
import PublicationNavigation from "./pages/PublicationNavigation";
import PublicationLearningPaths from "./pages/PublicationLearningPaths";
import PublicationSettings from "./pages/PublicationSettings";
import PublicationSearch from "./pages/PublicationSearch";
import PublicationAudience from "./pages/PublicationAudience";
import PublicationTags from "./pages/PublicationTags";
import PublicationPathsAdmin from "./pages/PublicationPathsAdmin";
import PublicationTemplates from "./pages/PublicationTemplates";
import PublicationAdminEntry from "./pages/PublicationAdminEntry";
import PublicationSchedule from "./pages/PublicationSchedule";
import News from "./pages/News";
import { GuidesPage, ProPage, TeamsPage } from "./pages/SitePages";
import WorkflowLibrary from "./pages/WorkflowLibrary";

function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/news"} component={News} />
      <Route path={"/guias"} component={GuidesPage} />
      <Route path={"/workflows"} component={WorkflowLibrary} />
      <Route path={"/trilhas"} component={LearningPathsPage} />
      <Route path={"/trilhas/:slug"} component={LearningPathDetailPage} />
      <Route path={"/topicos"} component={TopicsPage} />
      <Route path={"/topicos/:category"} component={TopicDetailPage} />
      <Route path={"/pro"} component={ProPage} />
      <Route path={"/equipes"} component={TeamsPage} />
      <Route path={"/conteudo/:slug"} component={ContentDetail} />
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
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
