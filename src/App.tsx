import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  CheckCircle2,
  ClipboardCheck,
  ListChecks,
  ListPlus,
  Menu,
  Plus,
  Search,
} from 'lucide-react';
import { auth, signOutUser } from './lib/firebase';
import {
  createList,
  createTask,
  deleteListAndReassignTasks,
  deleteUncompletedTask,
  saveTaskReview,
  seedStarterTasks,
  subscribeToLists,
  subscribeToTasks,
  toggleTaskCompletion,
  updateList,
  updateTaskDetails,
} from './services/todoService';
import {
  VALIDATION_LIMITS,
  type ListColor,
  type PriorityFilter,
  type SortOption,
  type Task,
  type TaskEditInput,
  type TaskList,
  type TaskPriority,
  type TaskReviewInput,
  type WorkspaceView,
} from './types/todo';
import { AuthGateScreen } from './components/AuthGateScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ReviewQueueView } from './components/ReviewQueueView';
import { Sidebar } from './components/Sidebar';
import { TaskFormModal } from './components/TaskFormModal';
import { TaskReviewPanel } from './components/TaskReviewPanel';
import { TaskRow } from './components/TaskRow';

const PRIORITY_RANK: Record<TaskPriority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

function TasklineWorkspace() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [lists, setLists] = useState<TaskList[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  const [activeView, setActiveView] = useState<WorkspaceView>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [sortOption, setSortOption] = useState<SortOption>('created-desc');

  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState<TaskPriority>('medium');
  const [quickDueDate, setQuickDueDate] = useState('');
  const [quickAdding, setQuickAdding] = useState(false);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    task: Task | null;
  }>({ isOpen: false, mode: 'create', task: null });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setLists([]);
        setTasks([]);
        setSelectedTaskId(null);
        setDataLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady || !uid) return;
    setDataLoading(true);
    let listsReady = false;
    let tasksReady = false;

    const unsubLists = subscribeToLists(
      uid,
      (loadedLists) => {
        setLists(loadedLists);
        listsReady = true;
        if (tasksReady) setDataLoading(false);
      },
      (err) => setAsyncError(err)
    );

    const unsubTasks = subscribeToTasks(
      uid,
      (loadedTasks) => {
        setTasks(loadedTasks);
        tasksReady = true;
        if (listsReady) setDataLoading(false);
      },
      (err) => setAsyncError(err)
    );

    return () => {
      unsubLists();
      unsubTasks();
    };
  }, [authReady, uid]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const listNameMap = useMemo(() => {
    const map = new Map<string, string>();
    map.set('inbox', 'Inbox');
    for (const l of lists) {
      map.set(l.id, l.name);
    }
    return map;
  }, [lists]);

  const getListName = (listId: string) => listNameMap.get(listId) ?? 'Inbox';

  const currentDefaultListId = useMemo(() => {
    if (activeView.startsWith('list:')) {
      return activeView.slice(5);
    }
    return 'inbox';
  }, [activeView]);

  const activeBreadcrumb = useMemo(() => {
    if (activeView === 'all') return 'All Tasks';
    if (activeView === 'pending') return 'Not Completed';
    if (activeView === 'review') return 'Review Queue';
    if (activeView === 'completed') return 'Completed';
    if (activeView.startsWith('list:')) {
      return getListName(activeView.slice(5));
    }
    return 'All Tasks';
  }, [activeView, listNameMap]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId]
  );

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const listFiltered = tasks.filter((task) => {
      if (activeView === 'pending' && task.completed) return false;
      if (activeView === 'completed' && !task.completed) return false;
      if (activeView.startsWith('list:')) {
        const targetListId = activeView.slice(5);
        if (task.listId !== targetListId) return false;
      }
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      if (q) {
        const matchesTitle = task.title.toLowerCase().includes(q);
        const matchesNotes = task.notes.toLowerCase().includes(q);
        const matchesReview = task.reviewNotes.toLowerCase().includes(q);
        if (!matchesTitle && !matchesNotes && !matchesReview) return false;
      }
      return true;
    });

    listFiltered.sort((a, b) => {
      if (sortOption === 'priority-desc') {
        const diff = PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
        if (diff !== 0) return diff;
      } else if (sortOption === 'due-asc') {
        if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
      } else if (sortOption === 'title-asc') {
        return a.title.localeCompare(b.title);
      }
      const aTime = a.createdAt ? a.createdAt.toMillis() : Date.now();
      const bTime = b.createdAt ? b.createdAt.toMillis() : Date.now();
      return bTime - aTime;
    });

    return listFiltered;
  }, [tasks, activeView, priorityFilter, searchQuery, sortOption]);

  const pendingTasks = useMemo(
    () => filteredTasks.filter((t) => !t.completed),
    [filteredTasks]
  );

  const completedTasks = useMemo(
    () => filteredTasks.filter((t) => t.completed),
    [filteredTasks]
  );

  const allPendingTasks = useMemo(
    () => tasks.filter((t) => !t.completed),
    [tasks]
  );

  const totalPendingCount = allPendingTasks.length;
  const totalCompletedCount = tasks.length - totalPendingCount;

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <p className="text-sm text-slate-500">Loading workspace...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthGateScreen />;
  }

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim() || !uid) return;
    setQuickAdding(true);
    try {
      await createTask(uid, {
        listId: currentDefaultListId,
        title: quickTitle,
        notes: '',
        priority: quickPriority,
        dueDate: quickDueDate,
      });
      setQuickTitle('');
      setQuickDueDate('');
      setNotice('Task added.');
    } finally {
      setQuickAdding(false);
    }
  };

  const handleToggleComplete = async (task: Task) => {
    const next = !task.completed;
    await toggleTaskCompletion(task.id, next);
    setNotice(next ? 'Task ticked as completed.' : 'Task marked as not completed.');
  };

  const handleDeleteUncompleted = async (task: Task) => {
    await deleteUncompletedTask(task);
    if (selectedTaskId === task.id) {
      setSelectedTaskId(null);
    }
    setNotice('Uncompleted task deleted.');
  };

  const handleSaveReview = async (taskId: string, input: TaskReviewInput) => {
    await saveTaskReview(taskId, input);
    setNotice('Task review saved.');
  };

  const handleModalSubmit = async (data: TaskEditInput) => {
    if (!uid) return;
    if (modalState.mode === 'edit' && modalState.task) {
      await updateTaskDetails(modalState.task.id, data);
      setNotice('Task updated.');
    } else {
      await createTask(uid, data);
      setNotice('Task added.');
    }
  };

  const handleDeleteList = async (list: TaskList) => {
    const affectedIds = tasks.filter((t) => t.listId === list.id).map((t) => t.id);
    await deleteListAndReassignTasks(list.id, affectedIds);
    if (activeView === `list:${list.id}`) {
      setActiveView('all');
    }
    setNotice(`List "${list.name}" deleted. Tasks moved to Inbox.`);
  };

  const handleSeedStarters = async () => {
    if (!uid || seeding) return;
    setSeeding(true);
    try {
      await seedStarterTasks(uid);
      setNotice('Sample lists and tasks added.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="h-screen bg-slate-50 text-slate-900 flex overflow-hidden">
      <Sidebar
        user={user}
        activeView={activeView}
        onSelectView={(view) => {
          setActiveView(view);
          if (view === 'review') setSelectedTaskId(null);
        }}
        lists={lists}
        tasks={tasks}
        onCreateList={async (name, color) => {
          await createList(user.uid, name, color);
          setNotice(`List "${name}" created.`);
        }}
        onRenameList={async (listId, name, color: ListColor) => {
          await updateList(listId, name, color);
          setNotice('List updated.');
        }}
        onDeleteList={handleDeleteList}
        onSignOut={signOutUser}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg min-w-[40px] min-h-[40px] flex items-center justify-center"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline">Workspace</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
              <h1 className="font-display font-semibold text-slate-900 truncate">{activeBreadcrumb}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {notice && (
              <span className="hidden md:inline text-xs font-medium text-emerald-700 whitespace-nowrap">
                {notice}
              </span>
            )}
            <button
              type="button"
              onClick={() => setModalState({ isOpen: true, mode: 'create', task: null })}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New Task</span>
            </button>
          </div>
        </header>

        <div className="flex-1 flex min-h-0 overflow-hidden">
          <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Summary Strip */}
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                <div className="bg-white border border-slate-200 rounded-xl px-4 py-3">
                  <p className="text-xs text-slate-500">Not Completed</p>
                  <p className="mt-1 font-mono-tabular text-xl font-semibold text-slate-900">
                    {totalPendingCount}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl px-4 py-3">
                  <p className="text-xs text-slate-500">Completed</p>
                  <p className="mt-1 font-mono-tabular text-xl font-semibold text-emerald-700">
                    {totalCompletedCount}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl px-4 py-3">
                  <p className="text-xs text-slate-500">Reviewed</p>
                  <p className="mt-1 font-mono-tabular text-xl font-semibold text-blue-700">
                    {tasks.filter((t) => Boolean(t.reviewedAt)).length}
                  </p>
                </div>
              </div>

              {activeView === 'review' ? (
                <ReviewQueueView
                  pendingTasks={allPendingTasks}
                  getListName={getListName}
                  onToggleComplete={handleToggleComplete}
                  onOpenEdit={(task) => setModalState({ isOpen: true, mode: 'edit', task })}
                  onSaveReview={handleSaveReview}
                  onDeleteUncompleted={handleDeleteUncompleted}
                  onBackToAll={() => setActiveView('all')}
                />
              ) : (
                <>
                  {/* Quick Add Task Bar */}
                  {activeView !== 'completed' && (
                    <form
                      onSubmit={handleQuickAdd}
                      className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
                    >
                      <input
                        type="text"
                        value={quickTitle}
                        onChange={(e) => setQuickTitle(e.target.value)}
                        maxLength={VALIDATION_LIMITS.TASK_TITLE_MAX}
                        placeholder={`Add a task to ${getListName(currentDefaultListId)}...`}
                        aria-label="Quick add task title"
                        className="flex-1 px-3 py-2 min-h-[40px] text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-700"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          value={quickPriority}
                          onChange={(e) => setQuickPriority(e.target.value as TaskPriority)}
                          aria-label="Quick add priority"
                          className="px-2.5 py-2 min-h-[40px] text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                        >
                          <option value="high">High</option>
                          <option value="medium">Medium</option>
                          <option value="low">Low</option>
                        </select>
                        <input
                          type="date"
                          value={quickDueDate}
                          onChange={(e) => setQuickDueDate(e.target.value)}
                          aria-label="Quick add due date"
                          className="px-2.5 py-2 min-h-[40px] text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 font-mono-tabular"
                        />
                        <button
                          type="submit"
                          disabled={quickAdding || !quickTitle.trim()}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          <ListPlus className="w-4 h-4" aria-hidden="true" />
                          <span>Add</span>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Search & Filter Toolbar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-sm">
                      <Search
                        className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search tasks or notes..."
                        aria-label="Search tasks"
                        className="w-full pl-9 pr-3 py-2 min-h-[40px] text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div
                        role="group"
                        aria-label="Filter by priority"
                        className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
                      >
                        {(['all', 'high', 'medium', 'low'] as const).map((level) => (
                          <button
                            key={level}
                            type="button"
                            onClick={() => setPriorityFilter(level)}
                            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                              priorityFilter === level
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {level === 'all' ? 'All' : level.charAt(0).toUpperCase() + level.slice(1)}
                          </button>
                        ))}
                      </div>

                      <select
                        value={sortOption}
                        onChange={(e) => setSortOption(e.target.value as SortOption)}
                        aria-label="Sort tasks"
                        className="px-3 py-2 min-h-[36px] text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                      >
                        <option value="created-desc">Newest First</option>
                        <option value="priority-desc">Highest Priority</option>
                        <option value="due-asc">Earliest Due Date</option>
                        <option value="title-asc">Alphabetical</option>
                      </select>
                    </div>
                  </div>

                  {/* Loading Skeleton */}
                  {dataLoading ? (
                    <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
                      {[1, 2, 3, 4].map((row) => (
                        <div key={row} className="px-4 py-3.5 flex items-center gap-3 animate-pulse">
                          <div className="w-5 h-5 rounded bg-slate-200 shrink-0" />
                          <div className="flex-1 space-y-2">
                            <div className="h-4 w-2/3 bg-slate-200 rounded" />
                            <div className="h-3 w-1/3 bg-slate-100 rounded" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : tasks.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
                      <div className="w-11 h-11 mx-auto rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center">
                        <CheckCircle2 className="w-5 h-5 text-slate-600" aria-hidden="true" />
                      </div>
                      <div className="space-y-1 max-w-md mx-auto">
                        <h2 className="font-display text-lg font-semibold text-slate-900">
                          Your to-do list is ready
                        </h2>
                        <p className="text-sm text-slate-600">
                          Add your first task above, or load a small set of starter tasks to explore ticking,
                          editing, reviewing, and deleting.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setModalState({ isOpen: true, mode: 'create', task: null })}
                          className="px-4 py-2 min-h-[40px] text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
                        >
                          Add First Task
                        </button>
                        <button
                          type="button"
                          onClick={handleSeedStarters}
                          disabled={seeding}
                          className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-60 rounded-lg transition-colors"
                        >
                          <ListChecks className="w-4 h-4 text-slate-500" aria-hidden="true" />
                          <span>{seeding ? 'Loading...' : 'Load Sample Tasks'}</span>
                        </button>
                      </div>
                    </div>
                  ) : filteredTasks.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
                      <p className="text-sm font-medium text-slate-900">No matching tasks</p>
                      <p className="text-xs text-slate-500">
                        Try clearing your search or priority filter to see all tasks in this view.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {/* Pending / Not Completed Tasks */}
                      {activeView !== 'completed' && (
                        <section aria-label="Not Completed Tasks" className="space-y-2.5">
                          <div className="flex items-center justify-between px-1">
                            <h2 className="text-xs font-semibold text-slate-600">
                              Not Completed <span aria-hidden="true">·</span>{' '}
                              <span className="font-mono-tabular">{pendingTasks.length}</span>
                            </h2>
                            {pendingTasks.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setActiveView('review')}
                                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
                              >
                                <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Open Review Queue</span>
                              </button>
                            )}
                          </div>

                          {pendingTasks.length === 0 ? (
                            <div className="bg-white border border-slate-200 rounded-xl px-4 py-6 text-center text-xs text-slate-500">
                              No uncompleted tasks in this view.
                            </div>
                          ) : (
                            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
                              {pendingTasks.map((task) => (
                                <TaskRow
                                  key={task.id}
                                  task={task}
                                  listName={getListName(task.listId)}
                                  isSelected={selectedTaskId === task.id}
                                  onToggleComplete={handleToggleComplete}
                                  onReview={(t) => setSelectedTaskId(t.id)}
                                  onEdit={(t) => setModalState({ isOpen: true, mode: 'edit', task: t })}
                                  onDeleteUncompleted={handleDeleteUncompleted}
                                />
                              ))}
                            </div>
                          )}
                        </section>
                      )}

                      {/* Completed Tasks */}
                      {activeView !== 'pending' && completedTasks.length > 0 && (
                        <section aria-label="Completed Tasks" className="space-y-2.5">
                          <div className="flex items-center justify-between px-1">
                            <h2 className="text-xs font-semibold text-slate-500">
                              Completed <span aria-hidden="true">·</span>{' '}
                              <span className="font-mono-tabular">{completedTasks.length}</span>
                            </h2>
                          </div>
                          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
                            {completedTasks.map((task) => (
                              <TaskRow
                                key={task.id}
                                task={task}
                                listName={getListName(task.listId)}
                                isSelected={selectedTaskId === task.id}
                                onToggleComplete={handleToggleComplete}
                                onReview={(t) => setSelectedTaskId(t.id)}
                                onEdit={(t) => setModalState({ isOpen: true, mode: 'edit', task: t })}
                                onDeleteUncompleted={handleDeleteUncompleted}
                              />
                            ))}
                          </div>
                        </section>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </main>

          {activeView !== 'review' && selectedTask && (
            <TaskReviewPanel
              task={selectedTask}
              listName={getListName(selectedTask.listId)}
              onClose={() => setSelectedTaskId(null)}
              onToggleComplete={handleToggleComplete}
              onOpenEdit={(t) => setModalState({ isOpen: true, mode: 'edit', task: t })}
              onSaveReview={handleSaveReview}
              onDeleteUncompleted={handleDeleteUncompleted}
            />
          )}
        </div>
      </div>

      <TaskFormModal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        initialTask={modalState.task}
        defaultListId={currentDefaultListId}
        lists={lists}
        onClose={() => setModalState({ isOpen: false, mode: 'create', task: null })}
        onSubmit={handleModalSubmit}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TasklineWorkspace />
    </ErrorBoundary>
  );
}
