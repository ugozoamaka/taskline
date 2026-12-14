import React, { useState } from 'react';
import { CheckSquare, ClipboardCheck, FolderKanban, PencilLine, Trash2 } from 'lucide-react';
import { signInWithGoogle } from '../lib/firebase';

export const AuthGateScreen: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          Taskline
        </span>
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <a href="#workflow" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            Workflow
          </a>
          <a href="#features" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            Capabilities
          </a>
        </nav>
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleSignIn}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            {loading ? 'Signing in...' : 'Sign in with Google'}
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <div className="space-y-4">
              <h1
                className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Organize every task from capture to completion
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Keep your work grouped into clear lists, tick items off as you finish them, edit details anytime,
                review pending work in a focused queue, and delete uncompleted tasks cleanly.
              </p>
            </div>

            {error && (
              <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700" role="alert">
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={handleSignIn}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3 min-h-[44px] text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                {loading ? 'Connecting to Google...' : 'Sign in with Google to Start'}
              </button>
              <span className="text-xs text-slate-500">
                Personal workspace synced securely across sessions
              </span>
            </div>
          </div>

          <div
            id="features"
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 flex flex-col justify-between"
          >
            <div className="p-5 flex items-start gap-3.5">
              <FolderKanban className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-slate-900">Structured Lists & Priorities</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Group tasks into Inbox or custom lists with priorities and due dates.
                </p>
              </div>
            </div>
            <div className="p-5 flex items-start gap-3.5">
              <CheckSquare className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-slate-900">Tick Completed Tasks</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Check off finished work with instant completion timestamps and clean archive tracking.
                </p>
              </div>
            </div>
            <div className="p-5 flex items-start gap-3.5">
              <PencilLine className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-slate-900">Edit & Review Queue</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Update task details anytime and step through pending items to record review notes.
                </p>
              </div>
            </div>
            <div id="workflow" className="p-5 flex items-start gap-3.5">
              <Trash2 className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-slate-900">Delete Uncompleted Tasks</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Remove tasks that are not yet completed while keeping finished records safe.
                </p>
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 flex items-center gap-2 text-xs text-slate-500 rounded-b-xl">
              <ClipboardCheck className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              <span>Sign in with your Google account to access your private task list.</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
