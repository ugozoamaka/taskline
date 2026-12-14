/**
 * Security test specification for Firestore Security Rules (Dirty Dozen).
 * Intended to be executed against a local Firestore Emulator when available.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actorUid: string | null;
  emailVerified?: boolean;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const dirtyDozenCases: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Create',
    operation: 'create',
    path: 'tasks/task_1',
    actorUid: null,
    payload: { ownerId: 'anon', listId: 'inbox', title: 'Test' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Write',
    operation: 'create',
    path: 'tasks/task_2',
    actorUid: 'user_a',
    emailVerified: false,
    payload: { ownerId: 'user_a', listId: 'inbox', title: 'Test' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Identity Spoofing on Create',
    operation: 'create',
    path: 'tasks/task_3',
    actorUid: 'user_a',
    emailVerified: true,
    payload: { ownerId: 'user_b', listId: 'inbox', title: 'Spoofed' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-User Read',
    operation: 'get',
    path: 'tasks/task_owned_by_a',
    actorUid: 'user_b',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Unscoped List Scrape',
    operation: 'list',
    path: 'tasks',
    actorUid: 'user_b',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow Field Injection',
    operation: 'create',
    path: 'tasks/task_4',
    actorUid: 'user_a',
    emailVerified: true,
    payload: {
      ownerId: 'user_a',
      listId: 'inbox',
      title: 'Shadow',
      notes: '',
      reviewNotes: '',
      priority: 'medium',
      dueDate: '',
      completed: false,
      completedAt: null,
      reviewedAt: null,
      isAdmin: true,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Foreign List Assignment',
    operation: 'create',
    path: 'tasks/task_5',
    actorUid: 'user_a',
    emailVerified: true,
    payload: { ownerId: 'user_a', listId: 'list_owned_by_b', title: 'Foreign List' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'ID Poisoning',
    operation: 'create',
    path: `tasks/${'a'.repeat(200)}`,
    actorUid: 'user_a',
    emailVerified: true,
    payload: { ownerId: 'user_a', listId: 'inbox', title: 'Oversized ID' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Title Overflow',
    operation: 'create',
    path: 'tasks/task_6',
    actorUid: 'user_a',
    emailVerified: true,
    payload: { ownerId: 'user_a', listId: 'inbox', title: 'x'.repeat(5000) },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    path: 'tasks/task_7',
    actorUid: 'user_a',
    emailVerified: true,
    payload: {
      ownerId: 'user_a',
      listId: 'inbox',
      title: 'Backdated',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Owner Reassignment on Update',
    operation: 'update',
    path: 'tasks/task_owned_by_a',
    actorUid: 'user_a',
    emailVerified: true,
    payload: { ownerId: 'user_b' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Delete Completed Task Directly',
    operation: 'delete',
    path: 'tasks/completed_task_owned_by_a',
    actorUid: 'user_a',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
  },
];
