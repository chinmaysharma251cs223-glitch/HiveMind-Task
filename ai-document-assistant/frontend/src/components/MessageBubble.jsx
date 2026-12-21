import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Bot, ChevronDown, ChevronUp, FileText, User } from 'lucide-react';

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  const [showRefs, setShowRefs] = useState(false);
  const references = message.references || [];

  return (
    <div className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="h-8 w-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center shrink-0 mt-0.5">
          <Bot className="h-4 w-4" />
        </div>
      )}

      <div className={`max-w-2xl ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
            isUser
              ? 'bg-brand-500 text-white rounded-tr-sm'
              : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm'
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className="markdown-body">
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </div>
          )}
        </div>

        {!isUser && references.length > 0 && (
          <div className="mt-2 w-full">
            <button
              type="button"
              onClick={() => setShowRefs(!showRefs)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              <FileText className="h-3.5 w-3.5" />
              {references.length} Source Reference{references.length > 1 ? 's' : ''}
              {showRefs ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>

            {showRefs && (
              <div className="mt-2 space-y-2">
                {references.map((ref) => (
                  <div
                    key={`${ref.document_id}-${ref.chunk_index}`}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 font-semibold text-slate-700">
                      <span className="truncate">
                        [{ref.index}] {ref.filename}
                        {ref.page_number ? ` — Page ${ref.page_number}` : ''}
                      </span>
                      <span className="shrink-0 rounded-full bg-brand-100 text-brand-700 px-2 py-0.5 text-[10px]">
                        Match {(ref.score * 100).toFixed(0)}%
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600 leading-snug">{ref.excerpt}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {isUser && (
        <div className="h-8 w-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
          <User className="h-4 w-4" />
        </div>
      )}
    </div>
  );
}
