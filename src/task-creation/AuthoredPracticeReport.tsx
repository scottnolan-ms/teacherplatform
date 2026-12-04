import { useSearchParams } from 'react-router-dom';
import type { DashboardClass, DemoTask } from '../dashboard/model';
import TestControls from '../test-controls/TestControls';
import type { Attempt } from '../test-controls/model';
import type { Question } from '../test-controls/report-data';
import { practiceExpiry, questionBank } from './model';
import type { PracticeSetup } from './model';

export default function AuthoredPracticeReport({ item, task, setup }: {
  item: DashboardClass; task: DemoTask; setup: PracticeSetup;
}) {
  const [params, setParams] = useSearchParams();
  const preview = params.get('scenario') === 'sample';
  const questions: Question[] = setup.questions.map((entry, index) => ({
    ...questionBank.get(entry.questionId)!,
    id: index + 1,
    multipartDemo: false,
    subproblems: 1,
  }));
  const allowLateWork = setup.groups.some(group => group.allowLateWork);
  const now = preview
    ? Math.max(...setup.groups.map(group => Date.parse(group.due))) + 60_000
    : Date.now();
  const rows: Attempt[] = setup.groups.flatMap(group => group.students.map(name => ({ group, name })))
    .map(({ group, name }, index) => {
      const due = Date.parse(group.due);
      const expires = practiceExpiry(group);
      const dueProgress = preview ? [60, 100, 0, 40, 80][index % 5] : 0;
      const dueAccuracy = [6, 10, 0, 3, 8][index % 5];
      const canImprove = preview && group.allowLateWork;
      const progress = canImprove ? [100, 100, 60, 80, 80][index % 5] : dueProgress;
      return {
        id: index + 1, name, group: group.name, mode: 'Untimed',
        status: progress === 100 ? 'Completed' : progress > 0 ? 'In progress' : 'Scheduled',
        remaining: 0, progress, start: group.start, due: group.due, expires,
        dueProgress: now >= due ? dueProgress : undefined,
        dueAccuracy, accuracy: canImprove ? [10, 10, 7, 6, 8][index % 5] : dueAccuracy,
        version: 1, reportMode: 'custom', reportQuestions: questions,
        timeSpent: progress ? Math.ceil(progress / 5) : 0,
      };
    });

  return <TestControls key={String(preview)} progressive context={{
    title: task.title, className: item.name, classPath: `/classes/${item.id}/tasks`, teacher: item.teacher,
    backTo: '/prototypes/progressive-results', taskQuestions: questions, rows, now, compareResults: allowLateWork,
    toolbar: <label>Report scenario <select value={preview ? 'sample' : 'assigned'} onChange={event =>
      setParams(event.target.value === 'sample' ? { scenario: 'sample' } : {}, { replace: true })}>
      <option value="assigned">Assigned task</option>
      <option value="sample">Sample results after due date</option>
    </select></label>,
  }}/>;
}
