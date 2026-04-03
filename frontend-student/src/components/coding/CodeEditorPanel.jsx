import React from "react";

export default function CodeEditorPanel({
  language,
  setLanguage,
  code,
  setCode,
  onRun,
  onSubmit,
  runLoading,
  submitLoading
}) {
  return (
    <div className="editorPanel">
      <div className="toolbar">
        <select value={language} onChange={(e) => setLanguage(e.target.value)}>
          <option value="python">Python</option>
          <option value="c">C</option>
          <option value="cpp">C++</option>
          <option value="java">Java</option>
        </select>

        <div className="toolbarBtns">
          <button onClick={onRun} disabled={runLoading || submitLoading}>
            {runLoading ? "Running..." : "Run Code"}
          </button>
          <button onClick={onSubmit} disabled={runLoading || submitLoading}>
            {submitLoading ? "Submitting..." : "Submit"}
          </button>
        </div>
      </div>

      <textarea
        className="codeEditor"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        spellCheck={false}
      />
    </div>
  );
}