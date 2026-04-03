import React, { useEffect, useState } from "react";
import API from "../services/api";
import "../styles/admin-interview-results.css";

export default function AdminInterviewResults() {
  const [communicationResults, setCommunicationResults] = useState([]);
  const [mockResults, setMockResults] = useState([]);

  const loadData = async () => {
    try {
      const [commRes, mockRes] = await Promise.all([
        API.get("/communication/admin/results"),
        API.get("/mock-interviews/admin/results"),
      ]);

      setCommunicationResults(commRes.data?.data || []);
      setMockResults(mockRes.data?.data || []);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="adminInterviewResultsPage">
      <div className="adminHero glass">
        <div>
          <p className="heroEyebrow">Admin • Reviews</p>
          <h1>Review communication and mock interview performance</h1>
        </div>
      </div>

      <div className="glass panel">
        <h2>Communication Results</h2>

        <div className="historyTableWrap">
          <table className="premiumTable">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Topic</th>
                <th>Overall</th>
                <th>Confidence</th>
                <th>Clarity</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {communicationResults.length ? (
                communicationResults.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td>{item.email}</td>
                    <td>{item.topic}</td>
                    <td>{item.overall_score}</td>
                    <td>{item.confidence_score}</td>
                    <td>{item.clarity_score}</td>
                    <td>{new Date(item.attempt_date).toLocaleString()}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7">No communication attempts found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="glass panel">
        <h2>Mock Interview Results</h2>

        <div className="historyTableWrap">
          <table className="premiumTable">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Mode</th>
                <th>Overall</th>
                <th>Communication</th>
                <th>Technical</th>
                <th>Completed</th>
              </tr>
            </thead>
            <tbody>
              {mockResults.length ? (
                mockResults.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td>{item.email}</td>
                    <td>{item.mode}</td>
                    <td>{item.overall_score}</td>
                    <td>{item.communication_score}</td>
                    <td>{item.technical_score}</td>
                    <td>
                      {item.completed_at
                        ? new Date(item.completed_at).toLocaleString()
                        : "In Progress"}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7">No mock interview attempts found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}