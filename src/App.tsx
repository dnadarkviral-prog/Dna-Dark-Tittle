import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ImagePrompt, GenerationStatus, ModalityType } from './types';
import PromptQueue from './components/PromptQueue';
import { dataService } from './services/dataService';

const App: React.FC = () => {
  const [prompts, setPrompts] = useState<ImagePrompt[]>([]);
  const [titleInput, setTitleInput] = useState('');
  const [quickAnalysisInput, setQuickAnalysisInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');

  const [geminiKey, setGeminiKey] = useState('');
  const [ytKey, setYtKey] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [connectMsg, setConnectMsg] = useState<string>('');
  const [connectErr, setConnectErr] = useState<string>('');
  const [modelOk, setModelOk] = useState<string>('');

  useEffect(() => {
    const { geminiKey, ytKey, model } = dataService.loadKeys();
    setGeminiKey(geminiKey);
    setYtKey(ytKey);
    setModelOk(model);
    setIsConnected(Boolean(geminiKey && ytKey && model));
  }, []);

  const masked = useMemo(() => {
    const mask = (k: string) => (k?.length ? (k.slice(0,4) + '••••••••' + k.slice(-4)) : '');
    return { g: mask(geminiKey), y: mask(ytKey) };
  }, [geminiKey, ytKey]);

  const handleConnect = async () => {
    setConnectMsg('');
    setConnectErr('');
    const g = geminiKey.trim();
    const y = ytKey.trim();
    if (!g || !y) {
      setIsConnected(false);
      setConnectErr('Cole as 2 chaves (Gemini + YouTube)');
      return;
    }
    try {
      setConnectMsg('Validando chaves...');
      const { model } = await dataService.connectAndValidate(g, y);
      setModelOk(model);
      setIsConnected(true);
      setConnectMsg(`Conectado (Gemini + YouTube) • Modelo: ${model}`);
    } catch (e: any) {
      setIsConnected(false);
      setConnectMsg('');
      setConnectErr(e?.message || 'Falha ao conectar');
    }
  };

  const addTask = (text: string, type: ModalityType) => {
    if (!text.trim()) return;
    const newItem: ImagePrompt = {
      id: Math.random().toString(36).substring(7),
      text: text.trim(),
      status: GenerationStatus.PENDING,
      createdAt: Date.now(),
      type
    };
    setPrompts(prev => [newItem, ...prev]);
    if (type === 'TITLES') setTitleInput('');
    else setQuickAnalysisInput('');
  };

  const runGeneration = useCallback(async () => {
    const pending = prompts.find(p => p.status === GenerationStatus.PENDING);
    if (!pending || isGenerating) return;

    if (!isConnected) {
      setPrompts(prev => prev.map(p =>
        p.id === pending.id ? { ...p, status: GenerationStatus.FAILED, error: "CHAVES NÃO CONECTADAS: Cole as 2 chaves e clique em 'Validar e Conectar'." } : p
      ));
      return;
    }

    setIsGenerating(true);
    setPrompts(prev => prev.map(p => p.id === pending.id ? { ...p, status: GenerationStatus.PROCESSING } : p));

    try {
      setProgressMsg(pending.type === 'QUICK_ANALYSIS' ? 'Consultando Dados Reais do YouTube...' : 'Extraindo Tendências & Criando Títulos...');
      const analysis = await dataService.analyze(pending.text, pending.type === 'QUICK_ANALYSIS');
      setPrompts(prev => prev.map(p => p.id === pending.id ? { ...p, status: GenerationStatus.COMPLETED, analysis } : p));
    } catch (err: any) {
      const msg = err?.message || "Erro de conexão";
      setPrompts(prev => prev.map(p => p.id === pending.id ? { ...p, status: GenerationStatus.FAILED, error: msg } : p));
    } finally {
      setIsGenerating(false);
      setProgressMsg('');
    }
  }, [prompts, isGenerating, isConnected]);

  useEffect(() => {
    const timer = setTimeout(() => runGeneration(), 800);
    return () => clearTimeout(timer);
  }, [prompts, runGeneration]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <header className="mb-12 text-center">
        <div className="flex justify-center items-center gap-4 mb-4">
          <div className="p-4 bg-gradient-to-br from-emerald-600 to-green-400 rounded-3xl shadow-[0_0_40px_rgba(16,185,129,0.4)]">
            <svg className="w-10 h-10 text-slate-900" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z" />
            </svg>
          </div>
          <h1 className="text-6xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-white via-emerald-100 to-emerald-400">
            DNA DARK TITLE
          </h1>
        </div>
        <p className="text-slate-400 font-bold tracking-widest uppercase text-[10px] opacity-70">SISTEMA DE ENGENHARIA VIRAL & STORYTELLING REAL</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="lg:col-span-1 space-y-6">
          <section className="bg-slate-800/40 p-6 rounded-3xl border border-emerald-500/20 backdrop-blur-xl relative overflow-hidden group">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Sincronização</span>
              <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-black ${isConnected ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'}`}></div>
                {isConnected ? 'LIVE' : 'DESCONECTADO'}
              </div>
            </div>

            <div className="space-y-3">
              <input
                className="w-full bg-slate-900/80 border border-slate-700 rounded-2xl p-3 text-xs text-slate-100 placeholder-slate-600 focus:ring-2 focus:ring-emerald-500 outline-none"
                placeholder="Cole sua GEMINI API KEY (AIza...)"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
              />
              <p className="text-[9px] text-slate-500">Detectado: <span className="font-mono">{masked.g || '—'}</span></p>

              <input
                className="w-full bg-slate-900/80 border border-slate-700 rounded-2xl p-3 text-xs text-slate-100 placeholder-slate-600 focus:ring-2 focus:ring-emerald-500 outline-none"
                placeholder="Cole sua YOUTUBE API KEY"
                value={ytKey}
                onChange={(e) => setYtKey(e.target.value)}
              />
              <p className="text-[9px] text-slate-500">Detectado: <span className="font-mono">{masked.y || '—'}</span></p>

              <button
                onClick={handleConnect}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-slate-900 text-xs font-black rounded-2xl transition-all shadow-xl flex items-center justify-center gap-2"
              >
                VALIDAR E CONECTAR
              </button>

              {connectMsg && <p className="text-[10px] font-black text-emerald-400">✅ {connectMsg}</p>}
              {connectErr && <p className="text-[10px] font-black text-red-400">❌ {connectErr}</p>}
              {modelOk && <p className="text-[9px] text-slate-500">Modelo ativo: <span className="font-mono">{modelOk}</span></p>}
            </div>
          </section>

          <section className="bg-slate-800/40 p-6 rounded-3xl border border-slate-700/50">
            <h2 className="text-xs font-black text-emerald-400 uppercase tracking-widest mb-4">Engenharia em Massa</h2>
            <textarea
              className="w-full h-32 bg-slate-900/80 border border-slate-700 rounded-2xl p-4 text-sm text-slate-100 placeholder-slate-600 focus:ring-2 focus:ring-emerald-500 outline-none transition-all resize-none mb-3"
              placeholder="Ex: Mãe que descobriu segredo do filho na casa da vizinha..."
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
            />
            <button
              onClick={() => addTask(titleInput, 'TITLES')}
              disabled={!titleInput.trim() || isGenerating}
              className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-slate-900 font-black rounded-xl text-xs transition-all active:scale-95 disabled:opacity-50 shadow-lg shadow-emerald-900/10"
            >
              CRIAR 15 VARIAÇÕES DARK
            </button>
          </section>

          <section className="bg-slate-800/40 p-6 rounded-3xl border border-amber-500/20 shadow-lg shadow-amber-900/5">
            <h2 className="text-xs font-black text-amber-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
              Analisar Potencial Viral
            </h2>
            <input
              className="w-full bg-slate-900/80 border border-slate-700 rounded-xl p-4 text-sm text-slate-100 placeholder-slate-600 focus:ring-2 focus:ring-amber-500 outline-none mb-3"
              placeholder="Cole seu título final aqui..."
              value={quickAnalysisInput}
              onChange={(e) => setQuickAnalysisInput(e.target.value)}
            />
            <button
              onClick={() => addTask(quickAnalysisInput, 'QUICK_ANALYSIS')}
              disabled={!quickAnalysisInput.trim() || isGenerating}
              className="w-full py-4 bg-amber-500 hover:bg-amber-400 text-slate-900 font-black rounded-xl text-xs transition-all active:scale-95 disabled:opacity-50 shadow-lg shadow-amber-900/10"
            >
              ANALISAR POTENCIAL REAL
            </button>
          </section>
        </aside>

        <main className="lg:col-span-3">
          <div className="flex items-center justify-between mb-8 px-2">
            <h2 className="font-black text-2xl text-slate-100 tracking-tight">DASHBOARD ESTRATÉGICO</h2>
            {isGenerating && (
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-4 py-1.5 rounded-full border border-emerald-500/20 uppercase tracking-[0.2em] animate-pulse">
                  {progressMsg}
                </span>
              </div>
            )}
          </div>

          <PromptQueue prompts={prompts} onRemove={(id) => setPrompts(p => p.filter(x => x.id !== id))} />
        </main>
      </div>
    </div>
  );
};

export default App;
