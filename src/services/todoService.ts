import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  sanitizeListInput,
  sanitizeTaskInput,
  VALIDATION_LIMITS,
  type ListColor,
  type Task,
  type TaskCreateInput,
  type TaskEditInput,
  type TaskList,
  type TaskReviewInput,
} from '../types/todo';

const LISTS_COLLECTION = 'lists';
const TASKS_COLLECTION = 'tasks';

function generateSafeId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now().toString(36)}_${randomPart}`;
}

export function subscribeToLists(
  uid: string,
  onData: (lists: TaskList[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const listsRef = collection(db, LISTS_COLLECTION);
  const q = query(listsRef, where('ownerId', '==', uid), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: TaskList[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(data.ownerId ?? ''),
          name: String(data.name ?? ''),
          color: (data.color as ListColor) ?? 'slate',
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      items.sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, LISTS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeToTasks(
  uid: string,
  onData: (tasks: Task[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const tasksRef = collection(db, TASKS_COLLECTION);
  const q = query(tasksRef, where('ownerId', '==', uid), limit(200));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Task[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(data.ownerId ?? ''),
          listId: String(data.listId ?? 'inbox'),
          title: String(data.title ?? ''),
          notes: String(data.notes ?? ''),
          reviewNotes: String(data.reviewNotes ?? ''),
          priority: (data.priority as Task['priority']) ?? 'medium',
          dueDate: String(data.dueDate ?? ''),
          completed: Boolean(data.completed),
          completedAt: data.completedAt ?? null,
          reviewedAt: data.reviewedAt ?? null,
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, TASKS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createList(uid: string, name: string, color: ListColor): Promise<string> {
  const sanitized = sanitizeListInput(name, color);
  if (!sanitized.valid) {
    throw new Error(sanitized.error);
  }
  const listId = generateSafeId('list');
  const path = `${LISTS_COLLECTION}/${listId}`;
  try {
    await setDoc(doc(db, LISTS_COLLECTION, listId), {
      ownerId: uid,
      name: sanitized.name,
      color: sanitized.color,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return listId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateList(listId: string, name: string, color: ListColor): Promise<void> {
  const sanitized = sanitizeListInput(name, color);
  if (!sanitized.valid) {
    throw new Error(sanitized.error);
  }
  const path = `${LISTS_COLLECTION}/${listId}`;
  try {
    await updateDoc(doc(db, LISTS_COLLECTION, listId), {
      name: sanitized.name,
      color: sanitized.color,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteListAndReassignTasks(listId: string, taskIdsInList: string[]): Promise<void> {
  const path = `${LISTS_COLLECTION}/${listId}`;
  try {
    const batch = writeBatch(db);
    for (const taskId of taskIdsInList) {
      batch.update(doc(db, TASKS_COLLECTION, taskId), {
        listId: 'inbox',
        updatedAt: serverTimestamp(),
      });
    }
    batch.delete(doc(db, LISTS_COLLECTION, listId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createTask(uid: string, input: TaskCreateInput): Promise<string> {
  const sanitized = sanitizeTaskInput(input);
  if (!sanitized.valid) {
    throw new Error(sanitized.error);
  }
  const taskId = generateSafeId('task');
  const path = `${TASKS_COLLECTION}/${taskId}`;
  try {
    await setDoc(doc(db, TASKS_COLLECTION, taskId), {
      ownerId: uid,
      listId: sanitized.data.listId,
      title: sanitized.data.title,
      notes: sanitized.data.notes,
      reviewNotes: '',
      priority: sanitized.data.priority,
      dueDate: sanitized.data.dueDate,
      completed: false,
      completedAt: null,
      reviewedAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return taskId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleTaskCompletion(taskId: string, nextCompleted: boolean): Promise<void> {
  const path = `${TASKS_COLLECTION}/${taskId}`;
  try {
    await updateDoc(doc(db, TASKS_COLLECTION, taskId), {
      completed: nextCompleted,
      completedAt: nextCompleted ? serverTimestamp() : null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTaskDetails(taskId: string, input: TaskEditInput): Promise<void> {
  const sanitized = sanitizeTaskInput(input);
  if (!sanitized.valid) {
    throw new Error(sanitized.error);
  }
  const path = `${TASKS_COLLECTION}/${taskId}`;
  try {
    await updateDoc(doc(db, TASKS_COLLECTION, taskId), {
      listId: sanitized.data.listId,
      title: sanitized.data.title,
      notes: sanitized.data.notes,
      priority: sanitized.data.priority,
      dueDate: sanitized.data.dueDate,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveTaskReview(taskId: string, input: TaskReviewInput): Promise<void> {
  const reviewNotes = input.reviewNotes.trim().slice(0, VALIDATION_LIMITS.TASK_REVIEW_NOTES_MAX);
  const notes = input.notes.trim().slice(0, VALIDATION_LIMITS.TASK_NOTES_MAX);
  const dueDate = input.dueDate.trim();
  if (!VALIDATION_LIMITS.DUE_DATE_PATTERN.test(dueDate)) {
    throw new Error('Due date must be in YYYY-MM-DD format.');
  }
  const path = `${TASKS_COLLECTION}/${taskId}`;
  try {
    await updateDoc(doc(db, TASKS_COLLECTION, taskId), {
      reviewNotes,
      notes,
      priority: input.priority,
      dueDate,
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUncompletedTask(task: Task): Promise<void> {
  if (task.completed) {
    throw new Error('Completed tasks must be unticked before deletion.');
  }
  const path = `${TASKS_COLLECTION}/${task.id}`;
  try {
    await deleteDoc(doc(db, TASKS_COLLECTION, task.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterTasks(uid: string): Promise<void> {
  const today = new Date();
  const formatOffsetDate = (days: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  };

  const workListId = generateSafeId('list');
  const personalListId = generateSafeId('list');

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, LISTS_COLLECTION, workListId), {
      ownerId: uid,
      name: 'Work',
      color: 'blue',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, LISTS_COLLECTION, personalListId), {
      ownerId: uid,
      name: 'Personal',
      color: 'emerald',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const starters: Array<TaskCreateInput & { completed: boolean }> = [
      {
        listId: workListId,
        title: 'Prepare quarterly project summary slides',
        notes: 'Include Q4 milestones, key blockers, and next sprint goals.',
        priority: 'high',
        dueDate: formatOffsetDate(1),
        completed: false,
      },
      {
        listId: workListId,
        title: 'Reply to vendor contract renewal email',
        notes: 'Confirm seat count and annual billing terms before Friday.',
        priority: 'medium',
        dueDate: formatOffsetDate(2),
        completed: false,
      },
      {
        listId: personalListId,
        title: 'Schedule annual dental checkup',
        notes: 'Prefer morning slot on Tuesday or Thursday.',
        priority: 'low',
        dueDate: formatOffsetDate(5),
        completed: false,
      },
      {
        listId: 'inbox',
        title: 'Review grocery list for weekend dinner',
        notes: 'Check pantry staples before heading out.',
        priority: 'medium',
        dueDate: formatOffsetDate(0),
        completed: false,
      },
      {
        listId: workListId,
        title: 'Archive completed onboarding notes',
        notes: 'Moved checklist items into shared team handbook.',
        priority: 'low',
        dueDate: formatOffsetDate(-1),
        completed: true,
      },
    ];

    for (const item of starters) {
      const taskId = generateSafeId('task');
      batch.set(doc(db, TASKS_COLLECTION, taskId), {
        ownerId: uid,
        listId: item.listId,
        title: item.title,
        notes: item.notes,
        reviewNotes: '',
        priority: item.priority,
        dueDate: item.dueDate,
        completed: item.completed,
        completedAt: item.completed ? serverTimestamp() : null,
        reviewedAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, TASKS_COLLECTION);
  }
}
