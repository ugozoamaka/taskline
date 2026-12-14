import React, { useEffect, useState } from 'react';
import { Check, ClipboardCheck, Pencil, Trash2, X } from 'lucide-react';
import type { Timestamp } from 'firebase/firestore';
import {
  VALIDATION_LIMITS,
  type Task,
  type TaskPriority,
  type TaskReviewInput,
} from '../types/todo';

interface TaskReviewPanelProps {
  task: Task | null;
  listName: string;
  onClose: () => void;
  onToggleComplete: (task: Task) => Promise<void>;
  onOpenEdit: (task: Task) => void;
  onSaveReview: (taskId: string, input: TaskReviewInput) => Promise<void>;
  onDeleteUncompleted: (task: Task) => Promise<void>;
}

function formatTimestamp(ts: Timestamp | null): string {
  if (!ts) return '—';
  try {
    return ts.toDate().toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export const TaskReviewPanel: React.FC<TaskReviewPanelProps> = ({
  task,
  listName,
  onClose,
  onToggleComplete,
  onOpenEdit,
  onSaveReview,
  onDeleteUncompleted,
}) => {
  const [notes, setNotes] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!task) return;
    setNotes(task.notes || '');
    setReviewNotes(task.reviewNotes || '');
    setPriority(task.priority);
    setDueDate(task.dueDate || '');
    setConfirmDelete(false);
    setError(null);
  }, [task]);

  if (!task) return null;

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSaveReview(task.id, {
        notes,
        reviewNotes,
        priority,
        dueDate,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save review.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-slate-900/35 lg:hidden"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        aria-label="Task Review Panel"
        className="fixed inset-y-0 right-0 z-50 w-full max-w-md lg:static lg:z-auto lg:w-[400px] xl:w-[420px] shrink-0 bg-white border-l border-slate-200 flex flex-col h-full"
      >
      <div className="px-5 h-16 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <ClipboardCheck className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
          <h2 className="font-display text-sm font-semibold text-slate-900 truncate">Task Review</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-2 text-slate-500 hover:text-slate-900 rounded-lg min-w-[36px] min-h-[36px] flex items-center justify-center"
          aria-label="Close review panel"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="text-xs text-slate-500">
                {listName} <span aria-hidden="true">·</span>{' '}
                <span className={task.completed ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                  {task.completed ? 'Completed' : 'Not Completed'}
                </span>
              </p>
              <h3
                className={`font-display text-lg font-semibold leading-snug break-words ${
                  task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                }`}
              >
                {task.title}
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onToggleComplete(task)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                task.completed
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{task.completed ? 'Ticked Completed (Untick)' : 'Tick as Completed'}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenEdit(task)}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit Title / List</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveReview} className="space-y-4 pt-4 border-t border-slate-200">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700" role="alert">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="review-priority" className="text-xs font-semibold text-slate-700 block">
                Priority
              </label>
              <select
                id="review-priority"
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
              <label htmlFor="review-due" className="text-xs font-semibold text-slate-700 block">
                Due Date
              </label>
              <input
                id="review-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700 font-mono-tabular"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="review-task-notes" className="text-xs font-semibold text-slate-700">
                Task Notes
              </label>
              <span className="font-mono-tabular text-[11px] text-slate-400">
                {notes.length}/{VALIDATION_LIMITS.TASK_NOTES_MAX}
              </span>
            </div>
            <textarea
              id="review-task-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={VALIDATION_LIMITS.TASK_NOTES_MAX}
              rows={3}
              placeholder="Details or steps..."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700 resize-y"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="review-notes" className="text-xs font-semibold text-slate-700">
                Review Notes
              </label>
              <span className="font-mono-tabular text-[11px] text-slate-400">
                {reviewNotes.length}/{VALIDATION_LIMITS.TASK_REVIEW_NOTES_MAX}
              </span>
            </div>
            <textarea
              id="review-notes"
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              maxLength={VALIDATION_LIMITS.TASK_REVIEW_NOTES_MAX}
              rows={3}
              placeholder="Record progress, blockers, or next action during review..."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700 resize-y"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full px-4 py-2.5 min-h-[40px] text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            {saving ? 'Saving Review...' : 'Save Review & Mark Reviewed'}
          </button>
        </form>

        <dl className="pt-4 border-t border-slate-200 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Created</dt>
            <dd className="font-mono-tabular text-slate-700">{formatTimestamp(task.createdAt)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Last Updated</dt>
            <dd className="font-mono-tabular text-slate-700">{formatTimestamp(task.updatedAt)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Last Reviewed</dt>
            <dd className="font-mono-tabular text-slate-700">{formatTimestamp(task.reviewedAt)}</dd>
          </div>
          {task.completed && (
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500">Completed At</dt>
              <dd className="font-mono-tabular text-emerald-700">{formatTimestamp(task.completedAt)}</dd>
            </div>
          )}
        </dl>

        <div className="pt-4 border-t border-slate-200">
          {task.completed ? (
            <p className="text-xs text-slate-500">
              Completed tasks are preserved in your log. Untick this task above if you need to delete it.
            </p>
          ) : confirmDelete ? (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg space-y-2.5">
              <p className="text-xs text-red-800 font-medium">
                Delete this uncompleted task permanently?
              </p>
              <div className="flex items-center justify-end gap-2">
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
                    await onDeleteUncompleted(task);
                    onClose();
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md"
                >
                  Delete Task
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Delete Uncompleted Task</span>
            </button>
          )}
        </div>
      </div>
      </aside>
    </>
  );
};
