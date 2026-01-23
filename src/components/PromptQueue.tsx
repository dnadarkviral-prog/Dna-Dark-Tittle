
import React from 'react';
import { ImagePrompt, GenerationStatus, ViralTitle, YoutubeTrend } from '../types';

const formatViews = (n?: number) => {
  if (n === undefined || n === null) return '';
  if (n >= 1_000_000_000) return (n/1_000_000_000).toFixed(1).replace(/\.0$/, '') + 'B';
  if (n >= 1_000_000) return (n/1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 1_000) return (n/1_000).toFixed(1).replace(/\.0$/, '') + 'K';
  return String(n);
};

const formatDate = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('pt-BR');
};


interface PromptQueueProps {
  prompts: ImagePrompt[];
  onRemove: (id: string) => void;
}

const ScoreBadge: React.FC<{ score: number }> = ({ score }) => {
  const isGreen = score >= 80;
  const isYellow = score >= 50 && score < 80;
  
  const color = isGreen ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.2)]' : 
                isYellow ? 'bg-amber-500/20 text-amber-400 border-amber-500/30 shadow-[0_0_15px_rgba(245,158,11,0.2)]' : 
                'bg-red-500/20 text-red-400 border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.2)]';
                
  return (
    <div className={`px-3 py-2 rounded-2xl border ${color} text-[11px] font-black flex items-center gap-2`}>
      <span className="opacity-40 uppercase text-[8px]">Score Viral</span> {score}%
    </div>
  );
};

const PotentialMeter: React.FC<{ potential: number }> = ({ potential }) => {
  const isGreen = potential >= 80;
  const isYellow = potential >= 50 && potential < 80;

  const colorClass = isGreen ? 'text-emerald-400' : isYellow ? 'text-amber-400' : 'text-red-400';
  const barClass = isGreen ? 'bg-emerald-500' : isYellow ? 'bg-amber-500' : 'bg-red-500';

  return (
    <div className="p-8 bg-slate-900/90 rounded-[2.5rem] border border-white/5 shadow-2xl">
      <div className="flex justify-between items-end mb-4">
        <div>
          <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2">Potencial Algorítmico Real</h4>
          <span className={`text-6xl font-black ${colorClass} tracking-tighter`}>{potential}%</span>
        </div>
        <div className="text-right">
          <span className="text-[10px] font-bold text-slate-600 block uppercase mb-1">Status de Mercado</span>
          <span className={`text-[10px] font-black px-3 py-1.5 rounded-xl bg-white/5 border border-white/5 uppercase ${colorClass}`}>
            {isGreen ? 'VIRAL EXPLOSIVO' : isYellow ? 'MÉDIO PROMISSOR' : 'TERMOS FRACOS'}
          </span>
        </div>
      </div>
      <div className="h-4 w-full bg-slate-800/50 rounded-full overflow-hidden border border-white/5 p-0.5">
        <div 
          className={`h-full ${barClass} transition-all duration-1000 rounded-full shadow-[0_0_25px_rgba(16,185,129,0.4)]`} 
          style={{ width: `${potential}%` }}
        ></div>
      </div>
    </div>
  );
};

const PromptQueue: React.FC<PromptQueueProps> = ({ prompts, onRemove }) => {
  if (prompts.length === 0) {
    return (
      <div className="py-32 border-2 border-dashed border-slate-800 rounded-[4rem] flex flex-col items-center justify-center text-slate-600 bg-slate-800/5">
        <div className="w-16 h-16 bg-slate-800/50 rounded-3xl flex items-center justify-center mb-6 opacity-30">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
        </div>
        <p className="font-black text-xs uppercase tracking-[0.5em] opacity-20">Aguardando Input Estratégico...</p>
      </div>
    );
  }

  return (
    <div className="space-y-12 pb-32">
      {prompts.map((p) => (
        <div key={p.id} className="bg-slate-800/20 rounded-[3rem] border border-slate-700/40 overflow-hidden shadow-2xl transition-all hover:border-emerald-500/20 group">
          
          <div className="px-10 py-8 bg-slate-900/70 flex justify-between items-center border-b border-white/5">
            <div className="flex items-center gap-6">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border shadow-lg ${p.type === 'QUICK_ANALYSIS' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'}`}>
                 <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   {p.type === 'QUICK_ANALYSIS' ? 
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /> :
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                   }
                 </svg>
              </div>
              <div>
                <span className="text-[11px] font-black text-slate-500 uppercase tracking-[0.3em] block mb-2">
                  {p.type === 'QUICK_ANALYSIS' ? 'Analisador de Potencial Viral' : 'Engenharia de Títulos Bulk'}
                </span>
                <h3 className="text-2xl font-black text-slate-100 truncate max-w-xl leading-none group-hover:text-emerald-400 transition-colors">"{p.text}"</h3>
              </div>
            </div>
            <button onClick={() => onRemove(p.id)} className="p-4 text-slate-700 hover:text-red-400 transition-all bg-white/5 rounded-3xl hover:bg-red-500/10">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>

          <div className="p-10">
            {p.status === GenerationStatus.PROCESSING && (
              <div className="flex flex-col items-center py-24">
                <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin shadow-[0_0_30px_rgba(16,185,129,0.3)]"></div>
                <p className="mt-10 text-xs text-emerald-500 font-black uppercase tracking-[0.6em] animate-pulse">Sincronizando Dados Reais de Busca...</p>
              </div>
            )}

            {p.status === GenerationStatus.FAILED && (
              <div className="p-10 bg-red-500/10 border border-red-500/20 rounded-[2.5rem] text-red-400 text-sm font-black text-center uppercase tracking-widest">
                {p.error}
              </div>
            )}

            {p.status === GenerationStatus.COMPLETED && p.analysis && (
              <div className="space-y-12">
                
                {/* Dashboard Principal de Viralidade */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                  <PotentialMeter potential={p.analysis.viralPotential} />
                  
                  <div className="p-8 bg-slate-900/50 rounded-[2.5rem] border border-white/5 flex flex-col justify-between">
                    <div>
                      <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-6 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        Termos de Alta Procura Detectados
                      </h4>
                      <div className="flex flex-wrap gap-3">
                        {(p.analysis.highSearchTermsDetected ?? []).map((term, i) => (
                          <span key={i} className="px-5 py-2.5 bg-emerald-500 text-slate-900 text-[11px] font-black rounded-2xl uppercase shadow-[0_0_25px_rgba(16,185,129,0.3)] border border-white/10">
                            {term}
                          </span>
                        ))}
                        {(p.analysis.highSearchTermsDetected ?? []).length === 0 && (
                          <span className="text-xs font-bold text-slate-700 italic px-4 py-2 bg-white/5 rounded-xl uppercase">Nenhum termo viral forte detectado</span>
                        )}
                      </div>
                    </div>
                    <div className="mt-8 pt-8 border-t border-white/10">
                       <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">Justificativa do Algoritmo</h4>
                       <ul className="space-y-3">
                         {(p.analysis.keyReasons ?? []).map((r, i) => (
                           <li key={i} className="text-[11px] font-bold text-slate-400 flex items-start gap-3">
                             <span className="text-emerald-500">▹</span>
                             {r}
                           </li>
                         ))}
                       </ul>
                    </div>
                  </div>
                </div>

                {/* Grounding Data Section */}
                {(p.analysis.similarTrends ?? []).length > 0 && (
                  <div className="bg-blue-500/5 border border-blue-500/10 rounded-[2.5rem] p-8">
                    <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-6 flex items-center gap-3">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"/></svg>
                      DADOS REAIS DE MERCADO: VÍDEOS EM ALTA NO YOUTUBE
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {(p.analysis.similarTrends ?? []).map((trend, i) => (
                        <a key={i} href={trend.url} target="_blank" rel="noopener noreferrer" className="p-5 bg-slate-900/80 rounded-[2rem] border border-white/5 hover:border-blue-500/40 transition-all group flex flex-col justify-between shadow-lg">
                          <span className="text-[12px] font-black text-slate-200 line-clamp-2 group-hover:text-blue-400 mb-2 leading-tight italic">"{trend.title}"</span>
                          <div className="text-[9px] font-bold text-slate-500 mb-3">
                            <span className="mr-2">{trend.channelTitle || "Canal"}</span>
                            {trend.viewCount !== undefined && <span className="mr-2">• {formatViews(trend.viewCount)} views</span>}
                            {trend.publishedAt && <span>• {formatDate(trend.publishedAt)}</span>}
                          </div>
                          <div className="flex items-center justify-between text-[9px] font-black text-slate-600 uppercase tracking-widest">
                            <span>YouTube Link</span>
                            <svg className="w-3 h-3 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Engenharia de Títulos Section */}
                <div className="space-y-8">
                  <div className="flex items-center justify-between px-4">
                    <h4 className="text-[12px] font-black text-emerald-500 uppercase tracking-[0.4em]">
                      {p.type === 'QUICK_ANALYSIS' ? 'Sugestões de Refinamento' : 'VARIAÇÕES DARK (LIMIT: 100 CHARS)'}
                    </h4>
                    <span className="text-[10px] font-bold text-slate-600 uppercase bg-slate-800 px-3 py-1 rounded-lg border border-white/5">Auto-Storytelling Ativo</span>
                  </div>
                  <div className="grid grid-cols-1 gap-5">
                    {(p.analysis.titles ?? []).map((title: ViralTitle, idx: number) => (
                      <div key={idx} className="group bg-slate-900/60 p-8 rounded-[2.5rem] border border-white/5 hover:border-emerald-500/30 transition-all flex flex-col lg:flex-row gap-8 items-start lg:items-center relative shadow-xl">
                        <div className="flex-1 w-full">
                          <div className="flex items-center flex-wrap gap-3 mb-4">
                            <span className={`text-[10px] font-black px-3 py-1.5 rounded-xl ${
                              title.type === 'RECONSTRUCTION' ? 'bg-purple-500/20 text-purple-400 border border-purple-500/20' : 'bg-blue-500/20 text-blue-400 border border-blue-500/20'
                            }`}>
                              {title.type}
                            </span>
                            {(title.highSearchTerms ?? []).map((hst, i) => (
                              <span key={i} className="text-[10px] font-black text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20 uppercase tracking-tighter">
                                "{hst}"
                              </span>
                            ))}
                            <span className={`text-[10px] font-mono ml-auto font-bold ${title.text.length > 90 ? 'text-amber-500' : 'text-slate-600'}`}>
                              {title.text.length}/100
                            </span>
                          </div>
                          <p className="text-2xl font-black text-slate-100 leading-tight group-hover:text-white transition-colors">
                            {title.text}
                          </p>
                          <p className="text-[12px] text-slate-500 italic mt-4 font-medium flex items-center gap-3">
                            <div className="w-1.5 h-1.5 rounded-full bg-slate-800"></div>
                            {title.explanation}
                          </p>
                        </div>
                        
                        <div className="flex lg:flex-col items-center gap-5 w-full lg:w-auto">
                          <ScoreBadge score={title.score} />
                          <button 
                            onClick={() => navigator.clipboard.writeText(title.text)}
                            className="flex-1 lg:w-40 py-4 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-slate-900 rounded-[1.5rem] text-xs font-black transition-all shadow-xl active:scale-95 border border-emerald-500/20"
                          >
                            COPIAR TÍTULO
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default PromptQueue;
