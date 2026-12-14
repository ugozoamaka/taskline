import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Folder,
  Inbox,
  ListTodo,
  LogOut,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  VALIDATION_LIMITS,
  type ListColor,
  type Task,
  type TaskList,
  type WorkspaceView,
} from '../types/todo';

interface SidebarProps {
  user: User;
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  lists: TaskList[];
  tasks: Task[];
  onCreateList: (name: string, color: ListColor) => Promise<void>;
  onRenameList: (listId: string, name: string, color: ListColor) => Promise<void>;
  onDeleteList: (list: TaskList) => Promise<void>;
  onSignOut: () => Promise<void>;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const COLOR_ICON_CLASSES: Record<ListColor, string> = {
  slate: 'text-slate-600',
  blue: 'text-blue-700',
  emerald: 'text-emerald-700',
  amber: 'text-amber-700',
  rose: 'text-rose-700',
};

export const Sidebar: React.FC<SidebarProps> = ({
  user,
  activeView,
  onSelectView,
  lists,
  tasks,
  onCreateList,
  onRenameList,
  onDeleteList,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}) => {
  const [addingList, setAddingList] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListColor, setNewListColor] = useState<ListColor>('blue');
  const [editingListId, setEditingListId] = useState<string | null>(null);
  const [editListName, setEditListName] = useState('');
  const [editListColor, setEditListColor] = useState<ListColor>('slate');
  const [confirmDeleteListId, setConfirmDeleteListId] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const totalCount = tasks.length;
  const pendingCount = tasks.filter((t) => !t.completed).length;
  const completedCount = tasks.filter((t) => t.completed).length;
  const inboxPendingCount = tasks.filter((t) => t.listId === 'inbox' && !t.completed).length;

  const getListPendingCount = (listId: string) =>
    tasks.filter((t) => t.listId === listId && !t.completed).length;

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setListError(null);
    if (!newListName.trim()) {
      setListError('Enter a list name.');
      return;
    }
    setSubmitting(true);
    try {
      await onCreateList(newListName, newListColor);
      setNewListName('');
      setNewListColor('blue');
      setAddingList(false);
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Unable to create list.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRenameSubmit = async (e: React.FormEvent, listId: string) => {
    e.preventDefault();
    setListError(null);
    if (!editListName.trim()) {
      setListError('List name cannot be empty.');
      return;
    }
    setSubmitting(true);
    try {
      await onRenameList(listId, editListName, editListColor);
      setEditingListId(null);
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Unable to rename list.');
    } finally {
      setSubmitting(false);
    }
  };

  const navItemClass = (isActive: boolean) =>
    `w-full flex items-center justify-between gap-2 px-3 min-h-[40px] rounded-lg text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
      isActive
        ? 'bg-slate-900 text-white font-medium'
        : 'text-slate-700 hover:bg-slate-200/70 hover:text-slate-900 font-normal'
    }`;

  const content = (
    <aside className="w-[264px] shrink-0 bg-slate-100 border-r border-slate-200 flex flex-col h-full select-none">
      <div className="h-16 px-4 border-b border-slate-200 flex items-center justify-between gap-2">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          Taskline
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg min-w-[40px] min-h-[40px] flex items-center justify-center"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <nav aria-label="Task Views" className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onSelectView('all');
              onCloseMobile();
            }}
            className={navItemClass(activeView === 'all')}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <ListTodo className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">All Tasks</span>
            </span>
            <span className="font-mono-tabular text-xs opacity-80 shrink-0">{totalCount}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectView('pending');
              onCloseMobile();
            }}
            className={navItemClass(activeView === 'pending')}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Inbox className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Not Completed</span>
            </span>
            <span className="font-mono-tabular text-xs opacity-80 shrink-0">{pendingCount}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectView('review');
              onCloseMobile();
            }}
            className={navItemClass(activeView === 'review')}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <ClipboardCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Review Queue</span>
            </span>
            <span className="font-mono-tabular text-xs opacity-80 shrink-0">{pendingCount}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectView('completed');
              onCloseMobile();
            }}
            className={navItemClass(activeView === 'completed')}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Completed</span>
            </span>
            <span className="font-mono-tabular text-xs opacity-80 shrink-0">{completedCount}</span>
          </button>
        </nav>

        <div className="space-y-2 pt-2 border-t border-slate-200">
          <div className="px-2 flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-slate-500">Lists</h2>
            <button
              type="button"
              onClick={() => {
                setAddingList((prev) => !prev);
                setListError(null);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-200/80 rounded transition-colors whitespace-nowrap shrink-0"
              aria-label="Create new list"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New List</span>
            </button>
          </div>

          {listError && (
            <p className="px-2 text-xs text-red-600" role="alert">
              {listError}
            </p>
          )}

          {addingList && (
            <form onSubmit={handleCreateSubmit} className="p-2.5 bg-white border border-slate-200 rounded-lg space-y-2.5">
              <input
                type="text"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                maxLength={VALIDATION_LIMITS.LIST_NAME_MAX}
                placeholder="List name (e.g. Work)"
                autoFocus
                className="w-full px-2.5 py-1.5 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded focus:outline-none focus:border-blue-700"
              />
              <div className="flex items-center justify-between gap-2">
                <select
                  value={newListColor}
                  onChange={(e) => setNewListColor(e.target.value as ListColor)}
                  aria-label="List color"
                  className="px-2 py-1 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded focus:outline-none focus:border-blue-700"
                >
                  <option value="slate">Slate</option>
                  <option value="blue">Blue</option>
                  <option value="emerald">Green</option>
                  <option value="amber">Amber</option>
                  <option value="rose">Rose</option>
                </select>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAddingList(false)}
                    className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 rounded"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-2.5 py-1 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded"
                  >
                    Add
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                onSelectView('list:inbox');
                onCloseMobile();
              }}
              className={navItemClass(activeView === 'list:inbox')}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Folder className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">Inbox</span>
              </span>
              <span className="font-mono-tabular text-xs opacity-80 shrink-0">{inboxPendingCount}</span>
            </button>

            {lists.map((list) => {
              const isSelected = activeView === `list:${list.id}`;
              const isEditing = editingListId === list.id;
              const isConfirmingDelete = confirmDeleteListId === list.id;
              const count = getListPendingCount(list.id);

              if (isEditing) {
                return (
                  <form
                    key={list.id}
                    onSubmit={(e) => handleRenameSubmit(e, list.id)}
                    className="p-2 bg-white border border-slate-200 rounded-lg space-y-2"
                  >
                    <input
                      type="text"
                      value={editListName}
                      onChange={(e) => setEditListName(e.target.value)}
                      maxLength={VALIDATION_LIMITS.LIST_NAME_MAX}
                      autoFocus
                      className="w-full px-2 py-1 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded focus:outline-none focus:border-blue-700"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={editListColor}
                        onChange={(e) => setEditListColor(e.target.value as ListColor)}
                        className="px-2 py-1 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded"
                      >
                        <option value="slate">Slate</option>
                        <option value="blue">Blue</option>
                        <option value="emerald">Green</option>
                        <option value="amber">Amber</option>
                        <option value="rose">Rose</option>
                      </select>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingListId(null)}
                          className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="px-2 py-1 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </form>
                );
              }

              if (isConfirmingDelete) {
                return (
                  <div key={list.id} className="p-2 bg-white border border-red-200 rounded-lg space-y-1.5">
                    <p className="text-xs text-slate-700">
                      Delete <span className="font-medium">{list.name}</span>? Tasks move to Inbox.
                    </p>
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteListId(null)}
                        className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          setSubmitting(true);
                          try {
                            await onDeleteList(list);
                            setConfirmDeleteListId(null);
                          } finally {
                            setSubmitting(false);
                          }
                        }}
                        disabled={submitting}
                        className="px-2 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div key={list.id} className="group flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectView(`list:${list.id}`);
                      onCloseMobile();
                    }}
                    className={`${navItemClass(isSelected)} flex-1 min-w-0`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Folder
                        className={`w-4 h-4 shrink-0 ${isSelected ? 'text-white' : COLOR_ICON_CLASSES[list.color]}`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{list.name}</span>
                    </span>
                    <span className="font-mono-tabular text-xs opacity-80 shrink-0">{count}</span>
                  </button>
                  <div className="flex items-center opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 transition-opacity shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingListId(list.id);
                        setEditListName(list.name);
                        setEditListColor(list.color);
                        setConfirmDeleteListId(null);
                      }}
                      className="p-1.5 text-slate-500 hover:text-slate-900 rounded"
                      aria-label={`Edit list ${list.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteListId(list.id);
                        setEditingListId(null);
                      }}
                      className="p-1.5 text-slate-500 hover:text-red-600 rounded"
                      aria-label={`Delete list ${list.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="p-3 border-t border-slate-200 bg-white flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-900 truncate">
            {user.displayName || 'Workspace User'}
          </p>
          <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[36px] text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
          aria-label="Sign out"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block h-full">{content}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={onCloseMobile} aria-hidden="true" />
          <div className="relative z-50 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
