import React, { useRef, useState } from 'react';
import {
  FileText,
  HelpCircle,
  Loader2,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';

export default function DocumentPanel({
  documents,
  selectedDocIds,
  onToggleSelect,
  onUpload,
  onDelete,
  onSummarize,
  onGenerateFaqs,
  uploading,
}) {
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);

  const handleFiles = (fileList) => {
    const file = fileList?.[0];
    if (file) onUpload(file);
  };

  const formatBytes = (bytes) => {
    if (!bytes) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <aside className="w-80 shrink-0 bg-white border-l border-slate-200 flex flex-col">
      <div className="p-4 border-b border-slate-200">
        <h2 className="text-sm font-semibold text-slate-900">Document Library</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Upload PDF, DOCX, TXT, or MD files to ground the chatbot.
        </p>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            handleFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          className={`mt-3 rounded-xl border-2 border-dashed p-4 text-center cursor-pointer transition ${
            dragActive
              ? 'border-brand-500 bg-brand-50'
              : 'border-slate-300 hover:border-brand-400 hover:bg-slate-50'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.txt,.md,.docx"
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = '';
            }}
          />
          {uploading ? (
            <div className="flex flex-col items-center gap-1.5 text-brand-600">
              <Loader2 className="h-6 w-6 animate-spin" />
              <span className="text-xs font-medium">Indexing document...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1 text-slate-600">
              <UploadCloud className="h-6 w-6 text-brand-500" />
              <span className="text-xs font-medium">Click or drag file to upload</span>
              <span className="text-[11px] text-slate-400">PDF, DOCX, TXT, MD</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-1">
          <span>Uploaded ({documents.length})</span>
          <span>
            {selectedDocIds.length > 0 ? `${selectedDocIds.length} filtered` : 'All active'}
          </span>
        </div>

        {documents.length === 0 ? (
          <div className="text-center py-8 px-4 text-xs text-slate-400">
            No documents uploaded yet. Upload your first file above to start asking questions.
          </div>
        ) : (
          documents.map((doc) => {
            const isSelected = selectedDocIds.includes(doc.id);
            return (
              <div
                key={doc.id}
                className={`rounded-xl border p-3 transition ${
                  isSelected
                    ? 'border-brand-500 bg-brand-50/40'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggleSelect(doc.id)}
                    className="mt-1 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    title="Filter chat to this document"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-brand-500" />
                      <span className="text-xs font-semibold text-slate-800 truncate" title={doc.filename}>
                        {doc.filename}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
                      <span className="uppercase font-medium">{doc.file_type}</span>
                      <span>•</span>
                      <span>{doc.page_count}p</span>
                      <span>•</span>
                      <span>{doc.chunk_count} chunks</span>
                      <span>•</span>
                      <span>{formatBytes(doc.file_size)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDelete(doc.id)}
                    title="Delete document"
                    className="text-slate-400 hover:text-red-500 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSummarize(doc)}
                    className="flex-1 flex items-center justify-center gap-1 rounded-lg bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700 text-[11px] font-medium py-1.5 transition"
                  >
                    <Sparkles className="h-3 w-3" />
                    Summarize
                  </button>
                  <button
                    type="button"
                    onClick={() => onGenerateFaqs(doc)}
                    className="flex-1 flex items-center justify-center gap-1 rounded-lg bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700 text-[11px] font-medium py-1.5 transition"
                  >
                    <HelpCircle className="h-3 w-3" />
                    FAQs
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
