import React, { useState } from "react";

export default function TestCaseTabs({
  sampleCases,
  customInput,
  setCustomInput,
  runOutput,
}) {
  const [tab, setTab] = useState("testcase");

  return (
    <div className="lc-panel">
      <div className="lc-tabs">
        <button
          className={tab === "testcase" ? "active" : ""}
          onClick={() => setTab("testcase")}
          type="button"
        >
          Testcase
        </button>
        <button
          className={tab === "result" ? "active" : ""}
          onClick={() => setTab("result")}
          type="button"
        >
          Result
        </button>
      </div>

      {tab === "testcase" ? (
        <div className="lc-tab-content">
          <h4>Custom Input</h4>
          <textarea
            className="customInputBox"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Optional: enter custom input"
          />

          <h4>Sample Test Cases</h4>
          {sampleCases?.length ? (
            sampleCases.map((item, index) => (
              <div className="testCaseCard" key={item.id || index}>
                <p><strong>Sample {index + 1}</strong></p>
                <p><strong>Input</strong></p>
                <pre>{item.input_data}</pre>
                <p><strong>Expected Output</strong></p>
                <pre>{item.expected_output}</pre>
              </div>
            ))
          ) : (
            <p>No sample test cases available.</p>
          )}
        </div>
      ) : (
        <div className="lc-tab-content">
          <pre className="runResultBox">{runOutput}</pre>
        </div>
      )}
    </div>
  );
}