export type PlannerTaskStatus = 'todo' | 'in_progress' | 'done';
export type PlannerTaskPriority = 'low' | 'medium' | 'high';

export type PlannerTask = {
  id: string;
  title: string;
  description: string | null;
  status: PlannerTaskStatus;
  priority: PlannerTaskPriority;
  dueDate: string | null;
  reminderAt: string | null;
  reminderTime: string | null;
  reminderTimezone: string | null;
  createdAt: string;
};

export type PlannerTaskDraft = Omit<PlannerTask, 'id' | 'createdAt'>;
export type PlannerTaskFilter = 'all' | 'active' | 'done';

export type PlannerEventRecurrence = 'none' | 'weekly' | 'monthly' | 'yearly';

export type PlannerEvent = {
  id: string;
  title: string;
  note: string | null;
  eventDate: string;
  startTime: string | null;
  endTime: string | null;
  recurrence: PlannerEventRecurrence;
  recurrenceUntil: string | null;
  reminderMinutesBefore: number | null;
};

export type PlannerEventDraft = Omit<PlannerEvent, 'id'>;

export type PlannerNote = {
  id: string;
  title: string | null;
  body: string;
  noteDate: string;
};

export type PlannerNoteDraft = Omit<PlannerNote, 'id'>;

export type PlannerHabitFrequency = 'daily' | 'weekly';

export type PlannerHabitLog = {
  date: string;
  count: number;
};

export type PlannerHabit = {
  id: string;
  name: string;
  frequency: PlannerHabitFrequency;
  targetPerPeriod: number;
  logs: PlannerHabitLog[];
};

export type PlannerHabitDraft = {
  name: string;
  frequency: PlannerHabitFrequency;
  targetPerPeriod: number;
};
