/**
 * Voice interface — Web Speech API implementation.
 * Supports Urdu voice discovery, paragraph-aware chunking,
 * stale-utterance protection, and real playback state callbacks.
 */

export interface SpeakCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

export interface VoiceClient {
  startListening: (
    onResult: (transcript: string, isFinal: boolean) => void,
    onError: (err: string) => void
  ) => void;
  stopListening: () => void;
  speak: (text: string, lang?: string, callbacks?: SpeakCallbacks) => void;
  stopSpeaking: () => void;
  isSupported: () => boolean;
  isListening: () => boolean;
  isSpeaking: () => boolean;
}

const DEFAULT_LANG = "ur-PK";
const MAX_CHUNK_LEN = 220;

function chunkText(text: string, maxLen = MAX_CHUNK_LEN): string[] {
  const cleaned = text.trim();
  if (!cleaned) return [];

  const paragraphs = cleaned.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const chunks: string[] = [];

  for (const para of paragraphs) {
    if (para.length <= maxLen) {
      chunks.push(para);
      continue;
    }
    // Split on Urdu full stop (۔), English period, question/exclamation marks
    const sentences = para.split(/(?<=[۔.!?؟])\s+/);
    let current = "";
    for (const sentence of sentences) {
      if (!sentence) continue;
      if ((current + " " + sentence).trim().length <= maxLen) {
        current = (current + " " + sentence).trim();
      } else {
        if (current) chunks.push(current);
        if (sentence.length <= maxLen) {
          current = sentence;
        } else {
          // Hard split very long sentences by words
          const words = sentence.split(/\s+/);
          let buf = "";
          for (const w of words) {
            if ((buf + " " + w).trim().length <= maxLen) {
              buf = (buf + " " + w).trim();
            } else {
              if (buf) chunks.push(buf);
              buf = w;
            }
          }
          current = buf;
        }
      }
    }
    if (current) chunks.push(current);
  }

  return chunks;
}

class WebSpeechVoice implements VoiceClient {
  private recognition: any = null;
  private listening = false;
  private speaking = false;
  private playbackId = 0;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private voicesListenerAttached = false;
  private activeCallbacks: SpeakCallbacks | null = null;

  private get synth(): SpeechSynthesis | null {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
    const synth = window.speechSynthesis;
    if (!this.voicesListenerAttached) {
      this.voicesListenerAttached = true;
      this.cachedVoices = synth.getVoices();
      synth.addEventListener?.("voiceschanged", () => {
        this.cachedVoices = synth.getVoices();
      });
    }
    return synth;
  }

  private findBestVoice(lang: string): SpeechSynthesisVoice | null {
    const synth = this.synth;
    if (!synth) return null;
    const voices = this.cachedVoices.length ? this.cachedVoices : synth.getVoices();
    if (!voices.length) return null;

    const target = lang.toLowerCase();
    const prefix = target.split("-")[0];

    return (
      voices.find((v) => v.lang.toLowerCase() === target) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ||
      null
    );
  }

  isSupported() {
    if (typeof window === "undefined") return false;
    const w = window as any;
    return !!(w.SpeechRecognition || w.webkitSpeechRecognition);
  }

  isListening() {
    return this.listening;
  }

  isSpeaking() {
    return this.speaking;
  }

  startListening(
    onResult: (transcript: string, isFinal: boolean) => void,
    onError: (err: string) => void
  ) {
    if (typeof window === "undefined") {
      onError("speech_recognition_not_supported");
      return;
    }

    const w = window as any;
    const Constructor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Constructor) {
      onError("speech_recognition_not_supported");
      return;
    }

    this.recognition = new Constructor();
    this.recognition.lang = DEFAULT_LANG;
    this.recognition.continuous = true;
    this.recognition.interimResults = true;

    this.recognition.onresult = (event: any) => {
      let finalTranscript = "";
      let interimTranscript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }
      if (finalTranscript) {
        onResult(finalTranscript, true);
      } else if (interimTranscript) {
        onResult(interimTranscript, false);
      }
    };

    this.recognition.onerror = (event: any) => {
      onError(event.error || "speech_error");
    };

    this.recognition.onend = () => {
      this.listening = false;
    };

    this.recognition.start();
    this.listening = true;
  }

  stopListening() {
    if (this.recognition) {
      this.recognition.stop();
      this.recognition = null;
    }
    this.listening = false;
  }

  speak(text: string, lang: string = DEFAULT_LANG, callbacks?: SpeakCallbacks) {
    this.stopSpeaking();
    const synth = this.synth;
    const chunks = chunkText(text);
    if (!synth || chunks.length === 0) {
      callbacks?.onEnd?.();
      return;
    }

    const myId = ++this.playbackId;
    this.activeCallbacks = callbacks || null;
    const selectedVoice = this.findBestVoice(lang);
    let index = 0;

    const speakNext = () => {
      if (myId !== this.playbackId) return;
      if (index >= chunks.length) {
        this.speaking = false;
        this.activeCallbacks = null;
        callbacks?.onEnd?.();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(chunks[index]);
      utterance.lang = selectedVoice?.lang || lang;
      if (selectedVoice) utterance.voice = selectedVoice;
      utterance.rate = 0.95;
      utterance.pitch = 1.0;

      utterance.onstart = () => {
        if (myId !== this.playbackId) return;
        if (index === 0) {
          this.speaking = true;
          callbacks?.onStart?.();
        }
      };

      utterance.onend = () => {
        if (myId !== this.playbackId) return;
        index += 1;
        speakNext();
      };

      utterance.onerror = () => {
        if (myId !== this.playbackId) return;
        this.speaking = false;
        this.activeCallbacks = null;
        callbacks?.onError?.();
      };

      synth.speak(utterance);
    };

    speakNext();
  }

  stopSpeaking() {
    this.playbackId += 1;
    const prevCallbacks = this.activeCallbacks;
    this.activeCallbacks = null;
    if (this.speaking) {
      this.speaking = false;
      prevCallbacks?.onEnd?.();
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }
}

export const voice: VoiceClient = new WebSpeechVoice();
