import React, { useRef, useEffect } from 'react';
import { Send, BookOpen, MessageSquare, AlertCircle, HelpCircle, Loader2 } from 'lucide-react';

// Custom inline renderer for bold, underlines, and code blocks
const renderInline = (str) => {
  let html = str;
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-legalGold">$1</strong>');
  html = html.replace(/<u>(.*?)<\/u>/g, '<u class="underline decoration-legalGold/50">$1</u>');
  html = html.replace(/`(.*?)`/g, '<code class="bg-legalNavy px-1.5 py-0.5 rounded text-xs font-mono border border-slate-700 text-slate-300 font-semibold">$1</code>');
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
};

// Custom parser to translate markdown blocks into Tailwind styled elements
const parseBlocks = (text) => {
  if (!text) return null;
  const lines = text.split('\n');
  const blocks = [];
  
  let currentList = [];
  let currentTable = [];
  
  const flushList = () => {
    if (currentList.length > 0) {
      blocks.push(
        <ul key={`list-${blocks.length}`} className="list-disc list-inside ml-4 space-y-1.5 mb-4 text-slate-300 font-lora text-[16px]">
          {currentList.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      currentList = [];
    }
  };

  const flushTable = () => {
    if (currentTable.length > 0) {
      const rows = currentTable.map(line => 
        line.split('|').map(cell => cell.trim()).filter((_, idx, arr) => idx > 0 && idx < arr.length - 1)
      );
      
      if (rows.length > 0) {
        const headers = rows[0];
        const separatorLine = rows[1];
        const bodyRows = rows.slice(2);
        
        blocks.push(
          <div key={`table-${blocks.length}`} className="overflow-x-auto my-4 border border-legalGold/10 rounded-xl bg-legalNavy-dark/30 shadow-md">
            <table className="min-w-full divide-y divide-legalGold/10 text-sm">
              <thead className="bg-legalGold/5 font-cinzel text-legalGold">
                <tr>
                  {headers.map((h, idx) => (
                    <th key={idx} className="px-4 py-2.5 text-left font-semibold tracking-wider border-b border-legalGold/10">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-legalGold/5 text-slate-300 font-lora">
                {bodyRows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-legalNavy-light/20 transition-colors">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-4 py-2 border-r border-legalGold/5 last:border-r-0">{renderInline(cell)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      currentTable = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    if (line.startsWith('|')) {
      flushList();
      currentTable.push(line);
      continue;
    } else {
      flushTable();
    }
    
    if (line.startsWith('-') || line.startsWith('*')) {
      const itemContent = line.slice(1).trim();
      currentList.push(itemContent);
      continue;
    } else {
      flushList();
    }
    
    if (line === '---') {
      blocks.push(<hr key={i} className="border-t border-legalGold/15 my-6" />);
      continue;
    }
    
    if (line.startsWith('###')) {
      const headerContent = line.slice(3).trim();
      blocks.push(
        <h3 key={i} className="font-cinzel text-base font-bold text-legalGold mt-5 mb-2.5 border-b border-dashed border-legalGold/20 pb-1 tracking-wide">
          {renderInline(headerContent)}
        </h3>
      );
      continue;
    }
    
    if (line.startsWith('##')) {
      const headerContent = line.slice(2).trim();
      blocks.push(
        <h2 key={i} className="font-cinzel text-lg font-bold text-legalGold mt-6 mb-3 tracking-wider border-b border-legalGold/10 pb-1.5">
          {renderInline(headerContent)}
        </h2>
      );
      continue;
    }

    if (line.startsWith('#')) {
      const headerContent = line.slice(1).trim();
      blocks.push(
        <h1 key={i} className="font-cinzel text-xl font-bold text-legalGold mt-7 mb-4 tracking-widest text-center">
          {renderInline(headerContent)}
        </h1>
      );
      continue;
    }
    
    if (line === '') {
      continue;
    }
    
    blocks.push(
      <p key={i} className="font-lora text-[16.5px] leading-relaxed text-slate-300 mb-4">
        {renderInline(line)}
      </p>
    );
  }
  
  flushList();
  flushTable();
  
  return blocks;
};

export default function ChatTab({
  chatHistory,
  query,
  setQuery,
  loading,
  sendPrompt,
  bgImage,
  dbReady
}) {
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatHistory, loading]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendPrompt();
    }
  };

  return (
    <div className="flex flex-col relative w-full">
      
      {/* Messages List Area (flows naturally with the page layout) */}
      <div 
        className="p-6 rounded-2xl border border-legalGold/10 bg-legalNavy shadow-2xl relative mb-4 min-h-[450px]"
        style={{
          backgroundImage: bgImage ? `linear-gradient(rgba(11, 15, 23, 0.94), rgba(11, 15, 23, 0.94)), url(${bgImage})` : 'none',
          backgroundSize: '320px',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center 180px',
        }}
      >
        {!dbReady ? (
          <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-400 gap-3">
            <AlertCircle className="w-12 h-12 text-yellow-500 animate-pulse" />
            <p className="font-cinzel text-sm font-semibold tracking-wider text-yellow-500">Database Index Required</p>
            <p className="text-xs text-slate-500 max-w-sm text-center">
              Please trigger the "Rebuild Index" routine in the sidebar to compile legal transition provisions before chatting.
            </p>
          </div>
        ) : chatHistory.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-400 gap-3">
            <MessageSquare className="w-10 h-10 text-legalGold/30" />
            <p className="font-cinzel text-sm font-semibold tracking-wider text-legalGold/60">Ask the AI Legal Assistant</p>
            <p className="text-xs text-slate-500 max-w-sm text-center font-lora italic">
              "How did the punishments for rape change in BNS?" or "What is zero FIR registration?"
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {chatHistory.map((msg, index) => (
              <div 
                key={index} 
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} animate-fade-in`}
              >
                {/* Message Box */}
                <div 
                  className={
                    msg.role === 'user'
                      ? 'bg-legalNavy-light/80 border border-white/5 border-r-4 border-r-blue-500 px-5 py-4 rounded-xl w-full shadow-lg text-slate-200'
                      : 'bg-legalNavy-dark/70 border border-legalGold/10 border-l-4 border-l-legalGold px-6 py-5 rounded-xl w-full shadow-xl text-slate-300'
                  }
                >
                  <div className="text-[10px] font-bold tracking-wider text-slate-500 uppercase font-cinzel mb-2">
                    {msg.role === 'user' ? 'You' : 'Assistant'}
                  </div>
                  
                  {msg.role === 'user' ? (
                    <p className="font-sans text-[16px] leading-relaxed font-medium">{msg.content}</p>
                  ) : (
                    <div>{parseBlocks(msg.content)}</div>
                  )}

                  {/* Citations block */}
                  {msg.citations && msg.citations.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-legalGold/5 space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-legalGold font-cinzel">
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Retrieved Section Contexts</span>
                      </div>
                      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                        {msg.citations.map((cite, cIdx) => {
                          const lawType = cite.metadata?.law_type || 'General';
                          const isIpc = lawType.includes('IPC');
                          const isCrpc = lawType.includes('CrPC');
                          const badgeColor = isIpc 
                            ? 'bg-legalGold/10 text-legalGold border border-legalGold/25'
                            : isCrpc
                              ? 'bg-blue-500/10 text-blue-400 border border-blue-500/25'
                              : 'bg-pink-500/10 text-pink-400 border border-pink-500/25';
                          
                          const oldSec = cite.metadata?.old_section;
                          const newSec = cite.metadata?.new_section;
                          const oldHead = cite.metadata?.old_heading;
                          const newHead = cite.metadata?.new_heading;

                          return (
                            <div key={cIdx} className="bg-legalNavy-dark/40 p-3 rounded-lg border border-legalGold/5 text-xs">
                              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${badgeColor}`}>
                                  {lawType}
                                </span>
                                <span className="font-semibold text-slate-300 font-mono">
                                  {oldSec ? `Old Sec: ${oldSec} ➔ New Sec: ${newSec}` : `New Sec: ${newSec}`}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 leading-relaxed font-lora italic bg-legalNavy-dark/30 p-2 rounded border border-white/5">
                                {cite.content}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-start gap-2.5 animate-pulse">
                <div className="bg-legalNavy-dark/70 border border-legalGold/10 border-l-4 border-l-legalGold px-6 py-4 rounded-r-xl rounded-tl-xl max-w-sm flex items-center gap-3">
                  <Loader2 className="w-4 h-4 text-legalGold animate-spin" />
                  <span className="text-xs text-slate-400 font-mono">Formulating comparative response...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Sticky Chat Input Box */}
      <div className="sticky bottom-0 bg-legalNavy-dark/95 backdrop-blur-sm border-t border-legalGold/10 py-4 mt-2 flex gap-2 shrink-0 z-10">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={loading || !dbReady}
          placeholder={
            !dbReady 
              ? 'Please compile database index first...' 
              : 'Ask a transitions question (e.g. "What replaced Sedition Section 124A?")'
          }
          className="flex-1 bg-legalNavy text-slate-200 border border-legalGold/15 focus:border-legalGold focus:ring-1 focus:ring-legalGold rounded-xl px-4 py-3 text-sm focus:outline-none disabled:bg-slate-900 disabled:text-slate-600 disabled:border-slate-800"
        />
        <button
          onClick={sendPrompt}
          disabled={loading || !query.trim() || !dbReady}
          className="bg-legalGold/15 hover:bg-legalGold/30 text-legalGold border border-legalGold/30 hover:border-legalGold/60 disabled:bg-slate-900 disabled:text-slate-600 disabled:border-slate-800 rounded-xl px-5 py-3 transition-colors duration-200 flex items-center justify-center gap-1.5"
        >
          <Send className="w-4 h-4" />
          <span className="text-xs font-semibold tracking-wider font-cinzel">SEND</span>
        </button>
      </div>
    </div>
  );
}
