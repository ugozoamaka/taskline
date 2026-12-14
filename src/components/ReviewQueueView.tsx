import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Pencil,
  Trash2,
} from 'lucide-react';
import {
  VALIDATION_LIMITS,
  type Task,
  type TaskPriority,
  type TaskReviewInput,
} from '../types/todo';

interface ReviewQueueViewProps {
  pendingTasks: Task[];
  getListName: (listId: string) => string;
  onToggleComplete: (task: Task) => Promise<void>;
  onOpenEdit: (task: Task) => void;
  onSaveReview: (taskId: string, input: TaskReviewInput) => Promise<void>;
  onDeleteUncompleted: (task: Task) => Promise<void>;
  onBackToAll: () => void;
}

export const ReviewQueueView: React.FC<ReviewQueueViewProps> = ({
  pendingTasks,
  getListName,
  onToggleComplete,
  onOpenEdit,
  onSaveReview,
  onDeleteUncompleted,
  onBackToAll,
}) => {
  const [index, setIndex] = useState(0);
  const [notes, setNotes] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const orderedQueue = useMemo(() => {
    return [...pendingTasks].sort((a, b) => {
      const aRev = a.reviewedAt ? a.reviewedAt.toMillis() : 0;
      const bRev = b.reviewedAt ? b.reviewedAt.toMillis() : 0;
      return aRev - bRev;
    });
  }, [pendingTasks]);

  const safeIndex = orderedQueue.length > 0 ? Math.min(index, orderedQueue.length - 1) : 0;
  const currentTask = orderedQueue[safeIndex] ?? null;

  useEffect(() => {
    if (!currentTask) return;
    setNotes(currentTask.notes || '');
    setReviewNotes(currentTask.reviewNotes || '');
    setPriority(currentTask.priority);
    setDueDate(currentTask.dueDate || '');
    setConfirmDelete(false);
  }, [currentTask]);

  if (orderedQueue.length === 0 || !currentTask) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
        <div className="w-11 h-11 mx-auto rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center">
          <CheckCircle2 className="w-5 h-5 text-emerald-700" aria-hidden="true" />
        </div>
        <div className="space-y-1 max-w-md mx-auto">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            No uncompleted tasks to review
          </h2>
          <p className="text-sm text-slate-600">
            All tasks are ticked as completed or cleared. Add new tasks anytime to organize and review them here.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToAll}
          className="px-4 py-2 min-h-[40px] text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
        >
          Back to All Tasks
        </button>
      </div>
    );
  }

  const handleSaveAndNext = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSaveReview(currentTask.id, { notes, reviewNotes, priority, dueDate });
      if (orderedQueue.length > 1) {
        setIndex((prev) => (prev + 1) % orderedQueue.length);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <ClipboardCheck className="w-4 h-4 text-blue-700" aria-hidden="true" />
          <span className="font-medium text-slate-900">Pending Review Queue</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">
            Item {safeIndex + 1} of {orderedQueue.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIndex((prev) => (prev - 1 + orderedQueue.length) % orderedQueue.length)}
            disabled={orderedQueue.length <= 1}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-50 rounded-md"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Previous</span>
          </button>
          <button
            type="button"
            onClick={() => setIndex((prev) => (prev + 1) % orderedQueue.length)}
            disabled={orderedQueue.length <= 1}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-50 rounded-md"
          >
            <span>Next</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <form onSubmit={handleSaveAndNext} className="p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs text-slate-500">
              {getListName(currentTask.listId)} <span aria-hidden="true">·</span>{' '}
              <span>{currentTask.reviewedAt ? 'Previously reviewed' : 'Needs review'}</span>
            </p>
            <h2 className="font-display text-xl font-semibold text-slate-900 break-words">
              {currentTask.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                setBusy(true);
                try {
                  await onToggleComplete(currentTask);
                } finally {
                  setBusy(false);
                }
              }}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg whitespace-nowrap"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Tick Completed</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenEdit(currentTask)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="queue-priority" className="text-xs font-semibold text-slate-700 block">
              Priority
            </label>
            <select
              id="queue-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            >
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="queue-due" className="text-xs font-semibold text-slate-700 block">
              Due Date
            </label>
            <input
              id="queue-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700 font-mono-tabular"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="queue-notes" className="text-xs font-semibold text-slate-700 block">
            Task Notes
          </label>
          <textarea
            id="queue-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={VALIDATION_LIMITS.TASK_NOTES_MAX}
            rows={3}
            placeholder="Task details..."
            className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="queue-review-notes" className="text-xs font-semibold text-slate-700 block">
            Review Notes
          </label>
          <textarea
            id="queue-review-notes"
            value={reviewNotes}
            onChange={(e) => setReviewNotes(e.target.value)}
            maxLength={VALIDATION_LIMITS.TASK_REVIEW_NOTES_MAX}
            rows={3}
            placeholder="What is the next concrete step, or should this task be deleted?"
            className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
          />
        </div>

        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-red-700 font-medium">Delete this uncompleted task?</span>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setBusy(true);
                  try {
                    await onDeleteUncompleted(currentTask);
                  } finally {
                    setBusy(false);
                  }
                }}
                disabled={busy}
                className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md"
              >
                Confirm Delete
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Delete Uncompleted Task</span>
            </button>
          )}

          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2 min-h-[40px] text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            {busy ? 'Saving...' : 'Save Review & Next'}
          </button>
        </div>
      </form>
    </div>
  );
};
