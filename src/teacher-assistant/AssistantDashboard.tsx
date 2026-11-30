import {StudentColumnSort} from '../components/StudentColumnSort';
import {sortStudentsByName,studentSortDirection} from '../components/student-name-sort';
import {DisplayAvatar} from '../test-controls/TableDisplay';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import DashboardSwitcher from '../dashboard/DashboardSwitcher';
import { ClassAvatar, Icon } from '../dashboard/Dashboard';
import { inBucket, loadDashboard } from '../dashboard/model';
import type { DashboardClass } from '../dashboard/model';
import { canAssign, classCode, followUpFor, initialState, loadState, matchesTopic, saveState, scenarioFor, searchClassCodes, searchIntent } from './model';
import type { DemoState, Draft, Scenario, SearchIntent } from './model';
import './assistant-dashboard.css';

type View = 'dashboard' | 'evidence' | 'draft' | 'results' | 'search';
type ClassEntry = { item: DashboardClass; scenario: Scenario | null; state: DemoState | null };
type ScenarioEntry = { item: DashboardClass; scenario: Scenario; state: DemoState };

const exampleQueries = [
  'Which classes need attention?',
  'Compare readiness in 7A and 7C',
  'Find the fractions check-in',
  'Who still needs help after the warm-up?',
];

function hasScenario(entry: ClassEntry): entry is ScenarioEntry {
  return Boolean(entry.scenario && entry.state);
}

function viewLink(view: View, classId?: string, query?: string) {
  const params = new URLSearchParams();
  if (view !== 'dashboard') params.set('view', view);
  if (classId) params.set('class', classId);
  if (query) params.set('q', query);
  return '?' + params.toString();
}

function classLink(id: string) {
  return '/classes/' + encodeURIComponent(id);
}

const countLabel = (count: number, noun: string) => count + ' ' + noun + (count === 1 ? '' : 's');

export default function AssistantDashboard() {
  const [params, setParams] = useSearchParams();
  const [classes] = useState(() => loadDashboard().filter(item => item.teacher === 'Sarah Mitchell')
    .sort((a, b) => a.year - b.year || a.name.localeCompare(b.name))
    .map(item => ({ item, scenario: scenarioFor(item) })));
  const [states, setStates] = useState(() => Object.fromEntries(classes.flatMap(({ item, scenario }) => scenario ? [[item.id, loadState(scenario)]] : [])) as Record<string, DemoState>);
  const entries = classes.map(entry => ({ ...entry, state: states[entry.item.id] ?? null }));
  const query = params.get('q') ?? '';
  const heading = useRef<HTMLHeadingElement>(null);
  const previousLocation = useRef<string | null>(null);
  const requestedView = params.get('view');
  const selected = entries.find(entry => entry.item.id === params.get('class'));
  const taskView = requestedView === 'evidence' || requestedView === 'draft' || requestedView === 'results';
  // Earlier links to the single-class walkthrough resolve to 7B.
  const active = selected ?? (taskView && !params.has('class') ? entries.find(entry => entry.item.id === 'dash-7b') : undefined);
  const view = taskView || requestedView === 'search' ? requestedView : 'dashboard';
  const detail = active && hasScenario(active) ? active : null;
  const locationKey = view + ':' + (active?.item.id ?? '');

  useEffect(() => {
    if (previousLocation.current !== null && previousLocation.current !== locationKey) heading.current?.focus();
    previousLocation.current = locationKey;
  }, [locationKey]);

  function changeClass(classId: string) {
    if (view === 'search') setParams({ view, ...(classId ? { class: classId } : {}), ...(query ? { q: query } : {}) });
    else setParams(classId ? { class: classId } : {});
  }

  function search(text: string) {
    const cleaned = text.trim();
    setParams({ view: 'search', ...(active ? { class: active.item.id } : {}), ...(cleaned ? { q: cleaned } : {}) });
  }

  function update(entry: ScenarioEntry, next: DemoState) {
    saveState(entry.scenario, next);
    setStates(current => ({ ...current, [entry.item.id]: next }));
  }

  function assign(event: FormEvent<HTMLFormElement>, entry: ScenarioEntry) {
    event.preventDefault();
    const { state, item } = entry;
    if (state.assignment || !canAssign(state.draft)) return;
    update(entry, { ...state, assignment: { ...state.draft, title: state.draft.title.trim() } });
    setParams({ view: 'results', class: item.id });
  }

  const pageTitle = view === 'evidence' ? detail?.scenario.title ?? 'Check-in evidence' : view === 'draft' ? 'Review warm-up'
    : view === 'results' ? 'Follow-up' : view === 'search' ? 'Search & ask' : active?.item.name ?? 'My classes';

  return <div className="dash-page assistant-dashboard">
    <DashboardSwitcher/>
    <div className="ta-shell">
      <header className="ta-header">
        <div>
          <nav className="ta-breadcrumb" aria-label="Dashboard location">
            {(view !== 'dashboard' || active) && <><Link to={viewLink('dashboard')}>My classes</Link><Icon name="chevron"/></>}
            <span>{active?.item.name ?? 'Teacher dashboard'}</span>
          </nav>
          <h1 ref={heading} tabIndex={-1}>{pageTitle}</h1>
        </div>
        <form className="ta-search" role="search" onSubmit={event => {
          event.preventDefault();
          search(String(new FormData(event.currentTarget).get('query') ?? ''));
        }}>
          <label htmlFor="teacher-assistant-query"><Icon name="focus"/> Search &amp; ask</label>
          <div>
            <input key={locationKey + query} id="teacher-assistant-query" name="query" type="search" defaultValue={query} placeholder="Find a task or ask what’s next"/>
            <button type="submit" aria-label="Search or ask">Go <span aria-hidden="true">↗</span></button>
          </div>
        </form>
      </header>

      <label className="ta-scope">{view === 'search' ? 'Search scope' : 'Class view'}
        <select value={active?.item.id ?? ''} onChange={event => changeClass(event.target.value)}>
          <option value="">All my classes</option>
          {entries.map(({ item }) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>

      <div className="ta-layout">
        <div className="ta-main">
          {view === 'dashboard' && (active ? <ClassOverview entry={active}/> : <RosterOverview entries={entries}/>)}
          {taskView && !detail && <section className="ta-panel"><h2>No check-in evidence available</h2><p>Choose a class with a readiness check-in to see its evidence and follow-up.</p><div className="ta-actions"><Link className="ta-button" to={viewLink('dashboard')}>See all my classes</Link></div></section>}
          {view === 'evidence' && detail && <Evidence key={detail.item.id} entry={detail}/>}
          {view === 'draft' && detail && (detail.state.assignment
            ? <section className="ta-panel"><h2>{detail.state.assignment.title}</h2><p>This demo warm-up has been assigned.</p><Link className="ta-button ta-primary" to={viewLink('results', detail.item.id)}>Open follow-up</Link></section>
            : <WarmUp key={detail.item.id} scenario={detail.scenario} draft={detail.state.draft} onChange={draft => update(detail, { ...detail.state, draft })} onAssign={event => assign(event, detail)}/>)}
          {view === 'results' && detail && <Results key={detail.item.id} entry={detail} onReveal={() => update(detail, { ...detail.state, resultsVisible: true })}/>}
          {view === 'search' && <SearchResults query={query} entries={active ? [active] : entries} scoped={Boolean(active)} onSearch={search}/>}
        </div>
        <aside className="ta-rail" aria-label={active ? 'Class context' : 'Teaching roster'}>
          {active ? <ClassContext entry={active} view={view}/> : <RosterContext entries={entries}/>}
        </aside>
      </div>

      <footer className="ta-footer">
        <span>Prototype · Sample readiness data and simulated search and follow-up. Assignments stay in this browser.</span>
        {detail && <button type="button" onClick={() => { update(detail, initialState(detail.scenario)); setParams({ class: detail.item.id }); }}>Reset {classCode(detail.item)} walkthrough</button>}
      </footer>
    </div>
  </div>;
}

function classStatus(entry: ClassEntry) {
  if (entry.state?.resultsVisible) return 'Follow-up ready';
  if (entry.state?.assignment) return 'Awaiting follow-up';
  if (entry.scenario?.targetLearners.length) return 'Warm-up suggested';
  if (entry.scenario) return 'Check-in reviewed';
  if (!entry.item.students.length) return 'No students yet';
  if (!entry.item.tasks.length) return 'No task evidence yet';
  const due = entry.item.tasks.filter(task => inBucket(task, 'Due soon')).length;
  return due ? countLabel(due, 'task') + ' due soon' : entry.item.focus?.pace ?? 'Class activity available';
}

function RosterContext({ entries }: { entries: ClassEntry[] }) {
  const awaiting = entries.filter(entry => entry.state?.assignment && !entry.state.resultsVisible).length;
  const dueSoon = entries.reduce((count, entry) => count + entry.item.tasks.filter(task => inBucket(task, 'Due soon')).length, 0);
  return <section className="ta-panel ta-class">
    <h2>Across your classes</h2>
    <dl>
      <div><dt>Classes</dt><dd>{entries.length}</dd></div>
      <div><dt>Tasks due soon</dt><dd>{dueSoon}</dd></div>
      <div><dt>Warm-ups awaiting follow-up</dt><dd>{awaiting}</dd></div>
    </dl>
  </section>;
}

function RosterOverview({ entries }: { entries: ClassEntry[] }) {
  const priorities = entries.filter(hasScenario)
    .filter(entry => entry.state.resultsVisible || (!entry.state.assignment && entry.scenario.targetLearners.length > 0))
    .sort((a, b) => Number(b.state.resultsVisible) - Number(a.state.resultsVisible) || b.scenario.targetLearners.length - a.scenario.targetLearners.length);

  return <>
    <section aria-labelledby="ta-priority">
      <h2 id="ta-priority">Worth a look today</h2>
      {priorities.length ? <div className="ta-priorities">{priorities.map(entry => <PriorityCard key={entry.item.id} entry={entry}/>)}</div>
        : <div className="ta-panel"><p>No warm-ups or follow-up results need review right now.</p></div>}
    </section>
    <section className="ta-panel ta-activity">
      <h2>Class activity</h2>
      {entries.map(entry => <Link key={entry.item.id} to={viewLink('dashboard', entry.item.id)}>
        <ClassAvatar item={entry.item}/><span><strong>{entry.item.name}</strong><small>{entry.item.focus?.topic ?? 'No topic focus'} · {classStatus(entry)}</small></span><Icon name="chevron"/>
      </Link>)}
    </section>
  </>;
}

function PriorityCard({ entry }: { entry: ScenarioEntry }) {
  const { scenario, state: { assignment, resultsVisible }, item } = entry;
  const rows = resultsVisible && assignment ? followUpFor(scenario, assignment) : [];
  const compared = rows.filter(row => row.before !== null && row.after !== null);
  const improved = compared.filter(row => row.before !== null && row.after !== null && row.after > row.before).length;
  const title = resultsVisible ? 'Warm-up follow-up is ready' : assignment ? 'Warm-up assigned'
    : countLabel(scenario.targetLearners.length, 'student') + ' could use a warm-up';

  return <article className="ta-feature">
    <p className="ta-context"><Icon name={assignment ? 'progress' : 'focus'}/>{item.name} · {scenario.skill}</p>
    <h3>{title}</h3>
    <p>{resultsVisible
      ? compared.length ? improved + ' of ' + compared.length + ' students with comparable results improved.' : 'Open the results to see available responses.'
      : assignment ? countLabel(assignment.recipients.length, 'student') + ' assigned to ' + assignment.title + '.'
      : 'The same students ' + scenario.observed + ' on two check-in questions. ' + scenario.practice}</p>
    <div className="ta-actions">
      <Link className="ta-button ta-primary" to={viewLink(assignment ? 'results' : 'draft', item.id)}>{assignment ? 'Open follow-up' : 'Review warm-up'} <span aria-hidden="true">→</span></Link>
      <Link className="ta-button" to={viewLink('evidence', item.id)}>See the evidence</Link>
    </div>
  </article>;
}

function ClassOverview({ entry }: { entry: ClassEntry }) {
  const { item, scenario, state } = entry;
  return <>
    {hasScenario(entry) && (entry.scenario.targetLearners.length > 0 || state?.assignment)
      ? <section><h2>Worth a look today</h2><PriorityCard entry={entry}/></section>
      : <section className="ta-panel">
        <h2>{classStatus(entry)}</h2>
        <p>{scenario ? 'No shared gap appeared on the check-in items. Review the responses and see who still needs to attempt the check-in.'
          : !item.students.length ? 'Add students to start collecting readiness evidence.'
          : 'There is no sample readiness evidence for a targeted warm-up in this class. You can still review its existing tasks and textbook progress.'}</p>
        <div className="ta-actions">{scenario
          ? <Link className="ta-button ta-primary" to={viewLink('evidence', item.id)}>See the evidence</Link>
          : <Link className="ta-button ta-primary" to={classLink(item.id)}>Open class</Link>}</div>
      </section>}
    <section className="ta-panel ta-activity">
      <h2>Recent class activity</h2>
      {scenario && <Link to={viewLink('evidence', item.id)}><Icon name="checkin"/><span><strong>{scenario.title}</strong><small>{scenario.attemptedLearners.length} of {item.students.length} attempted</small></span><Icon name="chevron"/></Link>}
      {state?.assignment && <Link to={viewLink('results', item.id)}><Icon name="task"/><span><strong>{state.assignment.title}</strong><small>{countLabel(state.assignment.recipients.length, 'student')} assigned</small></span><Icon name="chevron"/></Link>}
      {item.tasks.slice(0, 3).map(task => <Link key={task.id} to={classLink(item.id) + '/tasks/' + encodeURIComponent(task.id) + '/report'}><Icon name="task"/><span><strong>{task.title}</strong><small>{task.type} · {task.result !== null ? task.result + '% class result' : task.completed ? 'Complete' : 'Active'}</small></span><Icon name="chevron"/></Link>)}
      {!scenario && !item.tasks.length && <p>No tasks to show yet.</p>}
      <div className="ta-actions"><Link className="ta-button" to={classLink(item.id) + '/tasks'}>All class tasks</Link></div>
    </section>
  </>;
}

function ClassContext({ entry, view }: { entry: ClassEntry; view: View }) {
  const { item, scenario, state } = entry;
  return <>
    <section className="ta-panel ta-class">
      <div className="ta-class-heading"><ClassAvatar item={item}/><div><h2>{item.name}</h2><p>Year {item.year} · {countLabel(item.students.length, 'student')}</p></div></div>
      <dl><div><dt>Topic focus</dt><dd>{item.focus?.topic ?? 'None selected'}</dd></div>
        {item.focus && <><div><dt>Focus progress</dt><dd>{item.focus.done} of {item.focus.total}</dd></div><div><dt>Pacing</dt><dd>{item.focus.pace}</dd></div></>}
        {scenario && <div><dt>Coming next</dt><dd>{scenario.nextTopic}</dd></div>}
      </dl>
    </section>
    {hasScenario(entry) && <section className="ta-panel ta-trail">
      <h2>From check-in to follow-up</h2>
      <ol>
        <li><Link to={viewLink('evidence', item.id)} aria-current={view === 'evidence' ? 'page' : undefined}><Icon name="checkin"/><span>Readiness check-in<small>{entry.scenario.attemptedLearners.length} of {item.students.length} attempted</small></span></Link></li>
        {(entry.scenario.targetLearners.length > 0 || state?.assignment) && <>
          <li><Link to={viewLink('dashboard', item.id)} aria-current={view === 'dashboard' ? 'page' : undefined}><Icon name="focus"/><span>Recommendation<small>{entry.scenario.targetLearners.length} students to review</small></span></Link></li>
          <li><Link to={viewLink(state?.assignment ? 'results' : 'draft', item.id)} aria-current={view === 'draft' ? 'page' : undefined}><Icon name="task"/><span>Targeted warm-up<small>{state?.assignment ? 'Assigned in this demo' : 'Draft ready'}</small></span></Link></li>
          <li><Link to={viewLink('results', item.id)} aria-current={view === 'results' ? 'page' : undefined}><Icon name="progress"/><span>Follow-up<small>{state?.resultsVisible ? 'Sample results available' : state?.assignment ? 'Awaiting results' : 'After the warm-up'}</small></span></Link></li>
        </>}
      </ol>
    </section>}
  </>;
}

function Evidence({ entry }: { entry: ScenarioEntry }) {
  const [studentSort, setStudentSort] = useState('');
  const { scenario, item, state } = entry;
  const { className, skill, attemptedLearners, targetLearners, waitingLearners, learners, items: checkInItems } = scenario;
  const destination = state.assignment ? 'results' : 'draft';
  return <section className="ta-panel">
    <p className="ta-context"><Icon name="checkin"/>{className} · {skill}</p>
    <h2>What the check-in showed</h2>
    <p>{attemptedLearners.length} of {learners.length} students attempted the check-in. {targetLearners.length ? 'The same ' + targetLearners.length + ' students ' + scenario.observed + ' on both items.' : 'Every student who attempted these two items answered both correctly.'}</p>
    <div className="ta-evidence-grid">
      {checkInItems.map(item => <article key={item.label}>
        <strong>{item.label}</strong>
        <h3>{item.prompt}</h3>
        <p>{targetLearners.length > 0 && <>Common error <b>{item.commonResponse}</b> <span>·</span> </>}Expected <b>{item.answer}</b></p>
      </article>)}
    </div>
    {targetLearners.length > 0 && <><p className="ta-teaching-note"><strong>Teaching suggestion</strong> {scenario.suggestion}</p>
    <details className="ta-details">
      <summary>Review responses from {targetLearners.length} students</summary>
      <table className="ta-table">
        <thead><tr><th scope="col" aria-sort={studentSortDirection(studentSort)}><StudentColumnSort value={studentSort} onChange={setStudentSort}>Student {targetLearners.length}</StudentColumnSort></th>{checkInItems.map(item => <th key={item.label} scope="col">{item.label}</th>)}</tr></thead>
        <tbody>{sortStudentsByName(targetLearners, studentSort, student => student.name).map(learner => <tr key={learner.id}><th scope="row"><span className="student-column-name"><DisplayAvatar name={learner.name}/>{learner.name}</span></th>{learner.responses?.map((response, index) => <td key={checkInItems[index].label}>{response}</td>)}</tr>)}</tbody>
      </table>
    </details></>}
    {waitingLearners.length > 0 && <details className="ta-details">
      <summary>{waitingLearners.length} students haven’t attempted the check-in</summary>
      <p>{waitingLearners.map(learner => learner.name).join(', ')}.</p>
    </details>}
    <div className="ta-actions">
      {(targetLearners.length > 0 || state.assignment) && <Link className="ta-button ta-primary" to={viewLink(destination, item.id)}>{destination === 'draft' ? 'Review warm-up' : 'Open follow-up'}</Link>}
      <Link className="ta-button" to={viewLink('search', item.id)}>Ask about this check-in</Link>
    </div>
  </section>;
}

function WarmUp({ scenario, draft, onChange, onAssign }: { scenario: Scenario; draft: Draft; onChange: (draft: Draft) => void; onAssign: (event: FormEvent<HTMLFormElement>) => void }) {
  const { className, learners, targetLearners, bank: questionBank } = scenario;
  const targetIds = targetLearners.map(learner => learner.id);
  const isSuggested = draft.recipients.length === targetIds.length && targetIds.every(id => draft.recipients.includes(id));

  return <form className="ta-panel ta-draft" onSubmit={onAssign}>
    <p className="ta-context"><Icon name="task"/>{className} · Targeted practice</p>
    <label className="ta-field">Task name<input required value={draft.title} onChange={event => onChange({ ...draft, title: event.target.value })}/></label>
    <fieldset>
      <legend>Students</legend>
      <p className="ta-field-note">{countLabel(draft.recipients.length, 'student')} selected{isSuggested ? ' from the readiness check-in' : ''}.</p>
      <div className="ta-actions">
        {targetIds.length > 0 && <button className="ta-button" type="button" aria-pressed={isSuggested} onClick={() => onChange({ ...draft, recipients: targetIds })}>Suggested group</button>}
        <button className="ta-button" type="button" aria-pressed={draft.recipients.length === learners.length} onClick={() => onChange({ ...draft, recipients: learners.map(learner => learner.id) })}>Whole class</button>
      </div>
      <details className="ta-details">
        <summary>Edit student selection</summary>
        <div className="ta-learner-grid">
          {learners.map(learner => <label key={learner.id}>
            <input type="checkbox" checked={draft.recipients.includes(learner.id)} onChange={event => onChange({
              ...draft, recipients: event.target.checked ? [...draft.recipients, learner.id] : draft.recipients.filter(id => id !== learner.id),
            })}/><span>{learner.name}</span>
          </label>)}
        </div>
      </details>
    </fieldset>
    <fieldset>
      <legend>Questions</legend>
      <p className="ta-field-note">{countLabel(draft.questions.length, 'question')} selected. Choose the items you want students to see.</p>
      <div className="ta-questions">
        {questionBank.map(question => <div key={question.id}>
          <label>
            <input type="checkbox" checked={draft.questions.includes(question.id)} onChange={event => onChange({
              ...draft, questions: event.target.checked ? [...draft.questions, question.id] : draft.questions.filter(id => id !== question.id),
            })}/>
            <span><strong>{question.prompt}</strong><small>{question.purpose}</small></span>
          </label>
          <details><summary>Answer</summary><p>{question.answer}</p></details>
        </div>)}
      </div>
    </fieldset>
    <div className="ta-actions">
      <button className="ta-button ta-primary" type="submit" disabled={!canAssign(draft)}>Assign demo warm-up</button>
      <Link className="ta-button" to={viewLink('evidence', scenario.classId)}>See the evidence</Link>
    </div>
  </form>;
}

function Results({ entry, onReveal }: { entry: ScenarioEntry; onReveal: () => void }) {
  const [studentSort, setStudentSort] = useState('');
  const { scenario, state: { assignment, resultsVisible: visible } } = entry;
  const { className, classId } = scenario;
  if (!assignment) return <section className="ta-panel"><h2>Follow-up starts after assignment</h2><p>Review the warm-up and assign it to the students you want to check again.</p><div className="ta-actions"><Link className="ta-button ta-primary" to={viewLink('draft', classId)}>Review warm-up</Link></div></section>;
  const results = visible ? followUpFor(scenario, assignment) : [];
  const sampled = results.filter(row => row.after !== null);
  const comparable = sampled.filter(row => row.before !== null);
  const improved = comparable.filter(row => row.before !== null && row.after !== null && row.before < row.after).length;

  return <section className="ta-panel">
    <p className="ta-context"><Icon name="progress"/>{className} · {visible ? 'Sample results' : 'Awaiting follow-up'}</p>
    <h2>{assignment.title}</h2>
    <p>{countLabel(assignment.recipients.length, 'student')} assigned · {countLabel(assignment.questions.length, 'practice question')}</p>
    {visible ? <>
      <p className="ta-teaching-note" role="status"><strong>{comparable.length ? improved + ' of ' + comparable.length + ' with comparable results improved' : 'No comparable results yet'}</strong> {sampled.length} of {results.length} assigned students answered two follow-up items on the same skill.</p>
      <details className="ta-details"><summary>Show the follow-up questions</summary>{scenario.followUpItems.map(question => <p key={question.prompt}>{question.prompt} Answer: {question.answer}.</p>)}</details>
      <table className="ta-table">
        <thead><tr><th scope="col" aria-sort={studentSortDirection(studentSort)}><StudentColumnSort value={studentSort} onChange={setStudentSort}>Student {results.length}</StudentColumnSort></th><th scope="col">Check-in</th><th scope="col">Follow-up</th><th scope="col">Next step</th></tr></thead>
        <tbody>{sortStudentsByName(results, studentSort, student => student.name).map(row => <tr key={row.id}>
          <th scope="row"><span className="student-column-name"><DisplayAvatar name={row.name}/>{row.name}</span></th><td>{row.before === null ? '—' : row.before + '/2'}</td><td>{row.after === null ? '—' : row.after + '/2'}</td>
          <td>{row.after === null ? 'Check in' : row.after < 2 ? 'Review the error' : 'Ready to move on'}</td>
        </tr>)}</tbody>
      </table>
      <div className="ta-actions"><Link className="ta-button" to={viewLink('search', classId, 'Who still needs help after the warm-up?')}>Ask who still needs help</Link><Link className="ta-button" to={viewLink('evidence', scenario.classId)}>Open original check-in</Link></div>
    </> : <>
      <p>Reveal the sample responses to compare the same skill before and after the warm-up.</p>
      <div className="ta-actions"><button className="ta-button ta-primary" type="button" onClick={onReveal}>Reveal sample results</button></div>
    </>}
  </section>;
}

function SearchResults({ query, entries, scoped, onSearch }: { query: string; entries: ClassEntry[]; scoped: boolean; onSearch: (query: string) => void }) {
  const text = query.toLowerCase();
  const codes = searchClassCodes(query);
  const named = entries.filter(({ item }) => codes.includes(classCode(item).toLowerCase()) || text.includes(item.name.toLowerCase()));
  const candidates = codes.length || named.length ? named : entries;
  const intent = searchIntent(query);
  const attention = /\b(attention|needs? help)\b/.test(text) && intent === 'evidence' && !named.length;
  const scenarios = candidates.filter(hasScenario).filter(entry => matchesTopic(query, entry.scenario))
    .filter(entry => !attention || (entry.scenario.targetLearners.length > 0 && !entry.state.assignment))
    .filter(entry => intent !== 'draft' || entry.scenario.targetLearners.length > 0 || entry.state.assignment)
    .filter(entry => intent !== 'results' || entry.scenario.targetLearners.length > 0 || entry.state.assignment);
  const taskQuery = text.replace(/^\s*(find|open|show me|search for)\s+(the\s+)?/, '').trim().replace(/[?.]+$/, '');
  const matchingTasks = query && taskQuery.length > 2 ? candidates.flatMap(({ item }) => item.tasks
    .filter(task => task.title.toLowerCase().includes(taskQuery))
    .map(task => ({ item, task }))) : [];
  const classOnly = named.filter(entry => intent === 'unknown' || !hasScenario(entry));
  const showScenarios = intent !== 'unknown' && scenarios.length > 0;
  const prompts = scoped ? ['Find the readiness check-in', 'What can I do in five minutes?', exampleQueries[3]] : exampleQueries;

  return <>
    <section className="ta-panel" aria-label="Example searches">
      <p className="ta-context">Searching {scoped ? entries[0]?.item.name : 'all my classes'}</p>
      <div className="ta-actions">{prompts.map(example => <button className="ta-button" key={example} type="button" onClick={() => onSearch(example)}>{example}</button>)}</div>
    </section>
    {query && <section className="ta-panel ta-search-result" aria-live="polite">
      <p className="ta-context">Results for “{query}”</p>
      {showScenarios && <div className="ta-result-list">{scenarios.map(entry => <SearchMatch key={entry.item.id} entry={entry} intent={intent}/>)}</div>}
      {matchingTasks.length > 0 && <div className="ta-activity">
        <h2>Matching tasks</h2>
        {matchingTasks.map(({ item, task }) => <Link key={item.id + ':' + task.id} to={classLink(item.id) + '/tasks/' + encodeURIComponent(task.id) + '/report'}>
          <Icon name="task"/><span><strong>{task.title}</strong><small>{item.name} · {task.type}</small></span><Icon name="chevron"/>
        </Link>)}
      </div>}
      {classOnly.map(entry => <article className="ta-search-match" key={entry.item.id}>
        <h2>{entry.item.name}</h2>
        <p>{classStatus(entry)}. {!entry.scenario && 'Sample readiness and follow-up results are unavailable for this class.'}</p>
        <div className="ta-actions"><Link className="ta-button" to={viewLink('dashboard', entry.item.id)}>View class activity</Link></div>
      </article>)}
      {!showScenarios && !matchingTasks.length && !classOnly.length && <>
        <h2>{attention ? 'No warm-ups need review right now' : 'No matching evidence in this scope'}</h2>
        <p>{attention ? 'Open a class to see its recent check-ins and task activity.' : 'Try a class name, task title or a question about readiness or follow-up.'}</p>
        {scoped && <div className="ta-actions"><Link className="ta-button" to={viewLink('search', undefined, query)}>Search all my classes</Link></div>}
      </>}
    </section>}
  </>;
}

function SearchMatch({ entry, intent }: { entry: ScenarioEntry; intent: SearchIntent }) {
  const { item, scenario, state: { assignment, resultsVisible } } = entry;
  const results = assignment && resultsVisible ? followUpFor(scenario, assignment) : [];
  const review = results.filter(row => row.after !== null && row.after < 2);
  const missing = results.filter(row => row.after === null);
  const resultLink = assignment ? 'results' : 'draft';

  return <article className="ta-search-match">
    <p className="ta-context">{item.name} · {scenario.skill}</p>
    {intent === 'results' ? <>
      <h2>{resultsVisible ? 'Who still needs a check?' : 'Follow-up results are pending'}</h2>
      {resultsVisible ? <>
        <p>{review.length ? review.map(row => row.name).join(', ') + ' could use another look at the error.' : missing.length === results.length ? 'No follow-up responses are available yet.' : 'Everyone who answered got both follow-up items correct.'}</p>
        {missing.length > 0 && <p>Awaiting a response from {missing.map(row => row.name).join(', ')}.</p>}
      </> : <p>{assignment ? 'Open the warm-up follow-up to reveal the sample responses.' : 'Review and assign the warm-up to start the follow-up.'}</p>}
      <div className="ta-actions"><Link className="ta-button ta-primary" to={viewLink(resultLink, item.id)}>{assignment ? 'Open follow-up results' : 'Review warm-up'}</Link></div>
    </> : <>
      <h2>{intent === 'draft' ? assignment?.title ?? scenario.skill + ' warm-up' : scenario.title}</h2>
      <p>{intent === 'draft' ? scenario.practice : countLabel(scenario.attemptedLearners.length, 'student') + ' attempted out of ' + item.students.length + '. ' +
        (scenario.targetLearners.length ? countLabel(scenario.targetLearners.length, 'student') + ' showed the same error on both items.' : 'Every student who attempted answered both items correctly.')}</p>
      <div className="ta-actions">
        <Link className={'ta-button' + (intent === 'draft' ? '' : ' ta-primary')} to={viewLink('evidence', item.id)}>Open check-in evidence</Link>
        {(scenario.targetLearners.length > 0 || assignment) && <Link className={'ta-button' + (intent === 'draft' ? ' ta-primary' : '')} to={viewLink(resultLink, item.id)}>{assignment ? 'Open follow-up' : 'Review warm-up'}</Link>}
      </div>
    </>}
  </article>;
}
