import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { chatAPI, documentsAPI } from './api/client';
import AuthPage from './components/AuthPage';
import ChatWindow from './components/ChatWindow';
import DocumentActionModal from './components/DocumentActionModal';
import DocumentPanel from './components/DocumentPanel';
import Sidebar from './components/Sidebar';
import { useAuth } from './context/AuthContext';

export default function App() {
  const { user, loading, logout } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [selectedDocIds, setSelectedDocIds] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [bannerError, setBannerError] = useState('');
  const [modalState, setModalState] = useState({
    open: false,
    type: 'summary',
    title: '',
    filename: '',
    loading: false,
    summary: '',
    faqs: [],
    error: '',
  });

  useEffect(() => {
    if (!user) return;
    Promise.all([documentsAPI.list(), chatAPI.listSessions()])
      .then(([docs, sess]) => {
        setDocuments(docs);
        setSessions(sess);
        if (sess.length > 0) {
          setActiveSessionId(sess[0].id);
        }
      })
      .catch(() => setBannerError('Could not load workspace data. Check that the backend is running.'));
  }, [user]);

  useEffect(() => {
    if (!activeSessionId) {
      setMessages([]);
      return;
    }
    chatAPI
      .getMessages(activeSessionId)
      .then(setMessages)
      .catch(() => setBannerError('Failed to load messages for this session.'));
  }, [activeSessionId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-7 w-7 animate-spin text-brand-500" />
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const handleUpload = async (file) => {
    setBannerError('');
    setUploading(true);
    try {
      const created = await documentsAPI.upload(file);
      setDocuments((prev) => [created, ...prev]);
    } catch (err) {
      setBannerError(err.response?.data?.detail || 'Document upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDocument = async (docId) => {
    try {
      await documentsAPI.remove(docId);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      setSelectedDocIds((prev) => prev.filter((id) => id !== docId));
    } catch {
      setBannerError('Could not delete document.');
    }
  };

  const handleToggleDoc = (docId) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const handleSummarize = async (doc) => {
    setModalState({
      open: true,
      type: 'summary',
      title: 'Document Summary',
      filename: doc.filename,
      loading: true,
      summary: '',
      faqs: [],
      error: '',
    });
    try {
      const res = await documentsAPI.summarize(doc.id);
      setModalState((prev) => ({ ...prev, loading: false, summary: res.summary }));
    } catch (err) {
      setModalState((prev) => ({
        ...prev,
        loading: false,
        error: err.response?.data?.detail || 'Failed to summarize document.',
      }));
    }
  };

  const handleGenerateFaqs = async (doc) => {
    setModalState({
      open: true,
      type: 'faqs',
      title: 'Generated FAQs',
      filename: doc.filename,
      loading: true,
      summary: '',
      faqs: [],
      error: '',
    });
    try {
      const res = await documentsAPI.generateFaqs(doc.id);
      setModalState((prev) => ({ ...prev, loading: false, faqs: res.faqs }));
    } catch (err) {
      setModalState((prev) => ({
        ...prev,
        loading: false,
        error: err.response?.data?.detail || 'Failed to generate FAQs.',
      }));
    }
  };

  const handleSendMessage = async (text) => {
    setBannerError('');
    setSending(true);
    const optimisticUser = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: text,
      references: [],
    };
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const res = await chatAPI.sendMessage({
        sessionId: activeSessionId,
        message: text,
        documentIds: selectedDocIds,
      });

      if (!activeSessionId) {
        setActiveSessionId(res.session_id);
        const updatedSessions = await chatAPI.listSessions();
        setSessions(updatedSessions);
      }

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUser.id),
        res.user_message,
        res.assistant_message,
      ]);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUser.id));
      setBannerError(err.response?.data?.detail || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteSession = async (sessionId) => {
    await chatAPI.deleteSession(sessionId);
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    if (activeSessionId === sessionId) {
      setActiveSessionId(null);
      setMessages([]);
    }
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {bannerError && (
        <div className="bg-red-600 text-white text-xs px-4 py-2 flex items-center justify-between">
          <span>{bannerError}</span>
          <button onClick={() => setBannerError('')} className="underline ml-4">
            Dismiss
          </button>
        </div>
      )}

      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          user={user}
          sessions={sessions}
          activeSessionId={activeSessionId}
          onSelectSession={setActiveSessionId}
          onNewChat={() => {
            setActiveSessionId(null);
            setMessages([]);
          }}
          onDeleteSession={handleDeleteSession}
          onLogout={logout}
        />

        <ChatWindow
          messages={messages}
          sending={sending}
          selectedDocCount={selectedDocIds.length}
          totalDocCount={documents.length}
          onSend={handleSendMessage}
        />

        <DocumentPanel
          documents={documents}
          selectedDocIds={selectedDocIds}
          onToggleSelect={handleToggleDoc}
          onUpload={handleUpload}
          onDelete={handleDeleteDocument}
          onSummarize={handleSummarize}
          onGenerateFaqs={handleGenerateFaqs}
          uploading={uploading}
        />
      </div>

      <DocumentActionModal
        modalState={modalState}
        onClose={() => setModalState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
