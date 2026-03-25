import { useState, useRef, useCallback } from 'react';
import AudioPlayer from './AudioPlayer.js';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000';

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

export default function useVoiceSocket() {
  const [status, setStatus] = useState('idle');
  const [fields, setFields] = useState({});
  const [liveTranscript, setLiveTranscript] = useState('');
  const [aiText, setAiText] = useState('');
  const [error, setError] = useState(null);

  const wsRef = useRef(null);
  const playerRef = useRef(null);
  const recognitionRef = useRef(null);
  const transcriptRef = useRef('');

  /* ---------- Speech Recognition helpers ---------- */
  const closeMic = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch (_) {}
      recognitionRef.current = null;
    }
  }, []);

  const openMic = useCallback(() => {
    closeMic();
    if (!SpeechRecognition) {
      setError('Speech recognition not supported. Use Chrome or Edge.');
      return;
    }

    const rec = new SpeechRecognition();
    rec.lang = 'en-IN';
    rec.continuous = false;
    rec.interimResults = true;
    transcriptRef.current = '';
    setLiveTranscript('');

    rec.onstart = () => setStatus('listening');

    rec.onresult = (e) => {
      let interim = '';
      let final = '';
      for (let i = 0; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += t;
        else interim += t;
      }
      const combined = final || interim;
      transcriptRef.current = combined;
      setLiveTranscript(combined);
    };

    rec.onend = () => {
      const transcript = transcriptRef.current.trim();
      if (transcript) {
        setStatus('processing');
        setLiveTranscript('');
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'answer', transcript }));
        }
      } else {
        // No speech detected — retry after brief delay
        setTimeout(() => openMic(), 200);
      }
    };

    rec.onerror = (e) => {
      if (e.error === 'no-speech') {
        setTimeout(() => openMic(), 200);
      } else if (e.error === 'not-allowed') {
        setError('Microphone access denied. Please allow microphone access.');
      }
    };

    recognitionRef.current = rec;
    rec.start();
  }, [closeMic]);

  /* ---------- Player helpers ---------- */
  const stopPlayer = useCallback(() => {
    if (playerRef.current) {
      playerRef.current.stop();
      playerRef.current = null;
    }
  }, []);

  /* ---------- WebSocket message handler ---------- */
  const handleMessage = useCallback((e) => {
    // Binary frame = audio data
    if (e.data instanceof ArrayBuffer) {
      if (playerRef.current) playerRef.current.push(e.data);
      return;
    }

    let msg;
    try { msg = JSON.parse(e.data); } catch { return; }

    switch (msg.type) {
      case 'speaking_start':
        stopPlayer();
        {
          const p = new AudioPlayer(22050);
          p.onFinished = () => openMic();
          playerRef.current = p;
        }
        setStatus('ai-speaking');
        setAiText(msg.text || '');
        break;

      case 'speaking_end':
        if (playerRef.current) playerRef.current.markDone();
        break;

      case 'fields':
        setFields(prev => ({ ...prev, ...msg.data }));
        break;

      case 'complete':
        if (msg.data) setFields(prev => ({ ...prev, ...msg.data }));
        setStatus('complete');
        closeMic();
        break;

      case 'interrupted':
        openMic();
        break;

      case 'tts_error':
        // Fallback to browser speech synthesis
        {
          const utterance = new SpeechSynthesisUtterance(msg.text || '');
          utterance.onend = () => openMic();
          window.speechSynthesis.speak(utterance);
          setStatus('ai-speaking');
          setAiText(msg.text || '');
        }
        break;

      case 'submitted':
        setStatus('submitted');
        break;

      case 'pong':
        break;

      default:
        break;
    }
  }, [stopPlayer, openMic, closeMic]);

  /* ---------- Start interview ---------- */
  const startInterview = useCallback(() => {
    setStatus('connecting');
    setError(null);
    setFields({});
    setAiText('');
    setLiveTranscript('');

    const ws = new WebSocket(`${WS_URL}/ws/interview`);
    ws.binaryType = 'arraybuffer';
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('WebSocket connected');
    };

    ws.onmessage = handleMessage;

    ws.onerror = () => {
      setError('Connection failed. Is the backend running?');
      setStatus('idle');
    };

    ws.onclose = () => {
      console.log('WebSocket closed');
    };
  }, [handleMessage]);

  /* ---------- Interrupt ---------- */
  const interrupt = useCallback(() => {
    stopPlayer();
    const p = new AudioPlayer(22050);
    p.onFinished = () => openMic();
    playerRef.current = p;
    closeMic();
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'interrupt' }));
    }
    openMic();
  }, [stopPlayer, closeMic, openMic]);

  /* ---------- Submit ---------- */
  const submit = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'submit' }));
    }
  }, []);

  return {
    status,
    fields,
    liveTranscript,
    aiText,
    error,
    interrupt,
    submit,
    startInterview,
  };
}
