import {PrototypeBack} from '../test-controls/PrototypeNavigation';
import '../test-controls/report-controls.css';
import { useLocation, useNavigate } from 'react-router-dom';
import { dashboardViews } from './dashboard-views';

export default function DashboardSwitcher() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return <div className="dashboard-prototype-switch">
    <PrototypeBack to="/prototypes/dashboards"/>
    <label>View <select aria-label="Dashboard prototype" value={pathname === '/' ? '/dashboard' : pathname} onChange={event => navigate(event.target.value)}>
      {dashboardViews.map(view => <option key={view.path} value={view.path}>{view.title}</option>)}
    </select></label>
  </div>;
}
