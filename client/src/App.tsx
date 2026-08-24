import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Admin from "./pages/Admin";
import ContentDetail from "./pages/ContentDetail";
import PublicationContentDetail from "./pages/PublicationContentDetail";
import ContentPreview from "./pages/ContentPreview";
import Home from "./pages/Home";
import { LearningPathDetailPage, LearningPathsPage, TopicDetailPage, TopicsPage } from "./pages/LearningPaths";
import LearningPathsAdmin from "./pages/LearningPathsAdmin";
import PublicationPublic from "./pages/PublicationPublic";
import { PublicationManager, PublicationWorkspace } from "./pages/PublicationManager";
import PublicationEditor from "./pages/PublicationEditor";
import PublicationNavigation from "./pages/PublicationNavigation";
import PublicationLearningPaths from "./pages/PublicationLearningPaths";
import PublicationSettings from "./pages/PublicationSettings";
import PublicationPathsAdmin from "./pages/PublicationPathsAdmin";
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
      <Route path={"/admin"} component={Admin} />
      <Route path={"/admin/publicacoes"} component={PublicationManager} />
      <Route path={"/admin/publicacoes/:publicationSlug/editor"} component={PublicationEditor} />
      <Route path={"/admin/publicacoes/:publicationSlug/navegacao"} component={PublicationNavigation} />
      <Route path={"/admin/publicacoes/:publicationSlug/configuracoes"} component={PublicationSettings} />
      <Route path={"/admin/publicacoes/:publicationSlug/trilhas"} component={PublicationPathsAdmin} />
      <Route path={"/admin/publicacoes/:publicationSlug"} component={PublicationWorkspace} />
      <Route path={"/admin/trilhas"} component={LearningPathsAdmin} />
      <Route path={"/p/:publicationSlug"} component={PublicationPublic} />
      <Route path={"/p/:publicationSlug/trilhas"} component={PublicationLearningPaths} />
      <Route path={"/p/:publicationSlug/conteudo/:slug"} component={PublicationContentDetail} />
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
