import React from 'react';
import { BookOpen, LogOut, MessageSquare, Plus, Trash2 } from 'lucide-react';

export default function Sidebar({
  user,
  sessions,
  activeSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  onLogout,
}) {
  return (
    <aside className="w-64 shrink-0 bg-slate-900 text-slate-100 flex flex-col border-r border-slate-800">
      <div className="p-4 border-b border-slate-800 flex items-center gap-2.5">
        <div className="h-8 w-8 rounded-lg bg-brand-500 flex items-center justify-center">
          <BookOpen className="h-4 w-4 text-white" />
        </div>
        <div className="truncate">
          <div className="text-sm font-semibold">Doc Assistant</div>
          <div className="text-[11px] text-slate-400">LangChain + LangGraph</div>
        </div>
      </div>

      <div className="p-3">
        <button
          onClick={onNewChat}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium py-2 px-3 transition"
        >
          <Plus className="h-4 w-4" />
          New Chat
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 space-y-1">
        <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Chat History
        </div>
        {sessions.length === 0 ? (
          <p className="px-2 py-3 text-xs text-slate-500">No conversations yet.</p>
        ) : (
          sessions.map((session) => {
            const active = session.id === activeSessionId;
            return (
              <div
                key={session.id}
                onClick={() => onSelectSession(session.id)}
                className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition ${
                  active
                    ? 'bg-slate-800 text-white font-medium'
                    : 'text-slate-300 hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <MessageSquare className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">{session.title}</span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteSession(session.id);
                  }}
                  title="Delete conversation"
                  className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-400 transition"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>

      <div className="p-3 border-t border-slate-800 flex items-center justify-between gap-2">
        <div className="truncate">
          <div className="text-xs font-medium text-white truncate">{user?.full_name}</div>
          <div className="text-[11px] text-slate-400 truncate">{user?.email}</div>
        </div>
        <button
          onClick={onLogout}
          title="Sign out"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
}
