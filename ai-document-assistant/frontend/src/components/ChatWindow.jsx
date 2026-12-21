import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Send, Sparkles } from 'lucide-react';
import MessageBubble from './MessageBubble';

const QUICK_PROMPTS = [
  'Summarize my uploaded documents with key takeaways',
  'Generate 5 FAQs based on my documents',
  'What are the most important concepts covered in these notes?',
];

export default function ChatWindow({
  messages,
  sending,
  selectedDocCount,
  totalDocCount,
  onSend,
}) {
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    onSend(trimmed);
    setInput('');
  };

  return (
    <main className="flex-1 flex flex-col min-w-0 bg-slate-50">
      <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
        <div>
          <h1 className="text-sm font-semibold text-slate-900">Document Q&amp;A Workspace</h1>
          <p className="text-xs text-slate-500">
            {selectedDocCount > 0
              ? `Searching ${selectedDocCount} selected document${selectedDocCount > 1 ? 's' : ''}`
              : totalDocCount > 0
              ? `Searching all ${totalDocCount} uploaded document${totalDocCount > 1 ? 's' : ''}`
              : 'Upload a document on the right to get started'}
          </p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto">
            <div className="h-12 w-12 rounded-2xl bg-brand-100 text-brand-600 flex items-center justify-center mb-4">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-semibold text-slate-800">Ask anything about your documents</h2>
            <p className="text-sm text-slate-500 mt-1">
              Every answer is grounded in your uploaded PDFs and notes with expandable source references.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSend(prompt)}
                  className="rounded-full border border-slate-200 bg-white hover:border-brand-400 hover:text-brand-600 px-3.5 py-1.5 text-xs text-slate-700 transition shadow-sm"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => <MessageBubble key={msg.id} message={msg} />)
        )}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-slate-500 pl-11">
            <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
            Searching documents and crafting grounded answer...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-4 bg-white border-t border-slate-200">
        <div className="max-w-3xl mx-auto flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question, request a summary, or generate FAQs..."
            className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white px-4 py-2.5 text-sm font-medium transition disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            Send
          </button>
        </div>
      </form>
    </main>
  );
}
