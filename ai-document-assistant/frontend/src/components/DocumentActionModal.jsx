import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Loader2, X } from 'lucide-react';

export default function DocumentActionModal({ modalState, onClose }) {
  if (!modalState.open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[82vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">{modalState.title}</h3>
            <p className="text-xs text-slate-500">{modalState.filename}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 text-sm text-slate-700">
          {modalState.loading ? (
            <div className="py-12 flex flex-col items-center gap-2 text-brand-600">
              <Loader2 className="h-7 w-7 animate-spin" />
              <span className="text-xs font-medium">Generating with AI...</span>
            </div>
          ) : modalState.error ? (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-red-700 text-xs">
              {modalState.error}
            </div>
          ) : modalState.type === 'summary' ? (
            <div className="markdown-body leading-relaxed">
              <ReactMarkdown>{modalState.summary || ''}</ReactMarkdown>
            </div>
          ) : (
            <div className="space-y-3">
              {(modalState.faqs || []).map((faq, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="font-semibold text-slate-900">
                    Q{idx + 1}: {faq.question}
                  </div>
                  <p className="mt-1.5 text-slate-700 leading-relaxed">{faq.answer}</p>
                  {faq.reference && (
                    <div className="mt-2 text-[11px] font-medium text-brand-600">
                      Reference: {faq.reference}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
