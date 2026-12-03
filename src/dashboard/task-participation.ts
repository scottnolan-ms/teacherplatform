import type { DemoTask } from './model';

export type StudentTaskProgress = { name: string; progress: number };

export function dashboardTaskProgress(task: DemoTask, students: string[]): StudentTaskProgress[] {
  if (task.studentProgress) return task.studentProgress;
  const assigned = task.testSetup?.groups.flatMap(group => group.students)
    ?? students.slice(0, task.assignedCount ?? students.length);
  return assigned.map((name, index) => ({
    name,
    progress: index >= task.participation ? 0
      : index < (task.finishedCount ?? (task.completed ? task.participation : 0)) ? 100
      : Math.min(95, 20 + index * 5),
  }));
}
