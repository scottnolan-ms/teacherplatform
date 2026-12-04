import { useEffect, useId, useState } from 'react';
import type { ReactNode } from 'react';
import type { StudentTaskProgress } from '../dashboard/task-participation';
import { AnchoredTooltip } from '../test-controls/AnchoredTooltip';
import './task-participation-bar.css';

const statuses = [
  { key: 'complete', label: 'Complete', tone: 'good' },
  { key: 'partial', label: 'Partially complete', tone: 'mid' },
  { key: 'unattempted', label: 'Unattempted', tone: 'poor' },
] as const;

function groupStudents(students: StudentTaskProgress[]) {
  const groups = { complete: [] as string[], partial: [] as string[], unattempted: [] as string[] };
  for (const { name, progress } of students) {
    groups[progress >= 100 ? 'complete' : progress > 0 ? 'partial' : 'unattempted'].push(name);
  }
  return groups;
}

function ParticipationSegments({ groups, tooltip = false }: { groups: ReturnType<typeof groupStudents>; tooltip?: boolean }) {
  return <span className="task-participation-segments" aria-hidden="true">
    {statuses.map(({ key, tone }) => groups[key].length > 0 && (
      <span className={`task-participation-segment is-${key} tr-tier-${tone}`} key={key} style={{ flexGrow: groups[key].length }}>
        <img src={`/assets/dashboard/${tooltip && key === 'complete' ? 'task-tooltip-bar-complete' : `task-${key}`}.svg`} alt="" width="14" height="14" />
        {groups[key].length}
      </span>
    ))}
  </span>;
}

export function TaskParticipationDetails({ students, showBar = false }: { students: StudentTaskProgress[]; showBar?: boolean }) {
  const groups = groupStudents(students);
  const summary = `${groups.complete.length + groups.partial.length} of ${students.length} students started`;
  return <>
    {showBar && <><strong>{summary}</strong><ParticipationSegments groups={groups} tooltip /></>}
    {statuses.map(({ key, label, tone }) => (
      <div key={key}>
        <span className={`task-participation-key tr-tier-${tone}`}>
          <span className={`task-participation-key-icon is-${key}`} aria-hidden="true"/>
          {label} {groups[key].length}
        </span>
        {groups[key].length > 0 && <p>{groups[key].join(', ')}</p>}
      </div>
    ))}
    {!showBar && <small className="task-participation-footer">{summary}</small>}
  </>;
}

export function TaskParticipationBar({ students }: { students: StudentTaskProgress[] }) {
  const groups = groupStudents(students);
  return <TaskParticipationTrigger students={students} showBar><ParticipationSegments groups={groups}/></TaskParticipationTrigger>;
}

export function TaskParticipationChip({ students, label, children }: { students: StudentTaskProgress[]; label: string; children?: ReactNode }) {
  return <TaskParticipationTrigger students={students}>{children}{label}</TaskParticipationTrigger>;
}

function TaskParticipationTrigger({ students, children, showBar = false }: {
  students: StudentTaskProgress[];
  children: ReactNode;
  showBar?: boolean;
}) {
  const id = useId();
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const groups = groupStudents(students);
  const summary = `${groups.complete.length + groups.partial.length} of ${students.length} students started`;
  const label = `${summary}. ${statuses.map(({ key, label }) => `${label}: ${groups[key].length}`).join(', ')}`;

  useEffect(() => {
    if (!anchor) return;
    const close = () => setAnchor(null);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [anchor]);

  if (!students.length) return <span className="task-participation-empty">{showBar ? 'No students assigned' : children}</span>;

  return <>
    <button
      type="button"
      className={`task-participation-trigger ${showBar ? 'task-participation-bar' : 'task-participation-chip'}`}
      aria-label={label}
      aria-describedby={anchor ? id : undefined}
      onPointerEnter={event => {
        if (event.pointerType === 'mouse') setAnchor(event.currentTarget.getBoundingClientRect());
      }}
      onPointerLeave={event => {
        if (!event.currentTarget.matches(':focus-visible')) setAnchor(null);
      }}
      onFocus={event => {
        if (event.currentTarget.matches(':focus-visible')) setAnchor(event.currentTarget.getBoundingClientRect());
      }}
      onBlur={() => setAnchor(null)}
      onClick={event => setAnchor(event.currentTarget.getBoundingClientRect())}
      onKeyDown={event => {
        if (event.key === 'Escape' && anchor) {
          event.stopPropagation();
          setAnchor(null);
        }
      }}
    >
      {children}
    </button>
    {anchor && <AnchoredTooltip anchor={anchor} id={id} arrow preferBelow className={`task-participation-tooltip${showBar ? '' : ' task-participation-tooltip-compact'}`}>
      <TaskParticipationDetails students={students} showBar={showBar}/>
    </AnchoredTooltip>}
  </>;
}
