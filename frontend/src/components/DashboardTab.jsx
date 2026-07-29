import React from 'react';
import { Shield, FileText, Scale, ArrowRightLeft, BookOpen } from 'lucide-react';

export default function DashboardTab() {
  const transitions = [
    {
      theme: "FIR Filing",
      legacy: "Must register FIR in local jurisdiction (except informal Zero FIRs which were slow).",
      reformed: "Formal Zero FIR mandated. Informant can file e-FIR, signed within 3 days."
    },
    {
      theme: "Sedition (124A)",
      legacy: "Broadly defined as inciting disaffection toward government (highly controversial).",
      reformed: "Repealed. Replaced by Sec 152 BNS targeting acts endangering unity & sovereignty."
    },
    {
      theme: "Organized Crime",
      legacy: "No specific central definition under IPC; relied on state acts (like MCOCA).",
      reformed: "Explicitly defined and penalized (Section 111 BNS). Covers syndicates."
    },
    {
      theme: "Terrorist Acts",
      legacy: "Handled exclusively under special acts like UAPA, not in general penal code.",
      reformed: "Brought into the general penal code (Section 113 BNS) with defined penalties."
    },
    {
      theme: "Electronic Evidence",
      legacy: "Required signed physical paper certificates (under 65B(4)) for secondary evidence.",
      reformed: "Stored digital records, servers, cloud devices recognized as Primary Evidence."
    },
    {
      theme: "Trial Presence",
      legacy: "Accused presence required; virtual testimony not systematically integrated.",
      reformed: "Section 530 BNSS permits virtual trials, statements, and witness expert panels."
    },
    {
      theme: "Police Custody",
      legacy: "Police custody allowed only within the first 15 days of arrest.",
      reformed: "Police custody allowed in parts/installments during first 40 or 60 days (Sec 187 BNSS)."
    }
  ];

  return (
    <div className="space-y-8 text-left">
      
      {/* Core Legal Reform Cards */}
      <div className="space-y-3">
        <h3 className="font-cinzel text-base font-bold text-legalGold tracking-wider flex items-center gap-2">
          <BookOpen className="w-4.5 h-4.5 text-legalGold" />
          <span>CORE LEGAL REFORM SUMMARIES</span>
        </h3>
        <p className="text-xs text-slate-400 font-lora italic">
          Understand the key systemic shifts brought by the new laws starting July 1, 2024.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          
          {/* BNS Card */}
          <div className="bg-legalNavy border border-legalGold/10 rounded-2xl shadow-xl p-6 border-t-4 border-t-legalGold hover:-translate-y-1 transition-transform duration-300">
            <h4 className="font-cinzel text-sm font-bold text-legalGold flex items-center gap-2">
              <Scale className="w-4 h-4 text-legalGold" />
              <span>Bharatiya Nyaya Sanhita (BNS)</span>
            </h4>
            <p className="text-[11px] text-slate-500 font-sans mt-1">Replaces Indian Penal Code (IPC) 1860</p>
            <hr className="border-t border-legalGold/10 my-4" />
            <ul className="text-xs text-slate-300 space-y-2 list-disc list-inside font-lora">
              <li><b>Total Sections:</b> Reduced from 511 to 358.</li>
              <li>Sedition is repealed; replaced by treason laws (Section 152).</li>
              <li>Community service introduced as a new form of punishment.</li>
              <li>Explicit definition of mob lynching and organized crime.</li>
            </ul>
          </div>

          {/* BNSS Card */}
          <div className="bg-legalNavy border border-legalGold/10 rounded-2xl shadow-xl p-6 border-t-4 border-t-blue-500 hover:-translate-y-1 transition-transform duration-300">
            <h4 className="font-cinzel text-sm font-bold text-blue-400 flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-400" />
              <span>Bharatiya Nagarik Suraksha Sanhita (BNSS)</span>
            </h4>
            <p className="text-[11px] text-slate-500 font-sans mt-1">Replaces Code of Criminal Procedure (CrPC) 1973</p>
            <hr className="border-t border-legalGold/10 my-4" />
            <ul className="text-xs text-slate-300 space-y-2 list-disc list-inside font-lora">
              <li><b>Total Sections:</b> Expanded from 484 to 531.</li>
              <li><b>Zero FIR:</b> Mandatory registration anywhere in India.</li>
              <li>Mandatory audio-video recording of search and seizure.</li>
              <li>Stricter timelines for charge sheet filing and judgements.</li>
            </ul>
          </div>

          {/* BSA Card */}
          <div className="bg-legalNavy border border-legalGold/10 rounded-2xl shadow-xl p-6 border-t-4 border-pink-500 hover:-translate-y-1 transition-transform duration-300">
            <h4 className="font-cinzel text-sm font-bold text-pink-400 flex items-center gap-2">
              <FileText className="w-4 h-4 text-pink-400" />
              <span>Bharatiya Sakshya Adhiniyam (BSA)</span>
            </h4>
            <p className="text-[11px] text-slate-500 font-sans mt-1">Replaces Indian Evidence Act (IEA) 1872</p>
            <hr className="border-t border-legalGold/10 my-4" />
            <ul className="text-xs text-slate-300 space-y-2 list-disc list-inside font-lora">
              <li><b>Total Sections:</b> Expanded from 167 to 170.</li>
              <li><b>Primary Evidence:</b> Device logs, cloud files, messages.</li>
              <li>Standardized certificate format for electronic evidence.</li>
              <li>Allows testimony of experts/witnesses virtually.</li>
            </ul>
          </div>

        </div>
      </div>

      {/* Comparison Transitions Table */}
      <div className="space-y-3">
        <h3 className="font-cinzel text-base font-bold text-legalGold tracking-wider flex items-center gap-2">
          <ArrowRightLeft className="w-4.5 h-4.5 text-legalGold" />
          <span>CRUCIAL TRANSITIONS & SYSTEMIC CHANGES</span>
        </h3>
        
        <div className="overflow-x-auto border border-legalGold/10 rounded-2xl bg-legalNavy shadow-2xl">
          <table className="min-w-full divide-y divide-legalGold/10 text-sm">
            <thead className="bg-legalGold/5 font-cinzel text-legalGold">
              <tr>
                <th className="px-5 py-3 text-left font-semibold border-b border-legalGold/10">Theme</th>
                <th className="px-5 py-3 text-left font-semibold border-b border-legalGold/10">Legacy Framework (IPC / CrPC / IEA)</th>
                <th className="px-5 py-3 text-left font-semibold border-b border-legalGold/10">Reformed Framework (BNS / BNSS / BSA)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-legalGold/5 text-slate-300 font-lora text-xs">
              {transitions.map((item, idx) => (
                <tr key={idx} className="hover:bg-legalNavy-light/20 transition-colors">
                  <td className="px-5 py-4 font-cinzel font-bold text-legalGold border-r border-legalGold/5 shrink-0 max-w-[150px]">{item.theme}</td>
                  <td className="px-5 py-4 text-slate-400 border-r border-legalGold/5 leading-relaxed">{item.legacy}</td>
                  <td className="px-5 py-4 text-slate-200 leading-relaxed font-sans font-medium">{item.reformed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
