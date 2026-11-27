import React, { useState, useEffect } from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from "chart.js";
import "./ResultScreen.css";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const ResultScreen = ({ surveyIdProp = null, onBack }) => {
  const [selectedSurvey, setSelectedSurvey] = useState(surveyIdProp || "");
  const [surveys, setSurveys] = useState([]);
  const [propSurveyStatus, setPropSurveyStatus] = useState("");
  const [isCheckingPropStatus, setIsCheckingPropStatus] = useState(false);
  const [results, setResults] = useState([]);
  const [feedbackList, setFeedbackList] = useState([]);

  const BASE_URL = "http://192.168.1.5:5111/api/Survey";

  const isRejectedStatus = (status) =>
    (status || "").toString().trim().toLowerCase() === "rejected";

  useEffect(() => {
    fetchSurveys();
  }, []);

  useEffect(() => {
    if (surveyIdProp) {
      setSelectedSurvey(surveyIdProp);
      checkPropSurveyStatus(surveyIdProp);
    } else {
      setPropSurveyStatus("");
      setIsCheckingPropStatus(false);
    }
  }, [surveyIdProp]);

  const checkPropSurveyStatus = async (id) => {
    setIsCheckingPropStatus(true);
    try {
      const res = await fetch(`${BASE_URL}/getSurveyDetails/${id}`);
      if (res.ok) {
        const detail = await res.json();
        const st = (detail?.status ?? detail?.Status ?? "")
          .toString()
          .trim()
          .toLowerCase();
        setPropSurveyStatus(st);
      } else {
        setPropSurveyStatus("");
      }
    } catch (error) {
      console.error("Survey status check error: " + error.message);
      setPropSurveyStatus("");
    } finally {
      setIsCheckingPropStatus(false);
    }
  };

  const fetchSurveys = async () => {
    try {
      const res = await fetch(`${BASE_URL}/getAllRecords`);
      const data = await res.json();

      if (res.ok) {
        const formatted = (data || [])
          .map((item) => ({
            id: item.surveyId ?? item.SurveyId,
            title: item.surveyTitle ?? item.SurveyTitle,
            status: (item.status ?? item.Status ?? "")
              .toString()
              .trim()
              .toLowerCase(),
          }))
          .filter((s) => !isRejectedStatus(s.status));

        setSurveys(formatted);
      }
    } catch (error) {
      console.error("API Error: " + error.message);
    }
  };

  const activeSurveyObj = surveys.find(
    (s) => String(s.id) === String(selectedSurvey)
  );

  const effectiveStatus = (
    activeSurveyObj?.status ||
    (surveyIdProp ? propSurveyStatus : "") ||
    ""
  )
    .toString()
    .trim()
    .toLowerCase();

  const isSelectedRejected = isRejectedStatus(effectiveStatus);

  useEffect(() => {
    setResults([]);
    setFeedbackList([]);

    if (!selectedSurvey || selectedSurvey === "") return;
    if (surveyIdProp && isCheckingPropStatus) return;
    if (isSelectedRejected) return;

    fetchResults(selectedSurvey);
    fetchFeedback(selectedSurvey);
  }, [selectedSurvey, surveyIdProp, isCheckingPropStatus, isSelectedRejected]);

  const fetchResults = async (id) => {
    if (!id || id === "") return;
    try {
      const res = await fetch(`${BASE_URL}/getSurveyResults/${id}`);
      const data = await res.json();

      if (res.ok) {
        setResults(data);
      }
    } catch (error) {
      console.error("Result API Error: " + error.message);
    }
  };

  const fetchFeedback = async (id) => {
    if (!id || id === "") return;
    try {
      const res = await fetch(`${BASE_URL}/getSurveyFeedback/${id}`);
      const data = await res.json();

      if (res.ok) {
        setFeedbackList(data);
      }
    } catch (error) {
      console.error("Feedback API Error: " + error.message);
    }
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: function (context) {
            const item = context.raw;
            return ` Responses: ${context.parsed.y} (${item.percentage || 0}%)`;
          },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { display: false },
        ticks: { precision: 0 },
      },
      x: {
        grid: { display: false },
      },
    },
  };

  return (
    <div className="result-container">
      <div className="result-card">
        {onBack && (
          <button
            className="back-button"
            onClick={onBack}
            style={{
              marginBottom: "15px",
              padding: "8px 15px",
              cursor: "pointer",
            }}
          >
            ← Back
          </button>
        )}

        <h2 className="title">📊 Survey Results & Analysis</h2>

        {!surveyIdProp && (
          <select
            className="survey-select"
            value={selectedSurvey}
            onChange={(e) => setSelectedSurvey(e.target.value)}
          >
            <option value="">-- Select Survey to View Analysis --</option>
            {surveys.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        )}

        {selectedSurvey ? (
          surveyIdProp && isCheckingPropStatus ? (
            <p className="empty-text">Checking survey status...</p>
          ) : isSelectedRejected ? (
            <p className="empty-text">
              Results are not available for rejected surveys.
            </p>
          ) : (
            <>
              {results.length === 0 ? (
                <p className="empty-text">
                  No responses submitted for this survey yet.
                </p>
              ) : (
                results.map((q, index) => {
                  const chartData = {
                    labels: q.data.map((item) => item.label),
                    datasets: [
                      {
                        label: "Responses",
                        data: q.data.map((item) => ({
                          x: item.label,
                          y: item.value,
                          percentage: item.percentage,
                        })),
                        backgroundColor: "#1b5e20",
                        borderRadius: 6,
                        barThickness: 40,
                      },
                    ],
                  };

                  return (
                    <div
                      key={index}
                      className="question-card"
                      style={{
                        background: "#fff",
                        padding: "20px",
                        borderRadius: "12px",
                        marginBottom: "20px",
                        boxShadow: "0 4px 10px rgba(0,0,0,0.05)",
                      }}
                    >
                      <h4
                        className="question-title"
                        style={{
                          fontSize: "16px",
                          marginBottom: "15px",
                          color: "#333",
                        }}
                      >
                        Q{index + 1}: {q.question}
                      </h4>

                      <div
                        style={{
                          width: "100%",
                          maxWidth: "450px",
                          margin: "0 auto",
                        }}
                      >
                        <Bar data={chartData} options={chartOptions} />
                      </div>

                      <div
                        style={{
                          marginTop: "15px",
                          padding: "10px",
                          background: "#f9f9f9",
                          borderRadius: "8px",
                        }}
                      >
                        <small style={{ fontWeight: "bold", color: "#555" }}>
                          Option Breakdown:
                        </small>
                        <ul
                          style={{
                            margin: "5px 0 0 20px",
                            padding: 0,
                            fontSize: "13px",
                            color: "#444",
                          }}
                        >
                          {q.data.map((opt, optIdx) => (
                            <li key={optIdx}>
                              <strong>{opt.label}:</strong> {opt.value} votes (
                              {opt.percentage}%)
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div
                        style={{
                          textAlign: "center",
                          marginTop: "15px",
                          borderTop: "1px solid #eee",
                          paddingTop: "10px",
                        }}
                      >
                        <small
                          style={{
                            color: "#777",
                            textTransform: "uppercase",
                            fontSize: "11px",
                          }}
                        >
                          Total People Responded
                        </small>
                        <div
                          style={{
                            fontSize: "16px",
                            fontWeight: "bold",
                            color: "#1b5e20",
                          }}
                        >
                          {q.totalResponses}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {feedbackList.length > 0 && (
                <div
                  className="feedback-section"
                  style={{
                    marginTop: "20px",
                    background: "#fff",
                    padding: "20px",
                    borderRadius: "12px",
                    boxShadow: "0 4px 10px rgba(0,0,0,0.05)",
                  }}
                >
                  <h3
                    style={{
                      fontSize: "16px",
                      marginBottom: "15px",
                      color: "#333",
                    }}
                  >
                    💬 Student Feedbacks & Reviews
                  </h3>
                  {feedbackList.map((fb, idx) => (
                    <div
                      key={idx}
                      style={{
                        borderBottom: "1px solid #eee",
                        padding: "10px 0",
                      }}
                    >
                      <strong>{fb.User_name || fb.user_name}:</strong>{" "}
                      <span style={{ color: "#555" }}>{fb.result}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )
        ) : (
          <p className="empty-text">Please select a survey from the dropdown</p>
        )}
      </div>
    </div>
  );
};

export default ResultScreen;