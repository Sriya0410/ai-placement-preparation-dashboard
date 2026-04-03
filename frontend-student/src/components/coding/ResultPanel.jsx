import React from "react";

export default function ResultPanel({ runResult, submitResult }) {
  return (
    <div className="bottomPanel">
      <h3>Result</h3>

      {runResult && (
        <div className="resultBlock">
          <h4>Run Result</h4>
          <div><strong>Verdict:</strong> {runResult.verdict}</div>

          {runResult.type === "custom" ? (
            <>
              <div><strong>Output:</strong></div>
              <pre>{runResult.stdout}</pre>
              {runResult.stderr ? (
                <>
                  <div><strong>Error:</strong></div>
                  <pre>{runResult.stderr}</pre>
                </>
              ) : null}
            </>
          ) : (
            runResult.results?.map((item, index) => (
              <div key={index} className="caseBox">
                <div><strong>Case:</strong> {index + 1}</div>
                <div><strong>Verdict:</strong> {item.verdict}</div>
                <div><strong>Input:</strong></div>
                <pre>{item.input_data}</pre>
                <div><strong>Expected Output:</strong></div>
                <pre>{item.expected_output}</pre>
                <div><strong>Your Output:</strong></div>
                <pre>{item.actual_output}</pre>
                {item.stderr ? (
                  <>
                    <div><strong>Error:</strong></div>
                    <pre>{item.stderr}</pre>
                  </>
                ) : null}
              </div>
            ))
          )}
        </div>
      )}

      {submitResult && (
        <div className="resultBlock">
          <h4>Submit Result</h4>
          <div><strong>Verdict:</strong> {submitResult.verdict}</div>
          <div><strong>Passed:</strong> {submitResult.passed_count} / {submitResult.total_count}</div>
          {submitResult.stderr ? (
            <>
              <div><strong>Error:</strong></div>
              <pre>{submitResult.stderr}</pre>
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}