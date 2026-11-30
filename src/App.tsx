import { useState } from 'react';
import PortalNavigation from './components/PortalNavigation';
import Prototypes, { ProgressiveResults, TopicReadinessPrototypes } from './pages/Prototypes';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import './App.css';
import Dashboard from './dashboard/Dashboard';
import { assistantDashboardPath, dashboardViews } from './dashboard/dashboard-views';
import AssistantDashboard from './teacher-assistant/AssistantDashboard';
import { TestCreationVersions } from './task-creation/TestCreation';
import DashboardReportPage from './dashboard/DashboardReportPage';
import TodayDashboard from './pages/TodayDashboard';
import { DashboardPrototypes } from './pages/Prototypes';
import ClassWorkspace from './pages/ClassWorkspace';
import ClassDetail from './pages/ClassDetail';
import StudentsList from './pages/StudentsList';
import StudentDetail from './pages/StudentDetail';
import CreateTask from './pages/CreateTask';
import TaskDetail from './pages/TaskDetail';
import TaskReport from './pages/TaskReport';
import Stub from './pages/Stub';
import {HandwritingScenario} from './test-controls/HandwrittenResponses';
import TestControls from './test-controls/TestControls';
import AdaptiveResults from './test-controls/AdaptiveResults';
import PaperPlus, {PhoneCapture} from './paper-plus/PaperPlus';
import {paperTaskId} from './paper-plus/model';

function AppContent() {
  const location = useLocation();
  const pathname = location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const isDashboard = pathname === '/' || dashboardViews.some(view => view.path === pathname);
  const [navigationOverride, setNavigationOverride] = useState<{ pathname: string; collapsed: boolean } | null>(null);
  if (navigationOverride && navigationOverride.pathname !== pathname) setNavigationOverride(null);
  const collapsed = navigationOverride?.pathname === pathname ? navigationOverride.collapsed : !isDashboard;
  const isHandwriting = location.pathname === '/prototypes/handwritten-test-responses';
  const isPaper = location.pathname === '/prototypes/paper-plus' || location.pathname.includes(`/tasks/${paperTaskId}`);
  if (location.pathname === '/prototypes/paper-plus/phone') return <main className="main-content"><PhoneCapture/></main>;
  const isTest = ['/test-controls','/classes/class-test-controls/tasks/linear-equations-test','/tasks/linear-equations-test/report','/tasks/linear-equations-test'].includes(location.pathname);
  const isCustom=['/classes/class-progressive-results/tasks/linear-equations-custom','/tasks/linear-equations-custom/report','/tasks/linear-equations-custom'].includes(location.pathname);
  const isAdaptive=['/classes/class-progressive-results/tasks/linear-equations-adaptive','/tasks/linear-equations-adaptive/report','/tasks/linear-equations-adaptive'].includes(location.pathname);
  const isAssistant = pathname === assistantDashboardPath;
  const assistantClass = isAssistant ? new URLSearchParams(location.search).get('class') : null;
  const assistantSearch = assistantDashboardPath + '?view=search' + (assistantClass ? '&class=' + encodeURIComponent(assistantClass) : '');
  return (
    <div className={`portal-shell${collapsed ? ' nav-collapsed' : ''}`}>
      <PortalNavigation
        collapsed={collapsed}
        onToggle={() => setNavigationOverride({ pathname, collapsed: !collapsed })}
        searchPath={isAssistant ? assistantSearch : undefined}
      />
      {isPaper?<PaperPlus/>:/^\/classes\/[^/]+\/tasks\/[^/]+\/report$/.test(location.pathname)?<Routes><Route path="/classes/:classId/tasks/:taskId/report" element={<DashboardReportPage/>}/></Routes>:isHandwriting?<HandwritingScenario><TestControls key="handwriting"/></HandwritingScenario>:isAdaptive?<AdaptiveResults/>:isTest||isCustom?<TestControls key={isCustom?'custom':'test'} progressive={isCustom}/>:<main className="main-content">
        <Routes>
          <Route path="/prototypes/test-mode-creation" element={<TestCreationVersions/>}/>
          <Route path="/prototypes/topic-readiness-check-in" element={<TopicReadinessPrototypes/>}/>
          <Route path="/prototypes/progressive-results" element={<ProgressiveResults/>}/>
          <Route path="/prototypes/dashboards" element={<DashboardPrototypes/>}/>
          <Route path="/prototypes/dashboards/today" element={<TodayDashboard/>}/>
          <Route path={assistantDashboardPath} element={<AssistantDashboard/>}/>
          <Route path="/prototypes" element={<Prototypes />} />
          <Route path="/skills" element={<Stub page="Skills" />} />
          <Route path="/support" element={<Stub page="Live support" />} />
          <Route path="/test-controls" element={<TestControls />} />
          <Route path="/" element={<Dashboard />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/classes" element={<ClassWorkspace />} />
          <Route path="/classes/:classId/tasks/:taskId/report" element={<DashboardReportPage/>}/>
          <Route path="/classes/:classId/tasks" element={<ClassWorkspace tasks/>}/>
          <Route path="/classes/:classId" element={<ClassWorkspace />} />
          <Route path="/classes/:classId/tasks/:taskId" element={<ClassDetail />} />
          <Route path="/students" element={<StudentsList />} />
          <Route path="/students/:studentId" element={<StudentDetail />} />
          <Route path="/classes/:classId/students/:studentId" element={<StudentDetail />} />
          <Route path="/tasks/create" element={<CreateTask />} />
          <Route path="/tasks/:taskId" element={<TaskDetail />} />
          <Route path="/tasks/:taskId/report" element={<TaskReport />} />
          <Route path="/templates" element={<Stub page="Task Templates" />} />
          <Route path="/textbook" element={<Stub page="Textbook & Search" />} />
          <Route path="/notifications" element={<Stub page="Notifications" />} />
          <Route path="/profile" element={<Stub page="Profile/Admin" />} />
        </Routes>
      </main>}
    </div>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
