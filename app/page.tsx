'use client';

import React, { useState, useEffect, useRef } from 'react';
import OpenAI from 'openai';
import { Mic, PhoneOff, ShieldCheck, AlertTriangle, Siren, ShieldAlert } from 'lucide-react';

// Initialize OpenAI Client
const openai = new OpenAI({
  apiKey: process.env.NEXT_PUBLIC_OPENAI_API_KEY || 'YOUR_OPENAI_API_KEY',
  dangerouslyAllowBrowser: true
});

const SYSTEM_PROMPT = `You are Sentinel-9, an advanced Real-Time Fraud Detection System.
Your goal is to protect elderly users from voice phishing.
Analyze the conversation for: Urgency, Financial Coercion, Isolation ("Don't tell anyone"), and Scripted Scams (IRS, Tech Support).
You MUST return this exact JSON format (no markdown):
{
  "status": "safe" | "suspicious",
  "risk_score": <integer 0-100>,
  "detected_scam_type": "None" | "Tech Support" | "IRS/Gov" | "Grandparent" | "Romance",
  "trigger_phrase": "The exact suspicious quote or null",
  "reasoning": "Short technical explanation (max 10 words)",
  "accessibility_message": "A simple, calm instruction for the user (e.g., 'This is a scam. Hang up now.')",
  "ui_directive": "neutral" | "warning_yellow" | "danger_red"
}`;

type AnalysisResult = {
  status: string;
  risk_score: number;
  detected_scam_type: string;
  trigger_phrase: string | null;
  reasoning: string;
  accessibility_message: string;
  ui_directive: string;
};

export default function Home() {
  const [history, setHistory] = useState<string[]>([]);
  const [analysis, setAnalysis] = useState<AnalysisResult>({
    status: 'safe',
    risk_score: 0,
    detected_scam_type: 'None',
    trigger_phrase: null,
    reasoning: 'Monitoring conversation...',
    accessibility_message: 'System Online. Monitoring...',
    ui_directive: 'neutral'
  });
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        const transcript = event.results[event.results.length - 1][0].transcript;
        setHistory((prev) => [...prev, transcript]);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (e) {
        console.error("Error starting recognition:", e);
      }
    }
  };

  const stopListening = async () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
      await analyzeConversation();
    }
  };

  const analyzeConversation = async () => {
    if (history.length === 0) return;
    const conversationText = history.join('\n');
    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `Analyze this conversation:\n${conversationText}` }
        ],
        response_format: { type: "json_object" }
      });
      const content = completion.choices[0].message.content;
      if (content) {
        const result = JSON.parse(content);
        setAnalysis(result);
      }
    } catch (error) {
      console.error("Error analyzing conversation:", error);
    }
  };

  // Dynamic Atmosphere Logic
  const getAtmosphere = () => {
    switch (analysis.ui_directive) {
      case 'warning_yellow':
        return 'bg-gradient-to-b from-amber-950/30 to-slate-950 border-[20px] border-yellow-500/20';
      case 'danger_red':
        return 'bg-gradient-to-b from-red-950 to-slate-950 animate-glitch';
      case 'neutral':
      default:
        return 'bg-gradient-to-b from-slate-900 to-slate-950 animate-breathe';
    }
  };

  return (
    <main className={`min-h-screen w-full relative overflow-hidden transition-all duration-700 ${getAtmosphere()}`}>

      {/* Header */}
      <header className="fixed top-0 w-full p-6 flex justify-between items-center z-50 bg-slate-950/50 backdrop-blur-md border-b border-white/5">
        <h1 className="text-white/40 font-bold tracking-[0.2em] text-sm">SENTINEL-9</h1>
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-medium text-emerald-400">PROTECTION ACTIVE</span>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex flex-col items-center justify-center h-screen pt-20 pb-32 gap-8 relative z-10">

        {/* Risk Gauge */}
        <div className="relative w-80 h-80 flex items-center justify-center">
          {/* SVG Ring */}
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="160"
              cy="160"
              r="140"
              stroke="currentColor"
              strokeWidth="20"
              fill="transparent"
              className="text-slate-800"
            />
            <circle
              cx="160"
              cy="160"
              r="140"
              stroke="currentColor"
              strokeWidth="20"
              fill="transparent"
              strokeDasharray={2 * Math.PI * 140}
              strokeDashoffset={2 * Math.PI * 140 * (1 - analysis.risk_score / 100)}
              className={`transition-all duration-1000 ease-out ${analysis.risk_score > 75 ? 'text-red-600' :
                analysis.risk_score > 40 ? 'text-yellow-500' : 'text-emerald-500'
                }`}
            />
          </svg>

          {/* Center Text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="text-8xl font-mono font-bold text-white mb-2 tracking-tighter drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]">
              {analysis.risk_score}
            </div>
            <div className="text-sm tracking-[0.3em] text-white/70 uppercase font-bold bg-black/40 px-4 py-1 rounded-full border border-white/10 backdrop-blur-sm">
              {analysis.detected_scam_type}
            </div>
          </div>
        </div>

        {/* Matrix Transcript */}
        <div className="w-full max-w-3xl h-64 bg-black/80 rounded-lg border border-white/10 p-6 font-mono text-sm text-slate-300 overflow-y-auto shadow-2xl relative">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent opacity-50" />
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-600 space-y-2">
              <span className="animate-pulse">AWAITING AUDIO INPUT...</span>
              <span className="text-xs text-slate-700">SYSTEM READY</span>
            </div>
          ) : (
            history.map((line, i) => {
              // Highlight trigger phrase if present
              let content: React.ReactNode = line;
              if (analysis.trigger_phrase && line.toLowerCase().includes(analysis.trigger_phrase.toLowerCase())) {
                const parts = line.split(new RegExp(`(${analysis.trigger_phrase})`, 'gi'));
                content = parts.map((part, j) =>
                  part.toLowerCase() === analysis.trigger_phrase?.toLowerCase() ?
                    <span key={j} className="bg-red-500/20 text-red-400 font-bold underline decoration-red-500/50 decoration-2 underline-offset-2 px-1">{part}</span> : part
                );
              }

              return (
                <div key={i} className="mb-3 border-l-2 border-slate-800 pl-3 hover:border-slate-600 transition-colors">
                  <span className="text-slate-500 text-xs mr-2">[{new Date().toLocaleTimeString()}]</span>
                  {content}
                </div>
              );
            })
          )}
        </div>

      </div>

      {/* Action Command Card (Overlay) */}
      {analysis.ui_directive === 'danger_red' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-red-950/90 border-2 border-red-500 p-12 rounded-2xl shadow-[0_0_50px_rgba(220,38,38,0.5)] text-center max-w-lg w-full mx-4 backdrop-blur-xl">
            <ShieldAlert size={80} className="text-red-500 mx-auto mb-6 animate-pulse" />
            <h2 className="text-4xl font-bold text-white mb-4 tracking-wider">SCAMMER DETECTED</h2>
            <p className="text-2xl font-bold text-yellow-400 uppercase">{analysis.accessibility_message}</p>
          </div>
        </div>
      )}

      {/* Footer Controls */}
      <div className="fixed bottom-0 w-full flex h-24 z-50 shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
        <button
          onClick={() => window.location.reload()}
          className={`flex-1 bg-red-600 hover:bg-red-700 text-white flex items-center justify-center gap-4 transition-all active:scale-95 ${analysis.ui_directive === 'danger_red' ? 'animate-pulse' : ''}`}
        >
          <PhoneOff size={32} />
          <span className="text-xl font-bold tracking-wider font-mono">END CALL</span>
        </button>

        <button
          onMouseDown={startListening}
          onMouseUp={stopListening}
          onTouchStart={startListening}
          onTouchEnd={stopListening}
          className={`flex-1 flex items-center justify-center gap-4 transition-all duration-200 relative overflow-hidden ${isListening ? 'bg-emerald-600' : 'bg-blue-600 hover:bg-blue-500'
            } active:scale-95`}
        >
          <div className="relative z-10 flex items-center gap-4">
            <Mic size={32} className={isListening ? 'animate-bounce text-white' : 'text-white/80'} />
            <span className="text-xl font-bold tracking-wider font-mono text-white">
              {isListening ? 'LISTENING...' : 'HOLD TO SPEAK'}
            </span>
          </div>

          {/* Ripple Effect */}
          {isListening && (
            <>
              <div className="absolute w-full h-full bg-emerald-400/30 animate-ripple rounded-full" />
              <div className="absolute w-full h-full bg-emerald-400/20 animate-ripple delay-75 rounded-full" />
            </>
          )}
        </button>
      </div>

    </main>
  );
}
