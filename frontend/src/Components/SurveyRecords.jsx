import React, { useState, useEffect } from "react";
import "./SurveyRecords.css";
import DepartmentComparison from "./DepartmentComparison";
import SurveyComparison from "./SurveyComparison";

const SurveyRecords = ({ onNavigate, setSelectedSurveyId }) => {
  const BASE_URL = "http://192.168.1.5:5111/api/Survey";

  const [surveys, setSurveys] = useState([]);
  const [filteredSurveys, setFilteredSurveys] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // 🔹 Sub-Tab Navigation State ('records', 'departmentComparison', 'surveyComparison')
  const [activeSubTab, setActiveSubTab] = useState("records");

  const isRejectedStatus = (status) =>
    (status || "").toString().trim().toLowerCase() === "rejected";

  // ✅ FETCH RECORDS FROM C# API (Exclude rejected surveys)
  useEffect(() => {
    fetchRecords();
  }, []);

  const fetchRecords = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${BASE_URL}/getAllRecords`);
      const data = await res.json();

      if (res.ok) {
        const formattedData = Array.isArray(data)
          ? data
              .map((item) => ({
                surveyId: item.surveyId ?? item.SurveyId,
                surveyTitle:
                  item.surveyTitle ?? item.SurveyTitle ?? "Untitled Survey",
                createdBy: item.createdBy ?? item.CreatedBy ?? "Unknown",
                status: item.status ?? item.Status ?? "Pending",
              }))
              .filter((survey) => !isRejectedStatus(survey.status))
          : [];

        setSurveys(formattedData);
        setFilteredSurveys(formattedData);
      } else {
        setError(data?.error || "Failed to load survey records.");
      }
    } catch (err) {
      console.error("API Error:", err);
      setError("Network error. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };

  // Search filter
  useEffect(() => {
    const baseList = surveys.filter((s) => !isRejectedStatus(s.status));

    if (!searchQuery.trim()) {
      setFilteredSurveys(baseList);
      return;
    }

    const lowerQuery = searchQuery.toLowerCase();
    const filtered = baseList.filter(
      (survey) =>
        survey.surveyTitle.toLowerCase().includes(lowerQuery) ||
        survey.createdBy.toLowerCase().includes(lowerQuery) ||
        survey.status.toLowerCase().includes(lowerQuery)
    );

    setFilteredSurveys(filtered);
  }, [searchQuery, surveys]);

  // ✅ Redirect to ResultScreen with Survey ID (Block if rejected)
  const handleViewResult = (survey) => {
    if (!survey || isRejectedStatus(survey.status)) return;

    if (setSelectedSurveyId) {
      setSelectedSurveyId(survey.surveyId);
    }
    if (onNavigate) {
      onNavigate("resultScreen");
    }
  };

  return (
    <div className="records-wrapper">
      <div className="records-container">
        <h1>Survey Management & Analytics</h1>

        {/* 🔹 Compact / Smaller Sub-Navbar */}
        <div
          className="comparison-navbar"
          style={{
            display: "flex",
            gap: "8px",
            marginBottom: "15px",
            borderBottom: "1px solid #ddd",
            paddingBottom: "8px",
            flexWrap: "wrap",
          }}
        >
          <button
            onClick={() => setActiveSubTab("records")}
            style={{
              padding: "5px 12px",
              fontSize: "13px",
              background: activeSubTab === "records" ? "#1b5e20" : "#f0f0f0",
              color: activeSubTab === "records" ? "#fff" : "#333",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontWeight: "600",
              transition: "0.2s",
            }}
          >
            📋 Records
          </button>

          <button
            onClick={() => setActiveSubTab("departmentComparison")}
            style={{
              padding: "5px 12px",
              fontSize: "13px",
              background:
                activeSubTab === "departmentComparison" ? "#1b5e20" : "#f0f0f0",
              color: activeSubTab === "departmentComparison" ? "#fff" : "#333",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontWeight: "600",
              transition: "0.2s",
            }}
          >
            🏛️ Dept Compare
          </button>

          <button
            onClick={() => setActiveSubTab("surveyComparison")}
            style={{
              padding: "5px 12px",
              fontSize: "13px",
              background:
                activeSubTab === "surveyComparison" ? "#1b5e20" : "#f0f0f0",
              color: activeSubTab === "surveyComparison" ? "#fff" : "#333",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontWeight: "600",
              transition: "0.2s",
            }}
          >
            ⚖️ Survey Compare
          </button>
        </div>

        {/* 🔹 Conditional Rendering Based on Active Sub-Tab */}
        {activeSubTab === "departmentComparison" ? (
          <DepartmentComparison onBack={() => setActiveSubTab("records")} />
        ) : activeSubTab === "surveyComparison" ? (
          <SurveyComparison onBack={() => setActiveSubTab("records")} />
        ) : (
          <>
            <div className="search-container">
              <input
                type="text"
                className="search-input"
                placeholder="Search surveys by title, creator, status..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {loading ? (
              <div
                className="loading-container"
                style={{ textAlign: "center", padding: "20px" }}
              >
                <p>Loading records...</p>
              </div>
            ) : error ? (
              <div
                className="error-container"
                style={{ textAlign: "center", padding: "20px", color: "red" }}
              >
                <p>❌ {error}</p>
                <button
                  onClick={fetchRecords}
                  style={{
                    marginTop: "10px",
                    padding: "6px 12px",
                    cursor: "pointer",
                  }}
                >
                  Retry
                </button>
              </div>
            ) : (
              <div className="surveys-list">
                {filteredSurveys.length === 0 ? (
                  <div className="empty-state">No surveys found.</div>
                ) : (
                  filteredSurveys.map((survey) => (
                    <div key={survey.surveyId} className="survey-card">
                      <h3>{survey.surveyTitle}</h3>

                      <p>👤 Created By: {survey.createdBy}</p>
                      <p>
                        📌 Status:{" "}
                        <span
                          style={{
                            fontWeight: "600",
                            color:
                              survey.status.toLowerCase() === "active" ||
                              survey.status.toLowerCase() === "approved"
                                ? "#2e7d32"
                                : "#f9a825",
                          }}
                        >
                          {survey.status}
                        </span>
                      </p>

                      <button
                        onClick={() => handleViewResult(survey)}
                        style={{
                          background: "#1b5e20",
                          color: "white",
                          border: "none",
                          padding: "8px 15px",
                          borderRadius: "6px",
                          cursor: "pointer",
                          marginTop: "10px",
                        }}
                      >
                        View Result & Feedback
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default SurveyRecords;