import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles, X, AlertCircle, Copy, Check, Minus, Maximize2,
  Minimize2, GripHorizontal, AlertTriangle, Info, Zap, Clock, HardDrive, Wrench
} from 'lucide-react';

/* ── Copyable Code Block ───────────────────────────────────── */
const CodeBlockWithCopy = ({ code, language }) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = (e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div style={{ margin: '10px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#161b26', padding: '5px 12px', borderRadius: '8px 8px 0 0', border: '1px solid rgba(255,255,255,0.08)', borderBottom: 'none', fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 600 }}>
        <span>{language || 'code'}</span>
        <button onClick={handleCopy} style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', color: copied ? '#3fb950' : '#94a3b8', cursor: 'pointer', fontSize: '11px', padding: '2px 6px', borderRadius: 4 }} title="Copy">
          {copied ? <Check size={13} /> : <Copy size={13} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre style={{ margin: 0, borderRadius: '0 0 8px 8px', backgroundColor: '#0b0f19', border: '1px solid rgba(255,255,255,0.08)', padding: '12px', fontSize: '12px', lineHeight: 1.5, overflowX: 'auto' }}>
        <code>{code}</code>
      </pre>
    </div>
  );
};

/* ── Score Ring ─────────────────────────────────────────────── */
const ScoreRing = ({ score }) => {
  const pct = (score / 10) * 100;
  const color = score >= 8 ? '#3fb950' : score >= 5 ? '#d29922' : '#f85149';
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;
  return (
    <div style={{ position: 'relative', width: 68, height: 68, flexShrink: 0 }}>
      <svg width={68} height={68} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={34} cy={34} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={5} />
        <circle cx={34} cy={34} r={radius} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={dashOffset} style={{ transition: 'stroke-dashoffset 0.8s ease' }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: 20, fontWeight: 700, color, lineHeight: 1 }}>{score}</span>
        <span style={{ fontSize: 9, color: '#94a3b8', marginTop: 1 }}>/10</span>
      </div>
    </div>
  );
};

/* ── Severity Badge ────────────────────────────────────────── */
const SeverityBadge = ({ severity }) => {
  const map = {
    error:   { bg: 'rgba(248,81,73,0.15)', border: 'rgba(248,81,73,0.4)', color: '#f85149', icon: <AlertCircle size={12} />, label: 'Error' },
    warning: { bg: 'rgba(210,153,34,0.15)', border: 'rgba(210,153,34,0.4)', color: '#d29922', icon: <AlertTriangle size={12} />, label: 'Warning' },
    info:    { bg: 'rgba(88,166,255,0.12)', border: 'rgba(88,166,255,0.35)', color: '#58a6ff', icon: <Info size={12} />, label: 'Info' },
  };
  const s = map[severity] || map.info;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 12, background: s.bg, border: `1px solid ${s.border}`, color: s.color }}>
      {s.icon} {s.label}
    </span>
  );
};

/* ── Section Card ──────────────────────────────────────────── */
const SectionCard = ({ icon, title, color, children }) => (
  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, padding: '14px 16px', marginBottom: 10 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, fontSize: 13, fontWeight: 600, color: color || '#c4b5fd' }}>
      {icon}
      <span>{title}</span>
    </div>
    {children}
  </div>
);

/* ── Structured Review Renderer ────────────────────────────── */
const StructuredReview = ({ data, language }) => {
  const statusEmoji = data.status === 'clean' ? '🟢' : data.status === 'needs_polish' ? '🟡' : '🔴';
  const statusLabel = data.status === 'clean' ? 'Clean & Optimal' : data.status === 'needs_polish' ? 'Needs Polish' : 'Needs Fix';

  // Decode the refactored code (may contain \\n literal newlines)
  let refCode = data.refactoredCode || '';
  if (refCode.includes('\\n')) {
    refCode = refCode.replace(/\\n/g, '\n');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* ── Verdict Card ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, padding: '16px' }}>
        <ScoreRing score={data.score || 0} />
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span style={{ fontSize: 16 }}>{statusEmoji}</span>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#f1f5f9' }}>{statusLabel}</span>
          </div>
          <p style={{ margin: 0, fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.5 }}>{data.verdict}</p>
        </div>
      </div>

      {/* ── Complexity ── */}
      <SectionCard icon={<Clock size={14} />} title="Complexity Analysis" color="#58a6ff">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div style={{ background: 'rgba(88,166,255,0.06)', border: '1px solid rgba(88,166,255,0.15)', borderRadius: 8, padding: '10px 12px' }}>
            <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 4, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>⏱ Time</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#58a6ff', fontFamily: 'monospace' }}>{data.timeComplexity || 'N/A'}</div>
            <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4, lineHeight: 1.4 }}>{data.timeExplanation}</div>
          </div>
          <div style={{ background: 'rgba(139,92,246,0.06)', border: '1px solid rgba(139,92,246,0.15)', borderRadius: 8, padding: '10px 12px' }}>
            <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 4, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>💾 Space</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#a78bfa', fontFamily: 'monospace' }}>{data.spaceComplexity || 'N/A'}</div>
            <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4, lineHeight: 1.4 }}>{data.spaceExplanation}</div>
          </div>
        </div>
      </SectionCard>

      {/* ── Issues ── */}
      {data.issues && data.issues.length > 0 && (
        <SectionCard icon={<AlertTriangle size={14} />} title={`Issues & Edge Cases (${data.issues.length})`} color="#f85149">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {data.issues.map((issue, i) => (
              <div key={i} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8, padding: '10px 12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <SeverityBadge severity={issue.severity} />
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: '#f1f5f9' }}>{issue.title}</span>
                  {issue.line != null && (
                    <span style={{ fontSize: 10.5, color: '#94a3b8', fontFamily: 'monospace', background: 'rgba(255,255,255,0.05)', padding: '1px 6px', borderRadius: 4 }}>
                      Line {issue.line}
                    </span>
                  )}
                </div>
                <p style={{ margin: 0, fontSize: 12, color: '#cbd5e1', lineHeight: 1.5 }}>{issue.description}</p>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {data.issues && data.issues.length === 0 && (
        <SectionCard icon={<Check size={14} />} title="Issues & Edge Cases" color="#3fb950">
          <p style={{ margin: 0, fontSize: 12.5, color: '#3fb950' }}>✅ No functional bugs or syntax issues detected.</p>
        </SectionCard>
      )}

      {/* ── Optimizations ── */}
      {data.optimizations && data.optimizations.length > 0 && (
        <SectionCard icon={<Zap size={14} />} title="Best Practices & Performance" color="#d29922">
          <ul style={{ margin: 0, paddingLeft: 18, listStyle: 'none' }}>
            {data.optimizations.map((opt, i) => (
              <li key={i} style={{ fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.6, marginBottom: 6, position: 'relative', paddingLeft: 4 }}>
                <span style={{ position: 'absolute', left: -16, color: '#d29922' }}>›</span>
                {opt}
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      {/* ── Refactored Code ── */}
      {refCode && refCode.trim() && (
        <SectionCard icon={<Wrench size={14} />} title="Refactored Code" color="#3fb950">
          <CodeBlockWithCopy code={refCode} language={language} />
        </SectionCard>
      )}
    </div>
  );
};

/* ── Markdown Fallback Renderer (for non-JSON responses) ──── */
const MarkdownFallback = ({ content }) => {
  const renderInline = (text) => {
    const parts = [];
    let key = 0;
    const regex = /(\*\*([^*]+)\*\*|`([^`]+)`)/g;
    let lastIndex = 0;
    let match;
    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) parts.push(text.substring(lastIndex, match.index));
      if (match[2]) parts.push(<strong key={key++} style={{ color: '#f1f5f9' }}>{match[2]}</strong>);
      else if (match[3]) parts.push(<code key={key++} style={{ background: 'rgba(255,255,255,0.07)', padding: '2px 5px', borderRadius: 4, color: '#c4b5fd', fontSize: 12, fontFamily: 'monospace' }}>{match[3]}</code>);
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < text.length) parts.push(text.substring(lastIndex));
    return parts.length > 0 ? parts : text;
  };

  const lines = content.split('\n');
  const elements = [];
  let inCodeBlock = false, codeBlockLang = '', codeBlockLines = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        elements.push(<CodeBlockWithCopy key={`code-${i}`} code={codeBlockLines.join('\n')} language={codeBlockLang} />);
        codeBlockLines = []; inCodeBlock = false; codeBlockLang = '';
      } else { inCodeBlock = true; codeBlockLang = line.trim().slice(3); }
      continue;
    }
    if (inCodeBlock) { codeBlockLines.push(line); continue; }
    if (line.startsWith('### ')) elements.push(<h3 key={i} style={{ color: '#c4b5fd', marginTop: 16, marginBottom: 8, fontSize: '13.5px', fontWeight: 600 }}>{line.replace('### ', '')}</h3>);
    else if (line.startsWith('## ')) elements.push(<h2 key={i} style={{ color: '#f1f5f9', marginTop: 18, marginBottom: 8, fontSize: '14.5px' }}>{line.replace('## ', '')}</h2>);
    else if (line.startsWith('# ')) elements.push(<h1 key={i} style={{ color: '#f1f5f9', marginTop: 20, marginBottom: 10, fontSize: '15.5px' }}>{line.replace('# ', '')}</h1>);
    else if (line.trim() === '---' || line.trim() === '***') elements.push(<hr key={i} style={{ border: 'none', borderTop: '1px solid rgba(255,255,255,0.08)', margin: '14px 0' }} />);
    else if (line.startsWith('- ') || line.startsWith('* ')) elements.push(<li key={i} style={{ marginLeft: 18, marginBottom: 6, color: '#cbd5e1', lineHeight: 1.5 }}>{renderInline(line.substring(2))}</li>);
    else if (line.trim() !== '') elements.push(<p key={i} style={{ marginBottom: 8, color: '#cbd5e1', lineHeight: 1.5 }}>{renderInline(line)}</p>);
  }
  if (inCodeBlock && codeBlockLines.length > 0) elements.push(<CodeBlockWithCopy key="code-end" code={codeBlockLines.join('\n')} language={codeBlockLang} />);
  return <>{elements}</>;
};

/* ── Main Floating AI Review Modal ─────────────────────────── */
const AIReviewModal = ({ isOpen, onClose, review, isLoading, error, fileName, requester, language }) => {
  const [position, setPosition] = useState({ x: 300, y: 70 });
  const [size] = useState({ width: 520, height: 600 });
  const [isMinimized, setIsMinimized] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef({ startX: 0, startY: 0, initialPosX: 0, initialPosY: 0 });
  const windowRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setPosition({ x: Math.max(20, window.innerWidth - 860), y: 70 });
      setIsMinimized(false);
      setIsMaximized(false);
    }
  }, [isOpen]);

  const handlePointerDown = (e) => {
    if (e.target.closest('.ai-action-btn') || isMaximized) return;
    setIsDragging(true);
    dragRef.current = { startX: e.clientX, startY: e.clientY, initialPosX: position.x, initialPosY: position.y };
    const onMove = (ev) => {
      const dx = ev.clientX - dragRef.current.startX;
      const dy = ev.clientY - dragRef.current.startY;
      setPosition({
        x: Math.min(Math.max(10, dragRef.current.initialPosX + dx), window.innerWidth - 100),
        y: Math.min(Math.max(10, dragRef.current.initialPosY + dy), window.innerHeight - 50),
      });
    };
    const onUp = () => { setIsDragging(false); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  if (!isOpen) return null;

  const isStructured = review && typeof review === 'object' && review.score !== undefined;
  const isMarkdown = review && typeof review === 'string';

  const dynamicStyle = isMaximized
    ? { top: 60, left: 260, right: 340, bottom: 30, width: 'auto', height: 'auto', resize: 'none' }
    : { top: position.y, left: position.x, width: size.width, height: isMinimized ? 'auto' : size.height };

  return (
    <div ref={windowRef} className={`ai-floating-window ${isDragging ? 'is-dragging' : ''} ${isMinimized ? 'is-minimized' : ''}`} style={dynamicStyle}>
      {/* Header */}
      <div className="ai-floating-header" onPointerDown={handlePointerDown}>
        <div className="ai-floating-title-area">
          <GripHorizontal size={14} color="#8b5cf6" style={{ cursor: 'grab' }} />
          <Sparkles size={16} color="#a78bfa" />
          <span>AI Review {fileName ? `— ${fileName}` : ''}</span>
          {requester && <span className="ai-requester-badge">By {requester}</span>}
        </div>
        <div className="ai-window-actions">
          <button className="ai-action-btn" onClick={() => setIsMinimized(p => !p)} title={isMinimized ? 'Expand' : 'Minimize'}><Minus size={14} /></button>
          <button className="ai-action-btn" onClick={() => { setIsMaximized(p => !p); setIsMinimized(false); }} title={isMaximized ? 'Restore' : 'Maximize'}>
            {isMaximized ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>
          <button className="ai-action-btn close-btn" onClick={onClose} title="Close"><X size={15} /></button>
        </div>
      </div>

      {/* Content */}
      {!isMinimized && (
        <div className="ai-floating-content">
          {isLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', minHeight: 180, gap: 16 }}>
              <span className="spinner" style={{ width: 32, height: 32, color: 'var(--accent-purple)' }} />
              <div style={{ textAlign: 'center' }}>
                <p style={{ color: '#f1f5f9', fontWeight: 500, marginBottom: 4 }}>Analyzing code with Google Gemini...</p>
                {requester && <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>Requested by {requester}</p>}
              </div>
            </div>
          ) : error ? (
            <div className="alert-box alert-danger"><AlertCircle size={16} /><span>{error}</span></div>
          ) : isStructured ? (
            <StructuredReview data={review} language={language} />
          ) : isMarkdown ? (
            <div className="ai-review-body"><MarkdownFallback content={review} /></div>
          ) : (
            <div style={{ color: 'var(--text-dim)', textAlign: 'center', marginTop: 40 }}>Click "AI Review" to analyze the current file.</div>
          )}
        </div>
      )}
    </div>
  );
};

export default AIReviewModal;
