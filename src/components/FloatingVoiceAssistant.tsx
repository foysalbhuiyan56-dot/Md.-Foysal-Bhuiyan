import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Volume2, Sparkles, X, HelpCircle, ChevronUp } from 'lucide-react';
import { voiceAssistant } from '../utils/voiceAssistant';

interface FloatingVoiceAssistantProps {
  language?: 'en' | 'bn';
  onCommandReceived?: (action: { type: string; payload?: string; rawTranscript: string }) => void;
}

export const FloatingVoiceAssistant: React.FC<FloatingVoiceAssistantProps> = ({
  language = 'en',
  onCommandReceived,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [lastTranscript, setLastTranscript] = useState('');
  const [showCheatsheet, setShowCheatsheet] = useState(false);
  const isSupported = voiceAssistant.isSupported();

  useEffect(() => {
    voiceAssistant.setLanguage(language);
  }, [language]);

  useEffect(() => {
    const unsub = voiceAssistant.subscribe((listening, transcript) => {
      setIsListening(listening);
      if (transcript) {
        setLastTranscript(transcript);
        setTimeout(() => setLastTranscript(''), 4000);
      }
    });

    const unsubCmd = voiceAssistant.onCommand((action) => {
      if (onCommandReceived) {
        onCommandReceived(action);
      }
    });

    return () => {
      unsub();
      unsubCmd();
    };
  }, [onCommandReceived]);

  const handleToggle = () => {
    voiceAssistant.toggleListening();
  };

  if (!isSupported) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2 pointer-events-auto">
      {/* Voice Transcript Toast Bubble */}
      {lastTranscript && (
        <div className="bg-[#0B132B] text-white border border-[#D4AF37] px-3.5 py-2 rounded-2xl shadow-xl text-xs max-w-xs flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <Volume2 className="w-4 h-4 text-[#D4AF37] shrink-0 animate-pulse" />
          <span className="font-medium text-amber-200">"{lastTranscript}"</span>
        </div>
      )}

      {/* Cheatsheet Modal / Card */}
      {showCheatsheet && (
        <div className="bg-[#0B132B] border border-[#D4AF37]/50 text-white rounded-2xl p-4 shadow-2xl w-80 text-xs space-y-3 animate-in fade-in zoom-in-95 duration-150 mb-1">
          <div className="flex items-center justify-between border-b border-slate-700 pb-2">
            <span className="font-bold text-[#D4AF37] flex items-center gap-1.5 text-xs uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              {language === 'bn' ? 'ভয়েস কমান্ড নির্দেশিকা' : 'Voice Assistant Commands'}
            </span>
            <button
              type="button"
              onClick={() => setShowCheatsheet(false)}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1.5 text-[11px] text-slate-300">
            <div className="p-1.5 rounded bg-slate-800/60 border border-slate-700/60">
              <strong className="text-emerald-400">"Search [keyword]"</strong> / "খুঁজুন [পণ্য]"
            </div>
            <div className="p-1.5 rounded bg-slate-800/60 border border-slate-700/60">
              <strong className="text-amber-400">"Next slide" / "পরের স্লাইড"</strong> (PPT Viewer)
            </div>
            <div className="p-1.5 rounded bg-slate-800/60 border border-slate-700/60">
              <strong className="text-blue-400">"Dark mode" / "নাইট মোড"</strong> (Day/Night Theme)
            </div>
            <div className="p-1.5 rounded bg-slate-800/60 border border-slate-700/60">
              <strong className="text-pink-400">"Open AlluraCart" / "Open Pure Harvest"</strong> (12 Wings)
            </div>
            <div className="p-1.5 rounded bg-slate-800/60 border border-slate-700/60">
              <strong className="text-teal-400">"Generate Banner" / "ব্যানার তৈরি"</strong>
            </div>
            <div className="p-1.5 rounded bg-slate-800/60 border border-slate-700/60">
              <strong className="text-[#D4AF37]">"Demo PPT" / "ডেমো"</strong>
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Button */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowCheatsheet((s) => !s)}
          className="p-2 bg-[#0B132B]/90 hover:bg-[#0B132B] text-[#D4AF37] border border-[#D4AF37]/40 rounded-full shadow-lg backdrop-blur-md transition-all hover:scale-105"
          title={language === 'bn' ? 'ভয়েস কমান্ড হেল্প' : 'Voice Command Cheat-sheet'}
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={handleToggle}
          className={`relative flex items-center justify-center p-3.5 rounded-full shadow-2xl transition-all transform hover:scale-110 active:scale-95 ${
            isListening
              ? 'bg-gradient-to-r from-red-600 to-amber-500 text-white ring-4 ring-red-400/50 animate-pulse'
              : 'bg-gradient-to-r from-[#0B132B] via-slate-900 to-[#0B132B] text-[#D4AF37] border-2 border-[#D4AF37] hover:border-amber-300'
          }`}
          title={isListening ? 'Listening... Click to stop' : 'Click to speak (Voice Assistant)'}
        >
          {isListening ? (
            <Mic className="w-5 h-5 text-white animate-bounce" />
          ) : (
            <Mic className="w-5 h-5 text-[#D4AF37]" />
          )}

          {isListening && (
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-ping" />
          )}
        </button>
      </div>
    </div>
  );
};
