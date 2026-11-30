import type {ReactNode} from 'react';
import './student-column-sort.css';

const nameOptions: ReadonlyArray<readonly [string, string]> = [
  ['first-asc', 'First name A–Z'],
  ['first-desc', 'First name Z–A'],
  ['last-asc', 'Last name A–Z'],
  ['last-desc', 'Last name Z–A'],
];

export interface StudentSortProps {
  value: string;
  onChange: (value: string) => void;
  extraOptions?: ReadonlyArray<readonly [string, string]>;
}

export function StudentColumnSort({children, value, onChange, extraOptions}: StudentSortProps & {children: ReactNode}) {
  return <div className="student-column-sort">
    <span>{children}</span>
    <i aria-hidden="true"/>
    <select aria-label="Sort students by" value={value} onChange={event => onChange(event.target.value)}>
      <option value="" disabled>Choose a student sort order</option>
      {[...nameOptions, ...(extraOptions ?? [])].map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select>
  </div>;
}
