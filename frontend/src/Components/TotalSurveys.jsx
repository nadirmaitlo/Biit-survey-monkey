import React, { useState, useEffect } from "react";
import axios from "axios";
import "./TotalSurveys.css";

const TotalSurveys = () => {
  const [surveys, setSurveys] = useState([]);
  const [selectedSurvey, setSelectedSurvey] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const BASE_URL = "http://192.168.1.5:5111/api/Survey";

  const api = axios.create({
    baseURL: BASE_URL,
    headers: { "Content-Type": "application/json" },
  });

  useEffect(() => {
    fetchSurveys();
  }, []);

  const fetchSurveys = async () => {
    try {
      const response = await api.get("/getAllRecords");
      
      let data = response.data;
      
      if (data && data.data && Array.isArray(data.data)) {
        data = data.data;
      } else if (data && data.surveys && Array.isArray(data.surveys)) {
        data = data.surveys;
      } else if (!Array.isArray(data)) {
        data = [data];
      }

      const formatted = data.map((item) => ({
        id: item.SurveyId || item.surveyId || item.id,
        title: item.SurveyTitle || item.surveyTitle || item.title || "Untitled Survey",
        status: (item.Status || item.status || "pending").toLowerCase(),
        createdBy: item.CreatedBy || item.createdBy || "Unknown",
        department: item.Department || item.department || "General",
        startDate: item.StartDate || item.startDate,
        endDate: item.EndDate || item.endDate,
        fullData: item
      }));

      setSurveys(formatted);
    } catch (error) {
      if (error.response) {
        alert(`Failed to load surveys: ${error.response.data?.message || error.response.status}`);
      } else if (error.request) {
        alert("No response from server. Please check your connection.");
      } else {
        alert(`Error: ${error.message}`);
      }
    }
  };

  const handleViewDetails = (survey) => {
    setSelectedSurvey(survey);
    setShowModal(true);
  };

  const handleViewResults = (survey) => {
    setSelectedSurvey(survey);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedSurvey(null);
  };

  return (
    <div className="survey-wrapper">
      <div className="survey-container">
        <h2 className="title">Total Surveys</h2>

        {surveys.map((survey) => (
          <div key={survey.id} className="survey-card">
            <div className="survey-info">
              <h4 className="survey-title">{survey.title}</h4>
              <span className={`status ${survey.status}`}>
                {survey.status === "active" || survey.status === "approved" ? "Active" : 
                 survey.status === "pending" ? "Pending" : "Completed"}
              </span>
              <div className="survey-meta">
                <small>🆔 ID: {survey.id}</small>
                <small>👤 {survey.createdBy}</small>
              </div>
            </div>
            <div>
              {survey.status === "completed" || survey.status === "done" || survey.status === "rejected" ? (
                <button className="btn result-btn" onClick={() => handleViewResults(survey)}>
                  📊 View Results
                </button>
              ) : (
                <button className="btn detail-btn" onClick={() => handleViewDetails(survey)}>
                  👁 View Details
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {showModal && selectedSurvey && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={closeModal}>×</button>
            
            <div className="modal-header">
              <h2>{selectedSurvey.title}</h2>
              <span className={`modal-status ${selectedSurvey.status}`}>
                {selectedSurvey.status === "active" || selectedSurvey.status === "approved" ? "ACTIVE" : 
                 selectedSurvey.status === "pending" ? "PENDING" : "COMPLETED"}
              </span>
            </div>
            
            <div className="modal-body">
              <div className="info-section">
                <h3>Survey Information</h3>
                <div className="info-grid">
                  <div className="info-item">
                    <strong>Survey ID:</strong> {selectedSurvey.id}
                  </div>
                  <div className="info-item">
                    <strong>Status:</strong> {selectedSurvey.status}
                  </div>
                  <div className="info-item">
                    <strong>Created By:</strong> {selectedSurvey.createdBy}
                  </div>
                  <div className="info-item">
                    <strong>Department:</strong> {selectedSurvey.department || "N/A"}
                  </div>
                  {selectedSurvey.startDate && (
                    <div className="info-item">
                      <strong>Start Date:</strong> {new Date(selectedSurvey.startDate).toLocaleDateString()}
                    </div>
                  )}
                  {selectedSurvey.endDate && (
                    <div className="info-item">
                      <strong>End Date:</strong> {new Date(selectedSurvey.endDate).toLocaleDateString()}
                    </div>
                  )}
                </div>
              </div>

              <div className="info-section">
                <h3>Complete Survey Data</h3>
                <div className="data-card">
                  <div className="data-row">
                    <span className="data-label">Survey ID:</span>
                    <span className="data-value">{selectedSurvey.fullData.SurveyId || selectedSurvey.id}</span>
                  </div>
                  <div className="data-row">
                    <span className="data-label">Survey Title:</span>
                    <span className="data-value">{selectedSurvey.fullData.SurveyTitle || selectedSurvey.title}</span>
                  </div>
                  <div className="data-row">
                    <span className="data-label">Created By:</span>
                    <span className="data-value">{selectedSurvey.fullData.CreatedBy || selectedSurvey.createdBy}</span>
                  </div>
                  <div className="data-row">
                    <span className="data-label">Status:</span>
                    <span className="data-value status-value">{selectedSurvey.fullData.Status || selectedSurvey.status}</span>
                  </div>
                </div>
              </div>
            </div>
            
            <button className="modal-close-btn" onClick={closeModal}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TotalSurveys;