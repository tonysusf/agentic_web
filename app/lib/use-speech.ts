"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function selectVoice(voices: SpeechSynthesisVoice[], language: string) {
  const locale = language.toLowerCase().replaceAll("_", "-");
  const matching = voices.filter((voice) =>
    voice.lang.toLowerCase().replaceAll("_", "-").split("-")[0] === locale.split("-")[0]
  );
  // The API has no quality rating; these names are quality hints exposed by providers.
  const score = (voice: SpeechSynthesisVoice) =>
    (/premium|natural|neural/i.test(voice.name) ? 100 : /enhanced/i.test(voice.name) ? 80 : 0) +
    (/google|samantha|ava|jenny|aria/i.test(voice.name) ? 20 : 0) +
    (voice.lang.toLowerCase().replaceAll("_", "-") === locale ? 10 : 0) +
    (voice.default ? 5 : 0);
  return matching.sort((a, b) => score(b) - score(a))[0] ??
    voices.find((voice) => voice.default) ?? voices[0];
}

export function useSpeech() {
  const [supported, setSupported] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState("");
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const stop = useCallback(() => {
    // Invalidate callbacks before cancel, which can dispatch a delayed error event.
    utteranceRef.current = null;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeakingId(null);
    setSpeechError("");
  }, []);

  useEffect(() => {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return;
    const synth = window.speechSynthesis;
    const updateVoices = () => { voicesRef.current = synth.getVoices(); };
    const timer = window.setTimeout(() => setSupported(true), 0);
    updateVoices();
    synth.addEventListener("voiceschanged", updateVoices);
    window.addEventListener("pagehide", stop);
    return () => {
      window.clearTimeout(timer);
      synth.removeEventListener("voiceschanged", updateVoices);
      window.removeEventListener("pagehide", stop);
      utteranceRef.current = null;
      synth.cancel();
    };
  }, [stop]);

  function speak(id: string, text: string) {
    const wasSpeaking = speakingId === id;
    stop();
    if (wasSpeaking || !supported || !text.trim()) return;
    const synth = window.speechSynthesis;
    const language = document.documentElement.lang || navigator.language || "en-US";
    const voices = synth.getVoices();
    const voice = selectVoice(voices.length ? voices : voicesRef.current, language);
    // Short utterances avoid engine limits on long chat answers.
    const chunks = text.trim().match(/[^\n.!?]{1,220}(?:[.!?]+|\s|$)|[\s\S]{1,220}/g) ?? [text];
    setSpeakingId(id);
    function speakChunk(index: number) {
      const utterance = new SpeechSynthesisUtterance(chunks[index]);
      utteranceRef.current = utterance;
      if (voice) utterance.voice = voice;
      utterance.lang = voice?.lang || language;
      utterance.onend = () => {
        if (utteranceRef.current !== utterance) return;
        if (index + 1 < chunks.length) speakChunk(index + 1);
        else { utteranceRef.current = null; setSpeakingId(null); }
      };
      utterance.onerror = () => {
        if (utteranceRef.current !== utterance) return;
        stop();
        setSpeechError("Could not read this response aloud. Please try again.");
      };
      try {
        synth.speak(utterance);
      } catch {
        stop();
        setSpeechError("Could not read this response aloud. Please try again.");
      }
    }
    speakChunk(0);
  }

  return { supported, speakingId, speechError, speak, stop };
}
