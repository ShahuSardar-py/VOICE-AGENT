import React from 'react';
import useVoiceSocket from './useVoiceSocket.js';
import FormPanel from './FormPanel.jsx';

/* ─── Status label mapping ─── */
const STATUS_LABELS = {
  idle:         'Ready to begin',
  connecting:   'Connecting…',
  'ai-speaking':'AI is speaking',
  listening:    'Listening to you…',
  processing:   'Processing…',
  complete:     'All fields collected!',
  submitted:    'Submitted ✅',
};

/* ─── Inline styles ─── */
const s = {
  root: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    width: '100vw',
    fontFamily: "'Inter', sans-serif",
    background: 'linear-gradient(145deg, #050508 0%, #0a0e1a 30%, #0d1117 100%)',
    color: '#fff',
    overflow: 'hidden',
  },

  /* ── TOP BAR ── */
  topBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px 32px',
    borderBottom: '1px solid rgba(20,184,166,0.08)',
    flexShrink: 0,
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    fontSize: '18px',
    fontWeight: 700,
    color: '#e2e8f0',
    letterSpacing: '0.5px',
  },
  logoDot: {
    width: '10px', height: '10px', borderRadius: '50%',
    background: 'linear-gradient(135deg, #14b8a6, #2dd4bf)',
    boxShadow: '0 0 10px rgba(20,184,166,0.5)',
  },
  topRight: {
    display: 'flex', alignItems: 'center', gap: '12px',
  },
  statusBadge: (color) => ({
    display: 'inline-flex', alignItems: 'center', gap: '6px',
    padding: '5px 14px', borderRadius: '20px',
    background: `${color}15`,
    border: `1px solid ${color}30`,
    fontSize: '12px', fontWeight: 600,
    color: color,
  }),

  /* ── MAIN AREA ── */
  main: {
    display: 'flex',
    flex: 1,
    overflow: 'hidden',
  },

  /* ── VOICE PANEL (center) ── */
  voicePanel: {
    flex: '0 0 440px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderRight: '1px solid rgba(255,255,255,0.04)',
  },

  /* Decorative */
  glow: {
    position: 'absolute',
    width: '300px', height: '300px', borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(20,184,166,0.08) 0%, transparent 70%)',
    filter: 'blur(60px)',
    pointerEvents: 'none',
  },

  /* Start screen */
  startWrap: {
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', gap: '24px', zIndex: 1,
  },
  startBtn: {
    width: '120px', height: '120px', borderRadius: '50%',
    border: '2px solid rgba(20,184,166,0.25)',
    cursor: 'pointer',
    background: 'radial-gradient(circle at 35% 35%, #2dd4bf, #0d9488)',
    color: '#fff', fontSize: '15px', fontWeight: 700,
    animation: 'pulse 1.5s ease-in-out infinite',
    boxShadow: '0 0 60px rgba(20,184,166,0.3), 0 0 120px rgba(20,184,166,0.1)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    letterSpacing: '3px',
    transition: 'transform 0.15s ease',
  },
  startLabel: {
    fontSize: '14px', color: '#64748b', textAlign: 'center',
    lineHeight: '1.5', maxWidth: '220px',
  },
  startSub: {
    fontSize: '12px', color: '#475569', textAlign: 'center',
    marginTop: '-12px',
  },

  /* Call screen */
  callWrap: {
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', gap: '16px', zIndex: 1,
    width: '100%', padding: '0 28px',
  },

  avatarOuter: {
    position: 'relative', width: '88px', height: '88px',
  },
  avatarCircle: {
    width: '88px', height: '88px', borderRadius: '50%',
    background: 'linear-gradient(135deg, #0d9488, #14b8a6)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '36px', color: '#fff',
    boxShadow: '0 4px 30px rgba(20,184,166,0.3)',
    border: '2px solid rgba(45,212,191,0.25)',
  },
  rippleRing: {
    position: 'absolute', top: 0, left: 0,
    width: '88px', height: '88px', borderRadius: '50%',
    border: '2px solid rgba(20,184,166,0.4)',
    animation: 'ripple 1.5s ease-out infinite',
  },
  nameLabel: {
    fontSize: '15px', fontWeight: 600, color: '#94a3b8',
    letterSpacing: '1px', textTransform: 'uppercase',
  },

  statusPill: {
    display: 'inline-flex', alignItems: 'center', gap: '6px',
    padding: '5px 14px', borderRadius: '20px',
    background: 'rgba(20,184,166,0.06)',
    border: '1px solid rgba(20,184,166,0.12)',
    fontSize: '12px', fontWeight: 600, color: '#5eead4',
  },
  statusDot: {
    width: '7px', height: '7px', borderRadius: '50%',
  },

  waveWrap: {
    display: 'flex', alignItems: 'center', gap: '5px',
    height: '40px',
  },
  waveBar: (i, active) => ({
    width: '4px',
    borderRadius: '3px',
    backgroundColor: active ? '#14b8a6' : 'rgba(20,184,166,0.15)',
    animation: active
      ? `wave 0.${3 + (i % 4)}s ease-in-out infinite alternate`
      : 'none',
    height: active ? undefined : '4px',
    transition: 'background-color 0.3s ease',
  }),

  aiBubble: {
    width: '100%',
    background: 'rgba(20,184,166,0.04)',
    border: '1px solid rgba(20,184,166,0.1)',
    borderRadius: '16px',
    padding: '16px 18px',
    fontSize: '13.5px',
    lineHeight: '1.65',
    color: '#cbd5e1',
    maxHeight: '140px',
    overflowY: 'auto',
  },
  transcriptBubble: {
    width: '100%',
    padding: '12px 16px',
    borderRadius: '14px',
    background: 'rgba(6,182,212,0.04)',
    border: '1px solid rgba(6,182,212,0.1)',
    fontSize: '13.5px',
    color: '#67e8f9',
    fontStyle: 'italic',
    minHeight: '42px',
  },

  interruptBtn: {
    padding: '8px 22px',
    border: '1px solid rgba(239,68,68,0.3)',
    borderRadius: '24px',
    background: 'rgba(239,68,68,0.05)',
    color: '#fca5a5',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },

  micIndicator: {
    display: 'flex', alignItems: 'center', gap: '8px',
    fontSize: '12px', color: '#2dd4bf', fontWeight: 600,
  },
  micDot: {
    width: '9px', height: '9px', borderRadius: '50%',
    backgroundColor: '#2dd4bf',
    animation: 'pulse 1s ease-in-out infinite',
  },

  errorBox: {
    padding: '10px 14px',
    borderRadius: '10px',
    background: 'rgba(239,68,68,0.08)',
    border: '1px solid rgba(239,68,68,0.15)',
    color: '#fca5a5',
    fontSize: '12px',
    textAlign: 'center',
    width: '100%',
  },

  successBox: {
    textAlign: 'center',
    fontSize: '16px',
    color: '#2dd4bf',
    fontWeight: 700,
  },

  /* ── FORM PANEL (right) ── */
  formArea: {
    flex: 1,
    overflow: 'hidden',
  },
};


export default function VoiceInterview() {
  const {
    status, fields, liveTranscript, aiText, error,
    interrupt, submit, startInterview,
  } = useVoiceSocket();

  const isCallActive = status !== 'idle';
  const isAiSpeaking = status === 'ai-speaking';
  const isListening = status === 'listening';
  const isAnimating = isAiSpeaking || isListening;
  const complete = status === 'complete' || status === 'submitted';

  const filledCount = Object.keys(fields).length;

  const statusColor =
    status === 'processing' ? '#fbbf24'
    : isAiSpeaking ? '#818cf8'
    : isListening ? '#2dd4bf'
    : complete ? '#2dd4bf'
    : '#64748b';

  return (
    <div style={s.root}>
      {/* ── TOP BAR ── */}
      <div style={s.topBar}>
        <div style={s.logo}>
          <div style={s.logoDot} />
          Voice Recruiter
        </div>
        <div style={s.topRight}>
          {isCallActive && (
            <div style={s.statusBadge(statusColor)}>
              <div style={{
                width: 6, height: 6, borderRadius: '50%',
                backgroundColor: statusColor,
              }} />
              {STATUS_LABELS[status] || status}
            </div>
          )}
          {isCallActive && (
            <div style={s.statusBadge('#64748b')}>
              📋 {filledCount}/13 fields
            </div>
          )}
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div style={s.main}>
        {/* ── VOICE PANEL ── */}
        <div style={s.voicePanel}>
          <div style={s.glow} />

          {!isCallActive ? (
            <div style={s.startWrap}>
              <button style={s.startBtn} onClick={startInterview}>
                START
              </button>
              <div style={s.startLabel}>
                Click to begin your voice interview
              </div>
              <div style={s.startSub}>
                🎤 Make sure your microphone is ready
              </div>
            </div>
          ) : (
            <div style={s.callWrap}>
              {/* Avatar */}
              <div style={s.avatarOuter}>
                <div style={s.avatarCircle}>🤖</div>
                {isAiSpeaking && <div style={s.rippleRing} />}
                {isAiSpeaking && (
                  <div style={{ ...s.rippleRing, animationDelay: '0.5s' }} />
                )}
              </div>
              <div style={s.nameLabel}>AI Recruiter</div>

              {/* Status */}
              <div style={s.statusPill}>
                <div style={{ ...s.statusDot, backgroundColor: statusColor }} />
                {STATUS_LABELS[status] || status}
              </div>

              {/* Waveform */}
              <div style={s.waveWrap}>
                {[0,1,2,3,4,5,6,7,8].map(i => (
                  <div key={i} style={s.waveBar(i, isAnimating)} />
                ))}
              </div>

              {/* AI speech */}
              {aiText && (
                <div style={s.aiBubble}>💬 {aiText}</div>
              )}

              {/* Live transcript */}
              {isListening && (
                <div style={s.transcriptBubble}>
                  🎤 {liveTranscript || 'Listening…'}
                </div>
              )}

              {/* Controls */}
              {isAiSpeaking && (
                <button
                  style={s.interruptBtn}
                  onClick={interrupt}
                  onMouseEnter={e => {
                    e.target.style.background = 'rgba(239,68,68,0.12)';
                    e.target.style.color = '#f87171';
                  }}
                  onMouseLeave={e => {
                    e.target.style.background = 'rgba(239,68,68,0.05)';
                    e.target.style.color = '#fca5a5';
                  }}
                >
                  ✋ Interrupt
                </button>
              )}

              {isListening && (
                <div style={s.micIndicator}>
                  <div style={s.micDot} /> Microphone active
                </div>
              )}

              {status === 'processing' && (
                <div style={{ color: '#fbbf24', fontSize: '13px' }}>
                  ⏳ Processing your answer…
                </div>
              )}

              {error && <div style={s.errorBox}>⚠️ {error}</div>}

              {status === 'submitted' && (
                <div style={s.successBox}>🎉 Submitted!</div>
              )}
            </div>
          )}
        </div>

        {/* ── FORM PANEL ── */}
        <div style={s.formArea}>
          <FormPanel fields={fields} complete={complete} onSubmit={submit} />
        </div>
      </div>
    </div>
  );
}
