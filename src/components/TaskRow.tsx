import React, { useState } from 'react';
import { Check, ClipboardCheck, Eye, Pencil, Trash2 } from 'lucide-react';
import type { Task } from '../types/todo';

interface TaskRowProps {
  task: Task;
  listName: string;
  isSelected: boolean;
  onToggleComplete: (task: Task) => Promise<void>;
  onReview: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDeleteUncompleted: (task: Task) => Promise<void>;
}

const PRIORITY_LABEL: Record<Task['priority'], { label: string; className: string }> = {
  high: { label: 'High priority', className: 'text-red-700 font-medium' },
  medium: { label: 'Medium priority', className: 'text-amber-700 font-medium' },
  low: { label: 'Low priority', className: 'text-slate-500' },
};

export const TaskRow: React.FC<TaskRowProps> = ({
  task,
  listName,
  isSelected,
  onToggleComplete,
  onReview,
  onEdit,
  onDeleteUncompleted,
}) => {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);
  const isOverdue = !task.completed && Boolean(task.dueDate) && task.dueDate < todayIso;
  const isDueToday = !task.completed && Boolean(task.dueDate) && task.dueDate === todayIso;

  const handleToggle = async () => {
    setBusy(true);
    try {
      await onToggleComplete(task);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    setBusy(true);
    try {
      await onDeleteUncompleted(task);
    } finally {
      setBusy(false);
      setConfirmingDelete(false);
    }
  };

  return (
    <div
      className={`group px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
        isSelected ? 'bg-blue-50/60' : 'bg-white hover:bg-slate-50/80'
      }`}
    >
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        <button
          type="button"
          onClick={handleToggle}
          disabled={busy}
          aria-label={task.completed ? `Mark "${task.title}" as not completed` : `Tick "${task.title}" as completed`}
          aria-pressed={task.completed}
          className="w-10 h-10 -ml-2 -my-1.5 flex items-center justify-center rounded-lg shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          <span
            className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
              task.completed
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-white border-slate-300 hover:border-blue-700 text-transparent'
            }`}
          >
            <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onReview(task)}
          className="text-left min-w-0 flex-1 py-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 rounded"
        >
          <p
            className={`text-sm leading-snug break-words ${
              task.completed ? 'line-through text-slate-400' : 'text-slate-900 font-medium'
            }`}
          >
            {task.title}
          </p>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
            <span>{listName}</span>
            <span aria-hidden="true">·</span>
            <span className={PRIORITY_LABEL[task.priority].className}>
              {PRIORITY_LABEL[task.priority].label}
            </span>
            {task.dueDate && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  className={`font-mono-tabular ${
                    isOverdue
                      ? 'text-red-700 font-medium'
                      : isDueToday
                        ? 'text-amber-700 font-medium'
                        : 'text-slate-500'
                  }`}
                >
                  {isOverdue ? `Overdue ${task.dueDate}` : isDueToday ? `Due today (${task.dueDate})` : `Due ${task.dueDate}`}
                </span>
              </>
            )}
            {task.reviewedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-slate-600">
                  <ClipboardCheck className="w-3 h-3" aria-hidden="true" />
                  Reviewed
                </span>
              </>
            )}
          </div>
        </button>
      </div>

      <div className="flex items-center gap-1.5 pl-10 sm:pl-0 shrink-0">
        {confirmingDelete ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              disabled={busy}
              className="px-2.5 py-1.5 min-h-[36px] text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={busy}
              className="px-2.5 py-1.5 min-h-[36px] text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md whitespace-nowrap shrink-0"
            >
              Confirm Delete
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onReview(task)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Review</span>
            </button>

            <button
              type="button"
              onClick={() => onEdit(task)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit</span>
            </button>

            {!task.completed && (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                aria-label={`Delete uncompleted task ${task.title}`}
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Delete</span>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};
