import type { DashboardClass } from '../dashboard/model';

type Item = { label: string; prompt: string; answer: string; commonResponse: string };
type Question = { id: string; prompt: string; purpose: string; answer: string };

type CheckIn = {
  title: string;
  skill: string;
  topic: string;
  nextTopic: string;
  observed: string;
  suggestion: string;
  practice: string;
  items: Item[];
  followUpItems: { prompt: string; answer: string }[];
  bank: Question[];
  attempted: number;
  target: number;
};

const fractionsItems = [
  { label: 'Question 3', prompt: 'Complete 2/3 = □/12', answer: '8', commonResponse: '2' },
  { label: 'Question 5', prompt: 'Complete 3/5 = □/20', answer: '12', commonResponse: '3' },
];

const fractionsBank = [
  { id: 'match', prompt: 'Which fraction is equivalent to 1/2?', purpose: 'Recognise equivalence', answer: '2/4 (from 2/4, 2/3 and 1/4).' },
  { id: 'scale', prompt: 'Complete 2/5 = □/15.', purpose: 'Scale the numerator and denominator', answer: '6. Multiply both parts by 3.' },
  { id: 'explain', prompt: 'Explain why 3/4 and 3/8 are different.', purpose: 'Check the denominator-only error', answer: '3/4 equals 6/8. The pieces are different sizes.' },
  { id: 'simplify', prompt: 'Write 6/9 in its simplest form.', purpose: 'Scale both parts down', answer: '2/3. Divide both parts by 3.' },
  { id: 'error', prompt: 'Sam says 4/7 = 4/14. Correct Sam’s answer.', purpose: 'Apply equivalent fractions to an error example', answer: '4/7 = 8/14. Both parts must be doubled.' },
];

const decimals: CheckIn = {
  title: 'Decimals and percentages readiness check-in',
  skill: 'Converting decimals to percentages',
  topic: 'Decimals and percentages',
  nextTopic: 'Finding percentages of amounts',
  observed: 'wrote the decimal digits as a percentage without scaling by 100',
  suggestion: 'Use a hundredths grid to connect a decimal to the number of parts out of 100.',
  practice: 'Practise multiplying by 100 when converting a decimal to a percentage.',
  items: [
    { label: 'Question 2', prompt: 'Write 0.4 as a percentage.', answer: '40%', commonResponse: '4%' },
    { label: 'Question 4', prompt: 'Write 0.7 as a percentage.', answer: '70%', commonResponse: '7%' },
  ],
  followUpItems: [{ prompt: 'Write 0.3 as a percentage.', answer: '30%' }, { prompt: 'Write 0.6 as a percentage.', answer: '60%' }],
  bank: [
    { id: 'grid', prompt: 'Four tenths of a hundredths grid are shaded. What percentage is shaded?', purpose: 'Connect tenths and hundredths', answer: '40%.' },
    { id: 'convert', prompt: 'Write 0.8 as a percentage.', purpose: 'Scale by 100', answer: '80%.' },
    { id: 'explain', prompt: 'Explain why 0.5 is equal to 50%.', purpose: 'Explain the place value relationship', answer: '0.5 is 50 hundredths, or 50 out of 100.' },
    { id: 'reverse', prompt: 'Write 20% as a decimal.', purpose: 'Convert in the other direction', answer: '0.2.' },
  ],
  attempted: 24,
  target: 4,
};

const checkIns: Record<string, CheckIn> = {
  'dash-7b': {
    title: 'Fractions readiness check-in',
    skill: 'Equivalent fractions',
    topic: 'Fractions',
    nextTopic: 'Adding fractions',
    observed: 'kept the original numerator when they scaled the denominator',
    suggestion: 'These students may be scaling only the denominator. Check that they can explain why the numerator scales too.',
    practice: 'Practise scaling both parts of a fraction before adding fractions.',
    items: fractionsItems,
    followUpItems: [{ prompt: 'Complete 3/4 = □/12.', answer: '9' }, { prompt: 'Complete 4/7 = □/21.', answer: '12' }],
    bank: fractionsBank,
    attempted: 22,
    target: 6,
  },
  'dash-7a': decimals,
  'dash-7c': { ...decimals, attempted: 25, target: 0 },
  'dash-10b': {
    title: 'Linear equations readiness check-in',
    skill: 'Solving two-step equations',
    topic: 'Linear equations',
    nextTopic: 'Equations with variables on both sides',
    observed: 'subtracted the constant and treated the resulting value as the solution',
    suggestion: 'Have students check which operation remains and substitute their solution into the original equation.',
    practice: 'Practise undoing addition and then multiplication to isolate the variable.',
    items: [
      { label: 'Question 3', prompt: 'Solve 2x + 3 = 11.', answer: '4', commonResponse: '8' },
      { label: 'Question 5', prompt: 'Solve 3x + 2 = 14.', answer: '4', commonResponse: '12' },
    ],
    followUpItems: [{ prompt: 'Solve 2x + 4 = 14.', answer: '5' }, { prompt: 'Solve 3x + 1 = 16.', answer: '5' }],
    bank: [
      { id: 'isolate', prompt: 'Solve 4x + 1 = 13.', purpose: 'Undo both operations', answer: 'x = 3.' },
      { id: 'balance', prompt: 'What should you do after reaching 5x = 20?', purpose: 'Identify the second inverse operation', answer: 'Divide both sides by 5.' },
      { id: 'check', prompt: 'Kai says x = 10 solves 2x + 3 = 13. Check and correct the answer.', purpose: 'Verify a solution by substitution', answer: '2 × 10 + 3 = 23. The solution is x = 5.' },
      { id: 'subtract', prompt: 'Solve 3x − 4 = 11.', purpose: 'Apply the same reasoning with subtraction', answer: 'x = 5.' },
    ],
    attempted: 20,
    target: 5,
  },
};

export function scenarioFor(item: DashboardClass) {
  const checkIn = checkIns[item.id];
  if (!checkIn || !item.students.length) return null;
  // Dashboard rosters are append-only. Keep the original index IDs for saved 7B drafts.
  const learners = item.students.map((name, id) => ({
    id,
    name,
    responses: id < checkIn.attempted
      ? checkIn.items.map(question => id < checkIn.target ? question.commonResponse : question.answer)
      : null,
  }));
  return {
    ...checkIn,
    classId: item.id,
    className: item.name,
    learners,
    attemptedLearners: learners.filter(learner => learner.responses !== null),
    targetLearners: learners.filter(learner => learner.responses?.every((answer, index) => answer === checkIn.items[index].commonResponse)),
    waitingLearners: learners.filter(learner => learner.responses === null),
  };
}

export type Scenario = NonNullable<ReturnType<typeof scenarioFor>>;
export type Draft = { title: string; recipients: number[]; questions: string[] };
export type DemoState = { draft: Draft; assignment: Draft | null; resultsVisible: boolean };

function storageKey(scenario: Scenario) {
  return scenario.classId === 'dash-7b' ? 'teacher-assistant-demo-v1' : 'teacher-assistant-demo-v1:' + scenario.classId;
}

export function initialState(scenario: Scenario): DemoState {
  return {
    draft: {
      title: scenario.skill + ' warm-up',
      recipients: scenario.targetLearners.map(learner => learner.id),
      questions: scenario.bank.slice(0, 3).map(question => question.id),
    },
    assignment: null,
    resultsVisible: false,
  };
}

function readDraft(value: unknown, scenario: Scenario): Draft | null {
  if (typeof value !== 'object' || !value) return null;
  const { title, recipients, questions } = value as Partial<Draft>;
  if (typeof title !== 'string' || !Array.isArray(recipients) || !Array.isArray(questions)) return null;
  return {
    title,
    recipients: [...new Set(recipients)].filter(id => scenario.learners.some(learner => learner.id === id)),
    questions: [...new Set(questions)].filter(id => scenario.bank.some(question => question.id === id)),
  };
}

export function canAssign(draft: Draft) {
  return Boolean(draft.title.trim() && draft.recipients.length && draft.questions.length);
}

export function loadState(scenario: Scenario): DemoState {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(scenario)) ?? 'null');
    if (!saved) return initialState(scenario);
    const candidate = readDraft(saved.assignment, scenario);
    const assignment = candidate && canAssign(candidate) ? candidate : null;
    return {
      draft: readDraft(saved.draft, scenario) ?? initialState(scenario).draft,
      assignment,
      resultsVisible: Boolean(assignment && saved.resultsVisible === true),
    };
  } catch {
    return initialState(scenario);
  }
}

export function saveState(scenario: Scenario, state: DemoState) {
  try {
    localStorage.setItem(storageKey(scenario), JSON.stringify(state));
  } catch {
    // The walkthrough remains available for the current session.
  }
}

export function followUpFor(scenario: Scenario, assignment: Draft) {
  return scenario.learners.filter(learner => assignment.recipients.includes(learner.id)).map(learner => {
    const before = learner.responses?.filter((response, index) => response === scenario.items[index].answer).length ?? null;
    return { ...learner, before, after: before === 2 ? 2 : [2, 2, 2, 2, 1, null][learner.id % 6] };
  });
}

export function classCode(item: DashboardClass) {
  return item.name.match(/\b\d{1,2}[a-z]\b/i)?.[0] ?? item.name;
}

export function searchClassCodes(query: string): string[] {
  return query.toLowerCase().match(/\b\d{1,2}[a-z]\b/g) ?? [];
}

export type SearchIntent = 'results' | 'draft' | 'evidence' | 'unknown';

export function searchIntent(query: string): SearchIntent {
  const text = query.toLowerCase().trim();
  if (/\b(follow[ -]?up|improv\w*|progress|still)\b/.test(text)) return 'results';
  if (/\b(warm[ -]?up|draft\w*|practi[cs]e|minutes?|next|assign\w*|create|prepare)\b/.test(text)) return 'draft';
  if (/\b(compare|fractions?|equivalent|decimals?|percentages?|equations?|students?|check[ -]?in|evidence|report|readiness|who|help|attention)\b/.test(text)) return 'evidence';
  return 'unknown';
}

export function matchesTopic(query: string, scenario: Scenario) {
  const topics = query.toLowerCase().match(/\b(fractions?|decimals?|percentages?|equations?)\b/g) ?? [];
  const topic = (scenario.topic + ' ' + scenario.skill).toLowerCase();
  return !topics.length || topics.some(term => topic.includes(term.replace(/s$/, '')));
}
