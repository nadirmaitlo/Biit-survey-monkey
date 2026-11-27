import React, { useState, useEffect } from "react";
import "./MySubmissions.css";

const MySubmissions = ({ userId }) => {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [selectedSurvey, setSelectedSurvey] = useState(null);

  const BASE_URL = "http://192.168.1.5:5111/api/Survey";

  const normalizeStatus = (rawStatus) => {
    const s = (rawStatus || "").toString().trim().toLowerCase();
    if (s === "accepted") return "approved";
    return s || "pending";
  };

  useEffect(() => {
    const fetchSubmissions = async () => {
      if (!userId) {
        setError("User ID is missing. Please log in again.");
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const res = await fetch(`${BASE_URL}/getUserSurveys/${userId}`);

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        }

        const data = await res.json();

        if (Array.isArray(data)) {
          const formatted = data.map((survey) => ({
            SurveyId: survey.SurveyId ?? survey.surveyId,
            SurveyTitle: survey.SurveyTitle ?? survey.surveyTitle ?? "Untitled Survey",
            Status: normalizeStatus(survey.Status ?? survey.status),
            Remarks: (survey.Remarks ?? survey.remarks ?? "").toString().trim(),
          }));
          setSubmissions(formatted);
          setError("");
        } else {
          throw new Error("API did not return an array");
        }
      } catch (err) {
        setError(err.message || "Failed to load submissions.");
        setSubmissions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchSubmissions();
  }, [userId]);

  const handleViewSurvey = (submission) => {
    setSelectedSurvey(submission);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedSurvey(null);
  };

  const filteredSubmissions = submissions.filter((submission) => {
    const matchesSearch = (submission.SurveyTitle || "")
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const normalized = normalizeStatus(submission.Status);
    const matchesFilter = activeFilter === "all" || normalized === activeFilter;
    return matchesSearch && matchesFilter;
  });

  const pendingSubmissions = filteredSubmissions.filter(
    (s) => normalizeStatus(s.Status) === "pending"
  );
  const approvedSubmissions = filteredSubmissions.filter(
    (s) => normalizeStatus(s.Status) === "approved"
  );
  const rejectedSubmissions = filteredSubmissions.filter(
    (s) => normalizeStatus(s.Status) === "rejected"
  );

  const totalCount = submissions.length;
  const pendingCount = submissions.filter(
    (s) => normalizeStatus(s.Status) === "pending"
  ).length;
  const approvedCount = submissions.filter(
    (s) => normalizeStatus(s.Status) === "approved"
  ).length;
  const rejectedCount = submissions.filter(
    (s) => normalizeStatus(s.Status) === "rejected"
  ).length;

  const showViewButton = (status) => {
    const normalized = normalizeStatus(status);
    return normalized === "pending" || normalized === "approved" || normalized === "rejected";
  };

  if (loading) {
    return (
      <div className="wrapper">
        <div className="container-box">
          <h2 className="title">My Submissions</h2>
          <p className="empty-text">Loading your submissions...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="wrapper">
        <div className="container-box">
          <h2 className="title">My Submissions</h2>
          <p
            className="empty-text"
            style={{
              color: "red",
              background: "#fee",
              padding: "10px",
              borderRadius: "8px",
            }}
          >
            ❌ {error}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="wrapper">
      <div className="container-box">
        <h2 className="title">My Submissions</h2>

        <input
          type="text"
          className="search-input"
          placeholder="Search submissions..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        <div className="filters">
          {["all", "pending", "approved", "rejected"].map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={`filter-btn ${activeFilter === filter ? "active" : ""}`}
            >
              {filter.charAt(0).toUpperCase() + filter.slice(1)}
            </button>
          ))}
        </div>

        {filteredSubmissions.length === 0 ? (
          <p className="empty-text">No submissions found.</p>
        ) : (
          <>
            {activeFilter === "all" && pendingSubmissions.length > 0 && (
              <div className="submission-section">
                <h3 className="section-title">Pending Submissions</h3>
                {pendingSubmissions.map((submission) => (
                  <SubmissionCard
                    key={submission.SurveyId}
                    submission={submission}
                    onView={handleViewSurvey}
                    showViewButton={showViewButton}
                  />
                ))}
              </div>
            )}

            {activeFilter === "all" && approvedSubmissions.length > 0 && (
              <div className="submission-section">
                <h3 className="section-title">Approved Submissions</h3>
                {approvedSubmissions.map((submission) => (
                  <SubmissionCard
                    key={submission.SurveyId}
                    submission={submission}
                    onView={handleViewSurvey}
                    showViewButton={showViewButton}
                  />
                ))}
              </div>
            )}

            {activeFilter === "all" && rejectedSubmissions.length > 0 && (
              <div className="submission-section">
                <h3 className="section-title">Rejected Submissions</h3>
                {rejectedSubmissions.map((submission) => (
                  <SubmissionCard
                    key={submission.SurveyId}
                    submission={submission}
                    onView={handleViewSurvey}
                    showViewButton={showViewButton}
                  />
                ))}
              </div>
            )}

            {activeFilter !== "all" &&
              filteredSubmissions.map((submission) => (
                <SubmissionCard
                  key={submission.SurveyId}
                  submission={submission}
                  onView={handleViewSurvey}
                  showViewButton={showViewButton}
                />
              ))}
          </>
        )}

        {/* Summary Section */}
        <div className="summary">
          <div className="summary-item total">
            <span className="summary-label">TOTAL</span>
            <span className="summary-number">{totalCount}</span>
          </div>
          <div className="summary-item pending">
            <span className="summary-label">PENDING</span>
            <span className="summary-number">{pendingCount}</span>
          </div>
          <div className="summary-item approved">
            <span className="summary-label">APPROVED</span>
            <span className="summary-number">{approvedCount}</span>
          </div>
          <div className="summary-item rejected">
            <span className="summary-label">REJECTED</span>
            <span className="summary-number">{rejectedCount}</span>
          </div>
        </div>
      </div>

      {showModal && selectedSurvey && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={closeModal}>
              ×
            </button>

            <div className="modal-header">
              <h2>Survey Details</h2>
            </div>

            <div className="survey-details">
              <div className="detail-card">
                <div className="detail-label">Survey ID</div>
                <div className="detail-value">{selectedSurvey.SurveyId}</div>
              </div>

              <div className="detail-card">
                <div className="detail-label">Survey Title</div>
                <div className="detail-value title-value">
                  {selectedSurvey.SurveyTitle}
                </div>
              </div>

              <div className="detail-card">
                <div className="detail-label">Status</div>
                <div className="detail-value">
                  <span
                    className={`status-badge-large ${normalizeStatus(
                      selectedSurvey.Status
                    )}`}
                  >
                    {normalizeStatus(selectedSurvey.Status).toUpperCase()}
                  </span>
                </div>
              </div>

              {normalizeStatus(selectedSurvey.Status) === "rejected" && (
                <div className="detail-card">
                  <div className="detail-label">Rejection Reason (Admin Remarks)</div>
                  <div
                    className="detail-value"
                    style={{ color: "#c62828", fontWeight: "500" }}
                  >
                    {selectedSurvey.Remarks || "Rejected by admin."}
                  </div>
                </div>
              )}
            </div>

            <button className="modal-view-btn" onClick={closeModal}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const SubmissionCard = ({ submission, onView, showViewButton }) => {
  const status = (submission.Status || "pending").toLowerCase();
  const reasonText = submission.Remarks || "Rejected by admin.";

  return (
    <div className={`submission-card ${status}`}>
      <div className="submission-info">
        <span className={`status ${status}`}>{status}</span>
        <h4 className="submission-title">{submission.SurveyTitle}</h4>
        <small className="submission-id">ID: {submission.SurveyId}</small>

        {status === "rejected" && (
          <p
            className="rejection-reason"
            style={{
              marginTop: "6px",
              color: "#c62828",
              fontSize: "13px",
              fontWeight: "500",
            }}
          >
            Rejection Reason: {reasonText}
          </p>
        )}
      </div>
      {showViewButton(status) && (
        <button className="view-btn" onClick={() => onView(submission)}>
          View Survey
        </button>
      )}
    </div>
  );
};

export default MySubmissions;