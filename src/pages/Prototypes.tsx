import { Link } from 'react-router-dom';
import { assistantDashboardPath, dashboardViews } from '../dashboard/dashboard-views';
import './prototype-hub.css';

const sections = [
  { title: 'Exploration', links: [
    { title: 'Teaching assistant', path: assistantDashboardPath, description: 'Turn a check-in into targeted practice, then see what students learned.' },
    { title: 'Dashboard explorations', path: '/prototypes/dashboards', description: 'Compare My classes, Today and the teaching assistant dashboard.' },
    { title: 'Handwritten test responses', path: '/prototypes/handwritten-test-responses', description: 'Compare typed, handwritten and mixed submissions in student scorecards.' },
  ] },
  { title: 'In Progress', links: [
    { title: 'Test Mode task creation', path: '/prototypes/test-mode-creation', description: 'Create, assign and open a test. Compare the current, near-term and future flows.' },
    { title: 'Paper+ · Offline work', path: '/prototypes/paper-plus', description: 'Collect paper work, match pages to students and mark a class batch.' },
    { title: 'Textbook Mastery', path: '/classes/dash-7a?tab=textbook&demo=sequence', description: 'Review teaching order, mastery and proficiency, and build targeted tasks.' },
    { title: 'Test controls', path: '/classes/class-test-controls/tasks/linear-equations-test', description: 'Explore four report layouts and controls for individual students and groups.' },
    { title: 'Progressive results', path: '/prototypes/progressive-results', description: 'Set up work after the due date and compare due-date and latest results.' },
    { title: 'Topic Readiness Check-in', path: '/prototypes/topic-readiness-check-in', description: 'Explore two classes, readiness evidence and student scorecards.' },
  ] },
  { title: 'Closed', links: [] },
];

export default function Prototypes() {
  return <div className="prototype-page prototype-hub">
    <h1>Prototypes</h1>
    <p>Explore and share ideas for the teacher experience.</p>
    <div className="prototype-columns">
      {sections.map(({ title, links }, index) => <section key={title} aria-labelledby={'prototype-section-' + index}>
        <h2 id={'prototype-section-' + index}>{title}</h2>
        {links.length ? <ul>{links.map(item => <li key={item.path}>
          <Link to={item.path}>
            <span><strong>{item.title}</strong><small>{item.description}</small></span>
            <span aria-hidden="true">↗</span>
          </Link>
        </li>)}</ul> : <p className="prototype-empty">No closed prototypes yet.</p>}
      </section>)}
    </div>
  </div>;
}

export function ProgressiveResults(){return <div className="prototype-page"><Link to="/prototypes">← Prototypes</Link><h1>Progressive results</h1><p>Explore results before the due date, during the extension window, and after expiry.</p><div className="prototype-list"><Link className="prototype-card" to="/dashboard?createPractice=true"><div><h2>Create a Custom task</h2><p>Set the due date and decide whether students can work after it.</p></div><span>Start walkthrough →</span></Link><Link className="prototype-card" to="/classes/class-progressive-results/tasks/linear-equations-custom"><div><h2>Custom task</h2><p>Compare the marks at the due date with the latest results.</p></div><span>Open prototype →</span></Link><Link className="prototype-card" to="/classes/class-progressive-results/tasks/linear-equations-adaptive"><div><h2>Adaptive task</h2><p>Compare mastery at the due date with the latest mastery.</p></div><span>Open prototype →</span></Link></div></div>}

export function DashboardPrototypes() {
  return <div className="prototype-page">
    <Link to="/prototypes">← Prototypes</Link>
    <h1>Dashboard explorations</h1>
    <p>Choose a dashboard view.</p>
    <div className="prototype-list">{dashboardViews.map(view =>
      <Link className="prototype-card" to={view.path} key={view.path}>
        <div><h2>{view.title}</h2><p>{view.description}</p></div><span>Open dashboard →</span>
      </Link>
    )}</div>
  </div>;
}

export function TopicReadinessPrototypes(){return <div className="prototype-page"><Link to="/prototypes">← Prototypes</Link><h1>Topic Readiness Check-in</h1><p>Explore two class profiles. In either report, use Summary layout to compare Version 2 and Version 3. Switch between Task snapshot and Latest evidence to compare readiness over time.</p><div className="prototype-list">{[{id:'a',title:'Building prerequisite foundations',description:'A class with widespread prerequisite gaps. Explore targeted support, limited evidence and strong task results that can mask low readiness.'},{id:'b',title:'Mixed readiness, stronger foundations',description:'A class with more established skills. Compare students ready before starting, remaining prerequisite gaps and growth after the check-in.'}].map(s=><Link key={s.id} className="prototype-card" to={`/classes/class-${s.id}/tasks/task-class-${s.id}-1/report`}><div><h2>{s.title}</h2><p>{s.description}</p></div><span>Open prototype →</span></Link>)}</div></div>}
