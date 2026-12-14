import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  VALIDATION_LIMITS,
  type Task,
  type TaskEditInput,
  type TaskList,
  type TaskPriority,
} from '../types/todo';

interface TaskFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialTask: Task | null;
  defaultListId: string;
  lists: TaskList[];
  onClose: () => void;
  onSubmit: (data: TaskEditInput) => Promise<void>;
}

export const TaskFormModal: React.FC<TaskFormModalProps> = ({
  isOpen,
  mode,
  initialTask,
  defaultListId,
  lists,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState('');
  const [listId, setListId] = useState('inbox');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialTask) {
      setTitle(initialTask.title);
      setListId(initialTask.listId || 'inbox');
      setPriority(initialTask.priority);
      setDueDate(initialTask.dueDate || '');
      setNotes(initialTask.notes || '');
    } else {
      setTitle('');
      setListId(defaultListId || 'inbox');
      setPriority('medium');
      setDueDate('');
      setNotes('');
    }
    setError(null);
  }, [isOpen, mode, initialTask, defaultListId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Please enter a task title.');
      return;
    }
    setSaving(true);
    try {
      await onSubmit({
        title: title.trim(),
        listId,
        priority,
        dueDate,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save task.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 id="task-modal-title" className="font-display text-base font-semibold text-slate-900">
            {mode === 'edit' ? 'Edit Task' : 'New Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg min-w-[36px] min-h-[36px] flex items-center justify-center"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700" role="alert">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="task-title-input" className="text-xs font-semibold text-slate-700">
                Task Title
              </label>
              <span className="font-mono-tabular text-[11px] text-slate-400">
                {title.length}/{VALIDATION_LIMITS.TASK_TITLE_MAX}
              </span>
            </div>
            <input
              id="task-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={VALIDATION_LIMITS.TASK_TITLE_MAX}
              placeholder="What needs to be done?"
              autoFocus
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="task-list-select" className="text-xs font-semibold text-slate-700 block">
                List
              </label>
              <select
                id="task-list-select"
                value={listId}
                onChange={(e) => setListId(e.target.value)}
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              >
                <option value="inbox">Inbox</option>
                {lists.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-priority-select" className="text-xs font-semibold text-slate-700 block">
                Priority
              </label>
              <select
                id="task-priority-select"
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
              <label htmlFor="task-due-input" className="text-xs font-semibold text-slate-700 block">
                Due Date
              </label>
              <input
                id="task-due-input"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700 font-mono-tabular"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="task-notes-input" className="text-xs font-semibold text-slate-700">
                Notes
              </label>
              <span className="font-mono-tabular text-[11px] text-slate-400">
                {notes.length}/{VALIDATION_LIMITS.TASK_NOTES_MAX}
              </span>
            </div>
            <textarea
              id="task-notes-input"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={VALIDATION_LIMITS.TASK_NOTES_MAX}
              rows={4}
              placeholder="Add context, links, or steps for this task..."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700 resize-y"
            />
          </div>

          <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 min-h-[40px] text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 min-h-[40px] text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {saving ? 'Saving...' : mode === 'edit' ? 'Save Changes' : 'Add Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
