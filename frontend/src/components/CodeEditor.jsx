import React, { useRef, useEffect } from 'react';
import Editor from '@monaco-editor/react';

const mapLanguageToMonaco = (lang) => {
  const norm = (lang || '').toLowerCase();
  if (norm === 'js' || norm === 'javascript') return 'javascript';
  if (norm === 'py' || norm === 'python') return 'python';
  if (norm === 'cpp' || norm === 'c++' || norm === 'c') return 'cpp';
  if (norm === 'java') return 'java';
  if (norm === 'html') return 'html';
  if (norm === 'css') return 'css';
  if (norm === 'json') return 'json';
  if (norm === 'markdown' || norm === 'md') return 'markdown';
  return 'javascript';
};

const CodeEditor = ({
  file,
  code,
  onChange,
  onSave,
}) => {
  const editorRef = useRef(null);

  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;

    // Set editor options
    editor.updateOptions({
      fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
      fontSize: 13,
      lineHeight: 20,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      automaticLayout: true,
      tabSize: 2,
      wordWrap: 'on',
      padding: { top: 12, bottom: 12 },
    });

    // Keyboard shortcut for manual save (Ctrl+S or Cmd+S)
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      if (onSave) {
        onSave();
      }
    });
  };

  const handleCodeChange = (newVal) => {
    if (newVal !== undefined && onChange) {
      onChange(newVal);
    }
  };

  const monacoLanguage = mapLanguageToMonaco(file?.language);

  return (
    <div className="editor-surface">
      <Editor
        height="100%"
        language={monacoLanguage}
        theme="vs-dark"
        value={code || ''}
        onChange={handleCodeChange}
        onMount={handleEditorDidMount}
        loading={
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>
            <span className="spinner" style={{ marginRight: '8px' }}></span> Loading Editor...
          </div>
        }
        options={{
          selectOnLineNumbers: true,
          renderWhitespace: 'selection',
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
          smoothScrolling: true,
        }}
      />
    </div>
  );
};

export default CodeEditor;
