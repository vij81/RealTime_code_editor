import React, { useState } from 'react';
import { Play, Terminal, Clock, CornerDownLeft, Sparkles, CheckCircle2, AlertTriangle } from 'lucide-react';

const TerminalPanel = ({
  onRunCode,
  isRunning,
  output,
  stdin,
  setStdin,
  executionStats,
  onOpenAIReview,
}) => {
  const [activeTab, setActiveTab] = useState('output'); // 'output' | 'stdin'

  return (
    <div className="terminal-panel">
      <div className="terminal-header">
        <div className="terminal-tabs">
          <button
            className={`terminal-tab-btn ${activeTab === 'output' ? 'active' : ''}`}
            onClick={() => setActiveTab('output')}
          >
            <Terminal size={14} />
            <span>Output</span>
            {output?.status && (
              <span className={`badge ${output.status === 'success' ? 'badge-green' : 'badge-blue'}`} style={{ fontSize: '10px', padding: '1px 5px' }}>
                {output.status}
              </span>
            )}
          </button>

          <button
            className={`terminal-tab-btn ${activeTab === 'stdin' ? 'active' : ''}`}
            onClick={() => setActiveTab('stdin')}
          >
            <CornerDownLeft size={14} />
            <span>Custom Input (stdin)</span>
            {stdin.trim().length > 0 && (
              <span className="badge badge-blue" style={{ fontSize: '10px', padding: '1px 5px' }}>
                active
              </span>
            )}
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {executionStats && (
            <div className="meta-item" style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
              <Clock size={12} />
              <span>{executionStats.time}ms</span>
            </div>
          )}

          <button
            className="btn btn-purple btn-sm"
            onClick={onOpenAIReview}
            title="Get AI Code Review (Local)"
          >
            <Sparkles size={13} />
            <span>AI Review</span>
          </button>

          <button
            className="btn btn-primary btn-sm"
            onClick={onRunCode}
            disabled={isRunning}
          >
            {isRunning ? (
              <>
                <span className="spinner" style={{ width: '12px', height: '12px' }}></span>
                <span>Running...</span>
              </>
            ) : (
              <>
                <Play size={13} fill="currentColor" />
                <span>Run Code</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="terminal-body">
        {activeTab === 'stdin' ? (
          <textarea
            className="terminal-stdin-textarea"
            placeholder="Type custom standard input (stdin) for your program here..."
            value={stdin}
            onChange={(e) => setStdin(e.target.value)}
          />
        ) : (
          <div className="terminal-output-container">
            {isRunning ? (
              <div style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="spinner"></span> Executing program...
              </div>
            ) : output ? (
              <>
                {output.stdout && (
                  <pre className="terminal-output-text">{output.stdout}</pre>
                )}
                {output.stderr && (
                  <pre className="terminal-output-text error">{output.stderr}</pre>
                )}
                {!output.stdout && !output.stderr && (
                  <span style={{ color: 'var(--text-dim)' }}>[Process exited with no output]</span>
                )}
              </>
            ) : (
              <span style={{ color: 'var(--text-dim)' }}>
                Click "Run Code" to compile and execute this file. Output will appear here.
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default TerminalPanel;
