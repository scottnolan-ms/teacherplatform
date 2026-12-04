import {StudentColumnSort} from '../StudentColumnSort';
import {sortStudentsByName,studentSortDirection} from '../student-name-sort';
import {TableSelectAll} from '../TableSelectAll';
import {FlagChips} from '../../test-controls/ReportFlags';
import {hasReportFlags,timeAway} from '../../test-controls/report-flags';
import {ReportIconButton} from '../../test-controls/ReportIconButton';
import { useState, useEffect } from 'react';
import type { StudentTaskDetail, TaskType, TaskGroup } from '../../types';
import Tooltip from '../Tooltip';

const GROUP_PALETTE = [
  { bg: '#F1EEFF', color: '#3C2C7F' },
  { bg: '#BDE6FF', color: '#004F85' },
  { bg: '#C6F7ED', color: '#005048' },
  { bg: '#FDEBB8', color: '#754800' },
];

// Confidence icons
const SoaringIcon = () => (
  <img src="/assets/Icons/Confidence-03-Soaring.svg" alt="" width="16" height="16" />
);
const FlyingIcon = () => (
  <img src="/assets/Icons/Confidence-02a-Flying.svg" alt="" width="16" height="16" />
);
const HatchlingIcon = () => (
  <img src="/assets/Icons/Confidence-01-Hatchling.svg" alt="" width="16" height="16" />
);

interface StudentsTabProps {
  students: StudentTaskDetail[];
  taskGroups?: TaskGroup[];
  selectedStudentIds?: string[];
  onSelectionChange?: (studentIds: string[]) => void;
  atRiskStudentIds?: string[];
  highlightAtRisk?: boolean;
  taskType?: TaskType;
  onReassignStudent?: (studentId: string) => void;
}

export default function StudentsTab({ students, taskGroups, selectedStudentIds, onSelectionChange, atRiskStudentIds = [], highlightAtRisk = false, taskType = 'custom', onReassignStudent }: StudentsTabProps) {
  const showActivity = taskType === 'test' || students.some(hasReportFlags);
  const showConfidenceColumn = taskType === 'topic-readiness-checkin';
  const showGroupColumn = (taskGroups?.length ?? 0) > 1;
  const getStudentGroup = (id: string) => taskGroups?.find(g => g.studentIds.includes(id));
  const [localSelectedStudents, setLocalSelectedStudents] = useState<string[]>([]);
 const [studentSort,setStudentSort]=useState('');
  const [showMarks, setShowMarks] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Use controlled selection if provided, otherwise use local state
  const selectedStudents = selectedStudentIds ?? localSelectedStudents;
  const setSelectedStudents = onSelectionChange ?? setLocalSelectedStudents;

  // Clear selections when students list changes (due to filtering)
  useEffect(() => {
    const validIds = students.map(s => s.studentId);
    const validSelected = selectedStudents.filter(id => validIds.includes(id));
    if (validSelected.length !== selectedStudents.length) {
      setSelectedStudents(validSelected);
    }
  }, [students]);

  const toggleSelect = (studentId: string) => {
    if (selectedStudents.includes(studentId)) {
      setSelectedStudents(selectedStudents.filter(id => id !== studentId));
    } else {
      setSelectedStudents([...selectedStudents, studentId]);
    }
  };

  const toggleSelectAll = (checked: boolean) => {
    setSelectedStudents(checked ? students.map(student => student.studentId) : []);
  };

  const formatTime = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  const getConfidenceLabel = (readiness: string) => {
    switch (readiness) {
      case 'ready': return { label: 'Ready', icon: <SoaringIcon /> };
      case 'partially-ready': return { label: 'Partially', icon: <FlyingIcon /> };
      case 'not-ready': return { label: 'Not ready', icon: <HatchlingIcon /> };
      default: return { label: readiness, icon: null };
    }
  };

  return (
    <div className="students-tab">
      <label><input type="checkbox" checked={showMarks} onChange={event => setShowMarks(event.target.checked)}/> Show marks</label>
      <table className="task-students-table">
        <thead>
          <tr>
            <th style={{ width: '40px' }}>
              <TableSelectAll
                rowCount={students.length}
                selectedCount={students.filter(student => selectedStudents.includes(student.studentId)).length}
                onChange={toggleSelectAll}
              />
            </th>
            <th scope="col" aria-sort={studentSortDirection(studentSort)}><StudentColumnSort value={studentSort} onChange={setStudentSort}>Student {students.length} / {students.length}</StudentColumnSort></th>
            {showGroupColumn && <th>Group</th>}
            <th>Progress</th>
            {showConfidenceColumn && <th>Confidence</th>}
            <th>Result</th>
            {showMarks && <th>Marks</th>}
            <th>Time</th>
            {showActivity && <><th>Flags</th><th>Time away</th></>}
            <th style={{ width: '200px' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortStudentsByName(students, studentSort, student => student.studentName, student => student.lastName).map(student => (
            <tr
              key={student.studentId}
              className={highlightAtRisk && atRiskStudentIds.includes(student.studentId) ? 'at-risk' : ''}
            >
              <td>
                <input
                  type="checkbox"
                  checked={selectedStudents.includes(student.studentId)}
                  onChange={() => toggleSelect(student.studentId)}
                />
              </td>
              <td>
                <div className="student-cell">
                  <img
                    src={student.avatarUrl}
                    alt={student.studentName}
                    className="student-avatar-small"
                  />
                  <span className="student-name-text">
                    {student.lastName}, {student.firstName}
                  </span>
                </div>
              </td>
              {showGroupColumn && (() => {
                const grp = getStudentGroup(student.studentId);
                const idx = taskGroups!.findIndex(g => g.id === grp?.id);
                const palette = GROUP_PALETTE[Math.max(0, idx) % GROUP_PALETTE.length];
                return (
                  <td>
                    {grp && (
                      <span style={{ background: palette.bg, color: palette.color, borderRadius: 4, padding: '2px 8px', fontSize: '0.75rem', fontWeight: 600, whiteSpace: 'nowrap' }}>
                        {grp.name}
                      </span>
                    )}
                  </td>
                );
              })()}
              <td>
                <div className="progress-cell">
                  <div className="progress-bar-container">
                    <div
                      className={`progress-bar-fill ${student.status}`}
                      style={{ width: `${student.completionProgress}%` }}
                    />
                    <span className="progress-text">
                      {student.questionsAnswered}/{student.totalQuestions}
                    </span>
                  </div>
                  {student.completedAt && (
                    <span className={`completion-date ${student.isExtensionPeriod ? 'extension' : ''}`}>
                      {new Date(student.completedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                      {student.isExtensionPeriod && ' (ext)'}
                    </span>
                  )}
                </div>
              </td>
              {showConfidenceColumn && (
                <td>
                  <span className={`confidence-badge ${student.readiness}`}>
                    {getConfidenceLabel(student.readiness).icon}
                    <span>{getConfidenceLabel(student.readiness).label}</span>
                  </span>
                </td>
              )}
              <td className="result-cell">
                {student.status === 'completed' ? (
                  `${student.resultPercentage}%`
                ) : student.status === 'in-progress' ? (
                  <Tooltip
                    content={
                      <div className="result-tooltip">
                        <strong>In Progress</strong>
                        <p>Current accuracy on {student.questionsAnswered} of {student.totalQuestions} questions answered.</p>
                        <p className="tooltip-note">* Final result may differ once all questions are completed.</p>
                      </div>
                    }
                  >
                    <span className="result-in-progress">
                      {student.resultPercentage}%*
                    </span>
                  </Tooltip>
                ) : (
                  <span className="result-not-started">—</span>
                )}
              </td>
              {showMarks && <td className="mark-cell">
                {student.status === 'completed' ? (
                  student.markPenalty ? (
                    <span>
                      <span className="mark-penalty">{student.markCorrect + student.markPenalty}</span>
                      <span className="mark-actual">{student.markCorrect}/{student.markTotal}</span>
                    </span>
                  ) : (
                    `${student.markCorrect}/${student.markTotal}`
                  )
                ) : student.status === 'in-progress' ? (
                  <Tooltip
                    content={
                      <div className="result-tooltip">
                        <strong>In Progress</strong>
                        <p>Questions answered so far. Not all questions have been attempted yet.</p>
                        <p className="tooltip-note">* Final mark will be calculated when complete.</p>
                      </div>
                    }
                  >
                    <span className="mark-in-progress">
                      {student.questionsAnswered}/{student.totalQuestions}*
                    </span>
                  </Tooltip>
                ) : (
                  <span className="mark-not-started">—</span>
                )}
              </td>}
              <td className="time-cell">
                {student.timeSpentMinutes > 0 ? formatTime(student.timeSpentMinutes) : '-'}
              </td>
              {showActivity && <><td><FlagChips student={student} name={student.studentName} avatarUrl={student.avatarUrl}/></td><td className="rf-time">{timeAway(student)}</td></>}
              <td className="actions-cell">
                {student.status === 'not-started' ? (
                  <div className="action-buttons">
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => onReassignStudent?.(student.studentId)}
                    >
                      Reassign
                    </button>
                    <div className="more-menu-container">
                      <ReportIconButton icon="more" label={`More actions for ${student.firstName} ${student.lastName}`} onClick={() => setOpenMenuId(openMenuId === student.studentId ? null : student.studentId)}/>
                      {openMenuId === student.studentId && (
                        <StudentActionMenu
                          studentName={`${student.firstName} ${student.lastName}`}
                          onClose={() => setOpenMenuId(null)}
                        />
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="action-buttons">
                    <button className="btn btn-secondary btn-sm">
                      Scorecard
                    </button>
                    <div className="sticker-button">
                      <div className="sticker-count">
                        <img src="/assets/Icons/Cards_star.svg" width="16" height="16" alt="" />
                        {student.stickersReceived}
                      </div>
                      <div className="sticker-give">
                        <img src="/assets/Pictogram/Stickers.svg" width="24" height="24" alt="" />
                      </div>
                    </div>
                    <div className="more-menu-container">
                      <ReportIconButton icon="more" label={`More actions for ${student.firstName} ${student.lastName}`} onClick={() => setOpenMenuId(openMenuId === student.studentId ? null : student.studentId)}/>
                      {openMenuId === student.studentId && (
                        <StudentActionMenu
                          studentName={`${student.firstName} ${student.lastName}`}
                          onClose={() => setOpenMenuId(null)}
                        />
                      )}
                    </div>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface StudentActionMenuProps {
  studentName: string;
  onClose: () => void;
}

function StudentActionMenu({ studentName, onClose }: StudentActionMenuProps) {
  return (
    <div className="student-action-menu" onClick={e => e.stopPropagation()}>
      <div className="menu-header">{studentName}</div>

      <div className="menu-section">
        <div className="menu-section-label">REPORTING</div>
        <button className="menu-item" onClick={onClose}>
          <span className="menu-icon">📊</span>
          Scorecard
        </button>
        <button className="menu-item" onClick={onClose}>
          <span className="menu-icon">📓</span>
          Student workbook
        </button>
      </div>

      <div className="menu-section">
        <div className="menu-section-label">ACTIONS</div>
        <button className="menu-item" onClick={onClose}>
          <span className="menu-icon">↻</span>
          Assign revision
        </button>
        <button className="menu-item" onClick={onClose}>
          <span className="menu-icon">↩</span>
          Reassign
        </button>
        <button className="menu-item" onClick={onClose}>
          <span className="menu-icon">★</span>
          Give sticker
        </button>
      </div>

      <div className="menu-section">
        <div className="menu-section-label">STUDENT</div>
        <button className="menu-item" onClick={onClose}>
          <span className="menu-icon">💡</span>
          Insights
        </button>
        <button className="menu-item" onClick={onClose}>
          <span className="menu-icon">📈</span>
          Topic mastery
        </button>
        <button className="menu-item" onClick={onClose}>
          <span className="menu-icon">🎯</span>
          Skills mastery
        </button>
        <button className="menu-item" onClick={onClose}>
          <span className="menu-icon">📋</span>
          Activity
        </button>
      </div>
    </div>
  );
}
