import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import ManagerDashboard from "./pages/ManagerDashboard";
import SupervisorTasks from "./pages/SupervisorTasks";
import StoreManagement from "./pages/StoreManagement";
import TaskCreation from "./pages/TaskCreation";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/manager/dashboard"} component={ManagerDashboard} />
      <Route path={"/manager/stores"} component={StoreManagement} />
      <Route path={"/manager/tasks"} component={TaskCreation} />
      <Route path={"/supervisor/tasks"} component={SupervisorTasks} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
