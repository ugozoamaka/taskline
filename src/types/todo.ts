import type { Timestamp } from 'firebase/firestore';

export type TaskPriority = 'low' | 'medium' | 'high';
export type ListColor = 'slate' | 'blue' | 'emerald' | 'amber' | 'rose';
export type WorkspaceView = 'all' | 'pending' | 'review' | 'completed' | `list:${string}`;
export type PriorityFilter = 'all' | TaskPriority;
export type SortOption = 'created-desc' | 'priority-desc' | 'due-asc' | 'title-asc';

export interface TaskList {
  id: string;
  ownerId: string;
  name: string;
  color: ListColor;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Task {
  id: string;
  ownerId: string;
  listId: string;
  title: string;
  notes: string;
  reviewNotes: string;
  priority: TaskPriority;
  dueDate: string;
  completed: boolean;
  completedAt: Timestamp | null;
  reviewedAt: Timestamp | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface TaskCreateInput {
  listId: string;
  title: string;
  notes: string;
  priority: TaskPriority;
  dueDate: string;
}

export interface TaskEditInput {
  listId: string;
  title: string;
  notes: string;
  priority: TaskPriority;
  dueDate: string;
}

export interface TaskReviewInput {
  reviewNotes: string;
  notes: string;
  priority: TaskPriority;
  dueDate: string;
}

/**
 * Validation constants synchronized with firebase-blueprint.json & firestore.rules.
 */
export const VALIDATION_LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  LIST_NAME_MIN: 1,
  LIST_NAME_MAX: 60,
  TASK_TITLE_MIN: 1,
  TASK_TITLE_MAX: 200,
  TASK_NOTES_MAX: 2000,
  TASK_REVIEW_NOTES_MAX: 1000,
  DUE_DATE_MAX: 10,
  DUE_DATE_PATTERN: /^$|^\d{4}-\d{2}-\d{2}$/,
  PRIORITIES: ['low', 'medium', 'high'] as const,
  LIST_COLORS: ['slate', 'blue', 'emerald', 'amber', 'rose'] as const,
} as const;

export function sanitizeTaskInput<T extends { title: string; notes: string; dueDate: string; listId: string; priority: TaskPriority }>(
  input: T
): { valid: true; data: T } | { valid: false; error: string } {
  const title = input.title.trim().slice(0, VALIDATION_LIMITS.TASK_TITLE_MAX);
  const notes = input.notes.trim().slice(0, VALIDATION_LIMITS.TASK_NOTES_MAX);
  const dueDate = input.dueDate.trim();
  const listId = input.listId.trim() || 'inbox';

  if (title.length < VALIDATION_LIMITS.TASK_TITLE_MIN) {
    return { valid: false, error: 'Task title cannot be empty.' };
  }
  if (!VALIDATION_LIMITS.ID_PATTERN.test(listId) || listId.length > VALIDATION_LIMITS.ID_MAX) {
    return { valid: false, error: 'Invalid list selection.' };
  }
  if (!VALIDATION_LIMITS.DUE_DATE_PATTERN.test(dueDate)) {
    return { valid: false, error: 'Due date must be in YYYY-MM-DD format.' };
  }
  if (!VALIDATION_LIMITS.PRIORITIES.includes(input.priority)) {
    return { valid: false, error: 'Invalid priority selected.' };
  }

  return {
    valid: true,
    data: {
      ...input,
      title,
      notes,
      dueDate,
      listId,
    },
  };
}

export function sanitizeListInput(name: string, color: ListColor): { valid: true; name: string; color: ListColor } | { valid: false; error: string } {
  const trimmed = name.trim().slice(0, VALIDATION_LIMITS.LIST_NAME_MAX);
  if (trimmed.length < VALIDATION_LIMITS.LIST_NAME_MIN) {
    return { valid: false, error: 'List name cannot be empty.' };
  }
  const safeColor: ListColor = VALIDATION_LIMITS.LIST_COLORS.includes(color) ? color : 'slate';
  return { valid: true, name: trimmed, color: safeColor };
}
