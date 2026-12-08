/**
 * Free ($0) Browser Web Speech API Voice Assistant & Sound Search
 * Supports Bangla and English speech recognition & SpeechSynthesis read-aloud
 */

// Define SpeechRecognition types safely for TypeScript
interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export type VoiceCommandHandler = (action: {
  type: 'search' | 'next-slide' | 'prev-slide' | 'toggle-theme' | 'open-wing' | 'open-ppt' | 'generate-banner' | 'unknown';
  payload?: string;
  rawTranscript: string;
}) => void;

class VoiceAssistantService {
  private recognition: SpeechRecognitionLike | null = null;
  private isListening = false;
  private listeners: Array<(listening: boolean, transcript: string) => void> = [];
  private commandHandlers: VoiceCommandHandler[] = [];
  private currentLang: 'bn-BD' | 'en-US' = 'en-US';

  constructor() {
    this.initRecognition();
  }

  private initRecognition() {
    if (typeof window === 'undefined') return;

    const SpeechRecognitionClass =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;

    if (!SpeechRecognitionClass) return;

    try {
      this.recognition = new SpeechRecognitionClass();
      this.recognition.continuous = false;
      this.recognition.interimResults = false;
      this.recognition.lang = this.currentLang;

      this.recognition.onstart = () => {
        this.isListening = true;
        this.notify(true, '');
      };

      this.recognition.onresult = (event: SpeechRecognitionEventLike) => {
        const transcript = event.results[0]?.[0]?.transcript?.trim() || '';
        this.parseCommand(transcript);
        this.notify(false, transcript);
      };

      this.recognition.onerror = () => {
        this.isListening = false;
        this.notify(false, '');
      };

      this.recognition.onend = () => {
        this.isListening = false;
        this.notify(false, '');
      };
    } catch (err) {
      console.warn('SpeechRecognition initialization error:', err);
    }
  }

  public setLanguage(lang: 'en' | 'bn') {
    this.currentLang = lang === 'bn' ? 'bn-BD' : 'en-US';
    if (this.recognition) {
      this.recognition.lang = this.currentLang;
    }
  }

  public isSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return Boolean(
      (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    );
  }

  public toggleListening(): boolean {
    if (!this.recognition) {
      this.initRecognition();
      if (!this.recognition) {
        this.speak('Voice recognition is not supported on this browser.');
        return false;
      }
    }

    if (this.isListening) {
      try {
        this.recognition.stop();
      } catch {
        // ignore
      }
      this.isListening = false;
      this.notify(false, '');
      return false;
    } else {
      try {
        this.recognition.start();
        return true;
      } catch {
        this.isListening = false;
        this.notify(false, '');
        return false;
      }
    }
  }

  public speak(text: string, lang = 'en-US') {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    } catch {
      // ignore
    }
  }

  public onCommand(handler: VoiceCommandHandler): () => void {
    this.commandHandlers.push(handler);
    return () => {
      this.commandHandlers = this.commandHandlers.filter((h) => h !== handler);
    };
  }

  public subscribe(cb: (listening: boolean, transcript: string) => void): () => void {
    this.listeners.push(cb);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== cb);
    };
  }

  private notify(listening: boolean, transcript: string) {
    for (const l of this.listeners) {
      l(listening, transcript);
    }
  }

  private parseCommand(transcript: string) {
    const lower = transcript.toLowerCase();

    // 1. Next slide / Previous slide
    if (lower.includes('next slide') || lower.includes('পরের স্লাইড') || lower.includes('পরের') || lower.includes('next')) {
      this.dispatch({ type: 'next-slide', rawTranscript: transcript });
      this.speak(this.currentLang === 'bn-BD' ? 'পরের স্লাইডে যাচ্ছি' : 'Moving to next slide');
      return;
    }
    if (lower.includes('previous slide') || lower.includes('আগের স্লাইড') || lower.includes('prev') || lower.includes('back')) {
      this.dispatch({ type: 'prev-slide', rawTranscript: transcript });
      this.speak(this.currentLang === 'bn-BD' ? 'পূর্ববর্তী স্লাইড' : 'Previous slide');
      return;
    }

    // 2. Theme switch
    if (lower.includes('dark mode') || lower.includes('নাইট মোড') || lower.includes('night mode') || lower.includes('day mode') || lower.includes('লাইট মোড')) {
      this.dispatch({ type: 'toggle-theme', rawTranscript: transcript });
      this.speak('Toggling display theme');
      return;
    }

    // 3. Open PPT / Demo
    if (lower.includes('ppt') || lower.includes('demo') || lower.includes('ডেমো') || lower.includes('স্লাইড শো')) {
      this.dispatch({ type: 'open-ppt', rawTranscript: transcript });
      this.speak('Opening Interactive App Demo Presentation');
      return;
    }

    // 4. Generate Banner
    if (lower.includes('generate banner') || lower.includes('ব্যানার তৈরি') || lower.includes('create banner')) {
      this.dispatch({ type: 'generate-banner', rawTranscript: transcript });
      this.speak('Opening Banner Studio');
      return;
    }

    // 5. Open specific wings
    const wings = [
      'alluracart', 'alluraexpress', 'allurabeautycare', 'pure harvest', 'purebd food',
      'naturavey', 'publications', 'allurafood', 'marketplace', 'b2b'
    ];
    for (const w of wings) {
      if (lower.includes(w)) {
        this.dispatch({ type: 'open-wing', payload: w, rawTranscript: transcript });
        this.speak(`Opening ${w}`);
        return;
      }
    }

    // 6. Search command
    if (lower.startsWith('search') || lower.startsWith('খুঁজুন') || lower.startsWith('find')) {
      const q = lower.replace(/^(search|খুঁজুন|find)\s*/i, '').trim();
      this.dispatch({ type: 'search', payload: q, rawTranscript: transcript });
      this.speak(`Searching for ${q}`);
      return;
    }

    // Default: treated as search query
    this.dispatch({ type: 'search', payload: transcript, rawTranscript: transcript });
    this.speak(`Searching: ${transcript}`);
  }

  private dispatch(action: Parameters<VoiceCommandHandler>[0]) {
    for (const h of this.commandHandlers) {
      h(action);
    }
  }
}

export const voiceAssistant = new VoiceAssistantService();
