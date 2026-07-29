import React, { useState, useEffect } from 'react';
import { Database, Key, Trash2, RefreshCw, Scale, Loader2, KeyRound, ChevronLeft } from 'lucide-react';

export default function Sidebar({
  apiKey,
  setApiKey,
  activeSessionId,
  setActiveSessionId,
  dbStatus,
  triggerIngest,
  sessions,
  loadSession,
  deleteSession,
  onClose,
  onNewChat
}) {
  const [showKey, setShowKey] = useState(false);

  return (
    <div className="w-80 bg-legalNavy border-r border-legalGold/10 flex flex-col h-screen shrink-0 text-slate-200">
      {/* Brand Header */}
      <div className="p-6 border-b border-legalGold/10 flex flex-col items-center justify-center text-center relative">
        <Scale className="w-12 h-12 text-legalGold mb-3 animate-pulse" />
        <h2 className="font-cinzel text-xl font-bold tracking-wider text-legalGold">Criminal Law</h2>
        <p className="text-xs text-slate-400 mt-1 font-lora italic">Transition Navigator Portal</p>
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-slate-500 hover:text-legalGold transition-colors"
          title="Collapse Sidebar"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      </div>

      {/* Sidebar Content Scroll Area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        
        {/* API Key Box */}
        <div className="space-y-3 bg-legalNavy-dark/40 p-4 border border-legalGold/10 rounded-xl">
          <div className="flex items-center gap-2 text-legalGold font-cinzel text-sm font-semibold">
            <Key className="w-4 h-4" />
            <span>Groq API Configuration</span>
          </div>
          <p className="text-xs text-slate-400">Loads from local .env or paste below:</p>
          <div className="relative flex items-center">
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="gsk_..."
              className="w-full bg-legalNavy text-slate-100 text-xs px-3 py-2 pr-8 border border-legalGold/20 rounded-lg focus:outline-none focus:border-legalGold focus:ring-1 focus:ring-legalGold"
            />
            <button
              onClick={() => setShowKey(!showKey)}
              className="absolute right-2 text-slate-400 hover:text-legalGold transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5" />
            </button>
          </div>
          {apiKey ? (
            <div className="text-[11px] text-green-400 bg-green-500/10 px-2.5 py-1 rounded-md border border-green-500/20 text-center font-medium">
              API Key Configured ✓
            </div>
          ) : (
            <div className="text-[11px] text-yellow-400 bg-yellow-500/10 px-2.5 py-1 rounded-md border border-yellow-500/20 text-center font-medium">
              Enter Key to Run Queries
            </div>
          )}
        </div>

        {/* Database Status Box */}
        <div className="space-y-4 bg-legalNavy-dark/40 p-4 border border-legalGold/10 rounded-xl">
          <div className="flex items-center gap-2 text-legalGold font-cinzel text-sm font-semibold">
            <Database className="w-4 h-4" />
            <span>Vector Index Status</span>
          </div>

          {/* Status info */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400">Indexed Sections:</span>
              <span className="font-mono font-bold text-slate-200">{dbStatus.doc_count}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400">Database State:</span>
              {dbStatus.is_ready ? (
                <span className="text-green-400 font-semibold bg-green-500/10 px-2 py-0.5 rounded border border-green-500/20 text-[10px]">
                  READY
                </span>
              ) : (
                <span className="text-red-400 font-semibold bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20 text-[10px]">
                  NOT INDEXED
                </span>
              )}
            </div>
          </div>

          {/* Ingestion progress */}
          {dbStatus.ingestion && dbStatus.ingestion.status !== 'idle' && (
            <div className="space-y-1.5 pt-2 border-t border-legalGold/5">
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-400 font-medium truncate max-w-[150px]">
                  {dbStatus.ingestion.status.split(':')[1] || dbStatus.ingestion.status}
                </span>
                <span className="font-mono font-bold text-legalGold">
                  {Math.round(dbStatus.ingestion.progress * 100)}%
                </span>
              </div>
              <div className="w-full bg-legalNavy h-1.5 rounded-full overflow-hidden border border-legalGold/10">
                <div 
                  className="bg-legalGold h-full transition-all duration-300 rounded-full"
                  style={{ width: `${dbStatus.ingestion.progress * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Build button */}
          <button
            onClick={triggerIngest}
            disabled={dbStatus.ingestion && dbStatus.ingestion.status === 'ingesting'}
            className="w-full bg-legalGold/10 hover:bg-legalGold/25 text-legalGold border border-legalGold/30 hover:border-legalGold/60 disabled:bg-slate-800 disabled:text-slate-500 disabled:border-slate-700 py-2 rounded-lg text-xs font-semibold tracking-wider flex items-center justify-center gap-2 transition-all"
          >
            {dbStatus.ingestion && dbStatus.ingestion.status === 'ingesting' ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>INDEXING...</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-3.5 h-3.5" />
                <span>REBUILD INDEX</span>
              </>
            )}
          </button>
        </div>

        {/* Conversation History */}
        <div className="space-y-3">
          <div className="text-slate-400 font-cinzel text-xs font-semibold tracking-wider border-b border-legalGold/5 pb-2">
            CONVERSATION HISTORY
          </div>
          <button
            onClick={onNewChat}
            className="w-full bg-legalGold/10 hover:bg-legalGold/25 text-legalGold border border-legalGold/30 hover:border-legalGold/60 py-2.5 rounded-xl text-xs font-bold font-cinzel tracking-wider transition-all mb-2 flex items-center justify-center gap-1.5 shadow-md"
          >
            + NEW CONVERSATION
          </button>
          <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
            {sessions.length === 0 ? (
              <p className="text-slate-500 text-xs italic py-2 text-center">No past conversations</p>
            ) : (
              sessions.map((sess) => (
                <div
                  key={sess.id}
                  className={`group flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-colors text-left ${
                    activeSessionId === sess.id
                      ? 'bg-legalGold/10 text-legalGold border border-legalGold/20'
                      : 'hover:bg-legalNavy-light text-slate-300'
                  }`}
                  onClick={() => loadSession(sess.id)}
                >
                  <span className="text-xs truncate w-48 font-medium">{sess.title}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSession(sess.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 hover:text-red-400 text-slate-500 transition-all p-0.5 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Footer Info */}
      <div className="p-4 border-t border-legalGold/10 bg-legalNavy-dark text-[10px] text-slate-500 space-y-1">
        <div><b>Transition Date:</b> July 1, 2024</div>
        <div><b>Statutes covered:</b> IPC-BNS, CrPC-BNSS, IEA-BSA</div>
      </div>
    </div>
  );
}
