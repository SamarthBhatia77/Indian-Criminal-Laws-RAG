import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar';
import ChatTab from './components/ChatTab';
import TranslatorTab from './components/TranslatorTab';
import DashboardTab from './components/DashboardTab';
import { MessageSquare, Languages, BarChart3, Scale, ChevronRight, ChevronUp } from 'lucide-react';

export default function App() {
  // Tab control: 'chat', 'translate', 'dashboard'
  const [activeTab, setActiveTab] = useState('chat');
  
  // State management
  const [apiKey, setApiKey] = useState('');
  const [query, setQuery] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [dbStatus, setDbStatus] = useState({
    doc_count: 0,
    is_ready: false,
    ingestion: { progress: 0.0, status: 'idle' },
    bg_image: ''
  });

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const mainRef = useRef(null);

  const handleScroll = (e) => {
    if (e.target.scrollTop > 200) {
      setShowScrollTop(true);
    } else {
      setShowScrollTop(false);
    }
  };

  const scrollToTop = () => {
    mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Load database status
  const fetchDbStatus = async () => {
    try {
      const res = await fetch('/api/db-status');
      const data = await res.json();
      setDbStatus(data);
      // Auto-load API key from environment if loaded from server
      if (data.is_ready && !apiKey) {
        // If server returns success, API key is ready in backend environment
        setApiKey(localStorage.getItem('groq_api_key') || 'Environment Loaded');
      }
    } catch (e) {
      console.error("Error loading DB status:", e);
    }
  };

  // Load chat session list
  const fetchSessions = async () => {
    try {
      const res = await fetch('/api/sessions');
      const data = await res.json();
      setSessions(data);
    } catch (e) {
      console.error("Error loading chat sessions:", e);
    }
  };

  // Initial load
  useEffect(() => {
    fetchDbStatus();
    fetchSessions();
    const storedKey = localStorage.getItem('groq_api_key');
    if (storedKey) setApiKey(storedKey);
  }, []);

  // Poll database status if ingestion task is running
  useEffect(() => {
    let intervalId;
    if (dbStatus.ingestion && dbStatus.ingestion.status.startsWith('ingesting')) {
      intervalId = setInterval(() => {
        fetchDbStatus();
      }, 2500);
    }
    return () => clearInterval(intervalId);
  }, [dbStatus.ingestion]);

  // Persist local API key modifications
  useEffect(() => {
    if (apiKey && apiKey !== 'Environment Loaded') {
      localStorage.setItem('groq_api_key', apiKey);
    }
  }, [apiKey]);

  // Trigger index building
  const triggerIngest = async () => {
    try {
      const res = await fetch('/api/ingest', { method: 'POST' });
      if (!res.ok) {
        const err = await res.json();
        alert(err.detail || "Failed to trigger ingestion.");
        return;
      }
      fetchDbStatus();
    } catch (e) {
      console.error("Error rebuilding index:", e);
    }
  };

  // Load chat details
  const handleLoadSession = async (sessionId) => {
    try {
      const res = await fetch(`/api/sessions/${sessionId}`);
      if (res.ok) {
        const history = await res.json();
        setChatHistory(history);
        setActiveSessionId(sessionId);
        setActiveTab('chat');
      }
    } catch (e) {
      console.error("Error loading chat session:", e);
    }
  };

  // Delete chat
  const handleDeleteSession = async (sessionId) => {
    if (!confirm("Are you sure you want to delete this chat history?")) return;
    try {
      const res = await fetch(`/api/sessions/${sessionId}`, { method: 'DELETE' });
      if (res.ok) {
        fetchSessions();
        if (activeSessionId === sessionId) {
          setChatHistory([]);
          setActiveSessionId(null);
        }
      }
    } catch (e) {
      console.error("Error deleting session:", e);
    }
  };

  // Send message to LLM Chat
  const handleSendPrompt = async () => {
    if (!query.trim() || loading) return;
    
    // Create new temp history to show immediately
    const userMsg = { role: 'user', content: query };
    const prevHistory = [...chatHistory];
    setChatHistory([...prevHistory, userMsg]);
    setQuery('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: query,
          chat_history: prevHistory,
          chat_id: activeSessionId,
          api_key: apiKey === 'Environment Loaded' ? null : apiKey
        })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to communicate with LLM.");
      }

      const data = await res.json();
      setChatHistory([
        ...prevHistory,
        userMsg,
        { role: 'assistant', content: data.response, citations: data.citations }
      ]);
      setActiveSessionId(data.chat_id);
      fetchSessions(); // Refresh list to update names
    } catch (err) {
      setChatHistory([
        ...prevHistory,
        userMsg,
        { role: 'assistant', content: `Error: ${err.message}. Please verify your API Key and database status.` }
      ]);
    } finally {
      setLoading(false);
    }
  };

  // New Chat initializer
  const handleNewChat = () => {
    setChatHistory([]);
    setActiveSessionId(null);
    setActiveTab('chat');
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-legalNavy-dark font-sans antialiased text-slate-200">
      
      {/* Sidebar Panel */}
      <div className={`transition-all duration-300 ease-in-out shrink-0 ${sidebarOpen ? 'w-80 border-r border-legalGold/10' : 'w-0 overflow-hidden border-r-0'}`}>
        <Sidebar
          apiKey={apiKey}
          setApiKey={setApiKey}
          activeSessionId={activeSessionId}
          setActiveSessionId={setActiveSessionId}
          dbStatus={dbStatus}
          triggerIngest={triggerIngest}
          sessions={sessions}
          loadSession={handleLoadSession}
          deleteSession={handleDeleteSession}
          onClose={() => setSidebarOpen(false)}
          onNewChat={handleNewChat}
        />
      </div>

      {/* Main Content Area - Outer scroll container so header & tabs scroll out of view */}
      <div 
        ref={mainRef}
        onScroll={handleScroll}
        className="flex-1 flex flex-col h-full overflow-y-auto relative"
      >
        
        {/* Toggle Bookmark (appears when sidebar is closed) */}
        {!sidebarOpen && (
          <button
            onClick={() => setSidebarOpen(true)}
            className="fixed left-0 top-6 bg-legalGold/15 hover:bg-legalGold/30 text-legalGold border border-l-0 border-legalGold/30 hover:border-legalGold/60 rounded-r-xl px-2.5 py-4 transition-all z-20 flex items-center shadow-2xl"
            title="Open Sidebar"
          >
            <ChevronRight className="w-4.5 h-4.5" />
          </button>
        )}

        {/* Header decoration */}
        <header className="py-6 border-b border-legalGold/10 shrink-0 text-center relative bg-legalNavy/20">
          <h1 className="font-cinzel text-2xl md:text-3xl font-extrabold tracking-widest text-legalGold mb-1">
            INDIAN CRIMINAL LAW TRANSITION PORTAL
          </h1>
          <div className="w-32 h-[1px] bg-gradient-to-r from-transparent via-legalGold to-transparent mx-auto my-2" />
          <p className="text-xs text-slate-400 font-lora italic">
            A Comparative RAG Navigation Tool for Legal & Policy Researchers
          </p>
        </header>

        {/* Tab Navigator */}
        <div className="flex justify-center border-b border-legalGold/10 bg-legalNavy/10 shrink-0">
          <div className="flex space-x-6 py-2">
            
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex items-center gap-2 px-4 py-2 border-b-2 text-xs font-semibold font-cinzel tracking-wider transition-all duration-300 ${
                activeTab === 'chat'
                  ? 'border-legalGold text-legalGold'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Comparative Chatbot (RAG)</span>
            </button>

            <button
              onClick={() => setActiveTab('translate')}
              className={`flex items-center gap-2 px-4 py-2 border-b-2 text-xs font-semibold font-cinzel tracking-wider transition-all duration-300 ${
                activeTab === 'translate'
                  ? 'border-legalGold text-legalGold'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Languages className="w-4 h-4" />
              <span>Section Translator</span>
            </button>

            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-2 px-4 py-2 border-b-2 text-xs font-semibold font-cinzel tracking-wider transition-all duration-300 ${
                activeTab === 'dashboard'
                  ? 'border-legalGold text-legalGold'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Law Reform Dashboard</span>
            </button>

          </div>
        </div>

        {/* Tab Content Box */}
        <main className="flex-1 px-8 py-6 relative">
          


          <div className="max-w-6xl mx-auto h-full">
            {activeTab === 'chat' && (
              <ChatTab
                chatHistory={chatHistory}
                query={query}
                setQuery={setQuery}
                loading={loading}
                sendPrompt={handleSendPrompt}
                bgImage={dbStatus.bg_image}
                dbReady={dbStatus.is_ready}
              />
            )}

            {activeTab === 'translate' && (
              <TranslatorTab />
            )}

            {activeTab === 'dashboard' && (
              <DashboardTab />
            )}
          </div>
        </main>

        {/* Floating Scroll to Top button */}
        {showScrollTop && (
          <button
            onClick={scrollToTop}
            className="fixed bottom-24 right-8 bg-legalGold text-legalNavy hover:bg-white hover:text-legalNavy rounded-full p-3 shadow-2xl transition-all duration-300 z-30 hover:-translate-y-1 animate-fade-in"
            title="Scroll to Top"
          >
            <ChevronUp className="w-5 h-5 stroke-[2.5]" />
          </button>
        )}

      </div>
    </div>
  );
}
