import type {TaskDetailData} from '../../types';
import {DetailPopover} from '../../test-controls/DetailPopover';
import {ReadinessIcon} from './ReadinessDetails';

type Breakdown = TaskDetailData['insights']['readinessBreakdown'];

export function ReadinessDistribution({breakdown}: {breakdown: Breakdown}) {
  const {total, ready, partiallyReady, notReady} = breakdown;
  const categories = [
    {level: 'ready', icon: 'ready', label: 'Ready', count: ready},
    {level: 'partially-ready', icon: 'partial', label: 'Partially ready', count: partiallyReady},
    {level: 'not-ready', icon: 'not-ready', label: 'Not ready', count: notReady},
    {level: 'unchecked', icon: 'unchecked', label: 'Unchecked', count: total - ready - partiallyReady - notReady},
  ];
  const counts = categories.map(({label, count}) => `${label} ${count}`).join(', ');

  return <div className="readiness-distribution">
    <div className="readiness-distribution-heading">
      <h4>Readiness distribution</h4>
      {total > 0 && <DetailPopover
        className="readiness-distribution-info"
        label="About readiness distribution"
        content={<>
          <strong>Readiness across {total} {total === 1 ? 'student' : 'students'}</strong>
          <ul>{categories.map(({level, label, count}) => <li key={level}>{label} · {count}</li>)}</ul>
          <p>Unchecked means there is insufficient evidence to assess readiness.</p>
        </>}
      ><span aria-hidden="true">ⓘ</span></DetailPopover>}
    </div>
    {total > 0 ? <div className="readiness-distribution-bar" role="img" aria-label={`Readiness distribution. ${counts}.`}>
      {categories.filter(({count}) => count > 0).map(({level, icon, label, count}) => (
        <div className={`readiness-distribution-segment ${level}`} key={level} style={{flex: count}} title={`${label} · ${count} of ${total}`}>
          <span><ReadinessIcon name={icon}/><b>{count}</b></span>
        </div>
      ))}
    </div> : <p>No students in this class</p>}
  </div>;
}
