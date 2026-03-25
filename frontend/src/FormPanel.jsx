import React, { useState, useEffect, useRef } from 'react';
import { FIELD_DEFS } from './fieldDefs.js';

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    padding: '24px 28px',
    backgroundColor: '#0b0f19',
    overflowY: 'auto',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '20px',
  },
  title: {
    fontSize: '18px',
    fontWeight: 700,
    color: '#e2e8f0',
  },
  progressPill: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '4px 12px',
    borderRadius: '20px',
    background: 'rgba(20,184,166,0.06)',
    border: '1px solid rgba(20,184,166,0.12)',
    fontSize: '12px',
    fontWeight: 600,
    color: '#5eead4',
  },
  progressBarOuter: {
    width: '100%',
    height: '4px',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: '2px',
    marginBottom: '20px',
    overflow: 'hidden',
  },
  progressBarInner: {
    height: '100%',
    background: 'linear-gradient(90deg, #0d9488, #14b8a6, #2dd4bf)',
    borderRadius: '2px',
    transition: 'width 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
    boxShadow: '0 0 8px rgba(20,184,166,0.4)',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '10px',
    flex: 1,
  },
  card: {
    padding: '14px 16px',
    borderRadius: '12px',
    border: '1px solid rgba(255,255,255,0.05)',
    backgroundColor: 'rgba(255,255,255,0.02)',
    transition: 'all 0.3s ease',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  cardLabel: {
    fontSize: '11px',
    fontWeight: 600,
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: '0.8px',
  },
  cardValue: {
    fontSize: '14px',
    fontWeight: 500,
    color: '#e2e8f0',
    lineHeight: '1.4',
  },
  cardEmpty: {
    fontSize: '14px',
    color: '#1e293b',
    fontStyle: 'italic',
  },
  submitBtn: {
    width: '100%',
    padding: '14px',
    marginTop: '20px',
    border: '1px solid rgba(20,184,166,0.25)',
    borderRadius: '12px',
    background: 'linear-gradient(135deg, #0d9488, #14b8a6)',
    color: '#fff',
    fontSize: '15px',
    fontWeight: 700,
    cursor: 'pointer',
    animation: 'bounceIn 0.6s ease',
    boxShadow: '0 4px 24px rgba(20,184,166,0.25)',
    transition: 'transform 0.15s ease, box-shadow 0.15s ease',
    letterSpacing: '0.5px',
  },
};

export default function FormPanel({ fields, complete, onSubmit }) {
  const filledCount = Object.keys(fields).length;
  const total = FIELD_DEFS.length;
  const pct = Math.round((filledCount / total) * 100);

  const [flashIds, setFlashIds] = useState({});
  const prevFieldsRef = useRef({});

  useEffect(() => {
    const prev = prevFieldsRef.current;
    const newFlashes = {};
    for (const key of Object.keys(fields)) {
      if (prev[key] !== fields[key]) {
        newFlashes[key] = true;
      }
    }
    if (Object.keys(newFlashes).length > 0) {
      setFlashIds(f => ({ ...f, ...newFlashes }));
      setTimeout(() => {
        setFlashIds(f => {
          const copy = { ...f };
          for (const k of Object.keys(newFlashes)) delete copy[k];
          return copy;
        });
      }, 1200);
    }
    prevFieldsRef.current = { ...fields };
  }, [fields]);

  return (
    <div style={styles.container}>
      {/* Header row */}
      <div style={styles.header}>
        <div style={styles.title}>📋 Application Details</div>
        <div style={styles.progressPill}>
          {filledCount}/{total} · {pct}%
        </div>
      </div>

      {/* Progress bar */}
      <div style={styles.progressBarOuter}>
        <div style={{ ...styles.progressBarInner, width: `${pct}%` }} />
      </div>

      {/* Field cards grid */}
      <div style={styles.grid}>
        {FIELD_DEFS.map(({ id, label }) => {
          const value = fields[id];
          const flashing = flashIds[id];
          const cardStyle = {
            ...styles.card,
            ...(flashing ? {
              animation: 'greenFlash 1.2s ease forwards',
              backgroundColor: 'rgba(20,184,166,0.1)',
              borderColor: 'rgba(45,212,191,0.35)',
            } : {}),
            ...(value ? {
              borderColor: 'rgba(20,184,166,0.12)',
              backgroundColor: 'rgba(20,184,166,0.03)',
            } : {}),
          };
          return (
            <div key={id} style={cardStyle}>
              <span style={styles.cardLabel}>{label}</span>
              {value ? (
                <span style={styles.cardValue}>{value}</span>
              ) : (
                <span style={styles.cardEmpty}>—</span>
              )}
            </div>
          );
        })}
      </div>

      {/* Submit */}
      {complete && (
        <button
          style={styles.submitBtn}
          onClick={onSubmit}
          onMouseEnter={e => {
            e.target.style.transform = 'scale(1.01)';
            e.target.style.boxShadow = '0 6px 32px rgba(20,184,166,0.4)';
          }}
          onMouseLeave={e => {
            e.target.style.transform = 'scale(1)';
            e.target.style.boxShadow = '0 4px 24px rgba(20,184,166,0.25)';
          }}
        >
          ✅ Submit Application
        </button>
      )}
    </div>
  );
}
