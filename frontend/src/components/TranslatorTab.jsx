import React, { useState } from 'react';
import { Search, ArrowRightLeft, AlertCircle, BookOpen } from 'lucide-react';

export default function TranslatorTab() {
  const [lawType, setLawType] = useState('IPC to BNS (Substantive)');
  const [sectionNumber, setSectionNumber] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLookup = async () => {
    if (!sectionNumber.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          law_type: lawType,
          section_number: sectionNumber.trim()
        })
      });
      const data = await response.json();
      if (data.result) {
        setResult(data.result);
      } else {
        setError(`Section "${sectionNumber}" could not be located in the local mapping for ${lawType}.`);
      }
    } catch (err) {
      setError('An error occurred connecting to the translation API.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleLookup();
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Search Input Section */}
      <div className="bg-legalNavy border border-legalGold/10 p-5 rounded-2xl shadow-xl flex flex-col md:flex-row gap-4 items-end">
        
        <div className="flex-1 space-y-2 text-left w-full">
          <label className="block text-xs font-bold tracking-wider font-cinzel text-legalGold">
            Select Act Mappings
          </label>
          <select
            value={lawType}
            onChange={(e) => setLawType(e.target.value)}
            className="w-full bg-legalNavy-dark text-slate-200 border border-legalGold/15 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-legalGold focus:ring-1 focus:ring-legalGold cursor-pointer"
          >
            <option value="IPC to BNS (Substantive)">IPC to BNS (Substantive Criminal Codes)</option>
            <option value="CrPC to BNSS (Procedural)">CrPC to BNSS (Procedural Criminal Codes)</option>
            <option value="IEA to BSA (Evidence)">IEA to BSA (Evidence Mappings)</option>
          </select>
        </div>

        <div className="flex-1 space-y-2 text-left w-full">
          <label className="block text-xs font-bold tracking-wider font-cinzel text-legalGold">
            Enter Section Number (e.g. 302, 154, 65B, 103)
          </label>
          <input
            type="text"
            value={sectionNumber}
            onChange={(e) => setSectionNumber(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="e.g. 302"
            className="w-full bg-legalNavy-dark text-slate-200 border border-legalGold/15 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-legalGold focus:ring-1 focus:ring-legalGold"
          />
        </div>

        <button
          onClick={handleLookup}
          disabled={loading || !sectionNumber.trim()}
          className="w-full md:w-auto bg-legalGold/15 hover:bg-legalGold/30 text-legalGold border border-legalGold/30 hover:border-legalGold/60 disabled:bg-slate-900 disabled:text-slate-600 disabled:border-slate-800 rounded-xl px-6 py-3.5 transition-colors flex items-center justify-center gap-2 font-cinzel text-xs font-semibold tracking-wider"
        >
          {loading ? (
            <>
              <span className="w-4 h-4 rounded-full border-2 border-legalGold/30 border-t-legalGold animate-spin" />
              <span>SEARCHING...</span>
            </>
          ) : (
            <>
              <Search className="w-4 h-4" />
              <span>TRANSLATE & COMPARE</span>
            </>
          )}
        </button>

      </div>

      {/* Error Message Box */}
      {error && (
        <div className="bg-red-950/20 border border-red-500/30 text-red-400 p-4 rounded-xl flex items-center gap-3 animate-fade-in text-sm font-lora">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results Comparison Grid */}
      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in">
          
          {/* Legacy Act Card */}
          <div className="bg-legalNavy border border-white/5 rounded-2xl shadow-xl overflow-hidden flex flex-col">
            <div className="bg-slate-950/50 p-4 border-b border-white/5 flex items-center gap-2 text-slate-400 font-cinzel font-bold text-sm tracking-wider">
              <BookOpen className="w-4 h-4 text-slate-500" />
              <span>LEGACY CODE REFERENCE</span>
            </div>
            
            <div className="p-6 flex-1 space-y-4">
              <div>
                <span className="bg-slate-500/10 text-slate-400 border border-slate-500/25 px-2 py-0.5 rounded text-[10px] font-bold tracking-wider font-cinzel">
                  {result.law_type.split('-')[0]}
                </span>
                <h2 className="font-cinzel text-xl font-bold text-slate-200 mt-2">
                  Section {result.old_section}
                </h2>
                <p className="text-xs text-slate-500 font-lora mt-1 italic">
                  {result.old_heading || 'No Heading Defined'}
                </p>
              </div>
              
              <div className="bg-slate-950/30 p-4 rounded-xl border border-white/5 text-[14px] leading-relaxed text-slate-400 font-lora whitespace-pre-line min-h-[150px]">
                {result.old_description || 'Statutory reference content unavailable.'}
              </div>
            </div>
          </div>

          {/* New Reform Act Card */}
          <div className="bg-legalNavy border border-legalGold/10 rounded-2xl shadow-xl overflow-hidden flex flex-col">
            <div className="bg-legalGold/5 p-4 border-b border-legalGold/10 flex items-center gap-2 text-legalGold font-cinzel font-bold text-sm tracking-wider">
              <ArrowRightLeft className="w-4 h-4 text-legalGold" />
              <span>ACTIVE REFORM REFERENCE (2023)</span>
            </div>

            <div className="p-6 flex-1 space-y-4">
              <div>
                <span className="bg-legalGold/10 text-legalGold border border-legalGold/25 px-2 py-0.5 rounded text-[10px] font-bold tracking-wider font-cinzel">
                  {result.law_type.split('-')[1]}
                </span>
                <h2 className="font-cinzel text-xl font-bold text-legalGold mt-2">
                  Section {result.new_section}
                </h2>
                <p className="text-xs text-legalGold/70 font-lora mt-1 italic">
                  {result.new_heading || 'No Heading Defined'}
                </p>
              </div>

              <div className="bg-legalGold/5 p-4 rounded-xl border border-legalGold/5 text-[14px] leading-relaxed text-slate-300 font-lora whitespace-pre-line min-h-[150px]">
                {result.new_description || 'Statutory reference content unavailable.'}
              </div>
              
              {result.comparison_notes && (
                <div className="bg-legalGold/10 border-t-2 border-legalGold p-4 rounded-b-xl space-y-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-legalGold font-cinzel">
                    Analysis / Transition Modifications
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed font-sans">
                    {result.comparison_notes}
                  </p>
                </div>
              )}
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
