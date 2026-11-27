import React, { useState, useEffect } from "react";
import axios from "axios";
import "./PendingApprovals.css";

const PendingApprovals = () => {
  const [surveys, setSurveys] = useState([]);
  const [activeTab, setActiveTab] = useState("pending");
  const [searchTerm, setSearchTerm] = useState("");

  // Preview Modal States
  const [previewSurvey, setPreviewSurvey] = useState(null);
  const [previewDetails, setPreviewDetails] = useState(null);
  const [previewQuestions, setPreviewQuestions] = useState([]);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState("");

  // Reject Remarks Modal States
  const [rejectTargetSurvey, setRejectTargetSurvey] = useState(null);
  const [rejectRemarks, setRejectRemarks] = useState("");
  const [isSubmittingReject, setIsSubmittingReject] = useState(false);

  const BASE_URL = "http://192.168.1.5:5111/api/Survey";

  const api = axios.create({
    baseURL: BASE_URL,
    headers: { "Content-Type": "application/json" },
  });

  useEffect(() => {
    fetchSurveys(activeTab);
  }, [activeTab]);

  const fetchSurveys = async (status) => {
    try {
      const response = await api.get(`/getByStatus?status=${status}`);
      const data = response.data || [];

      const formatted = data.map((item) => ({
        id: item.surveyId,
        title: item.surveyTitle,
        studentName: item.createdBy,
        department: item.department,
        status: status,
        remarks: item.remarks || item.Remarks || "",
      }));

      setSurveys(formatted);
    } catch (error) {
      if (error.response) {
        alert(`Failed to load surveys: ${error.response.data?.message || error.response.status}`);
      } else if (error.request) {
        alert("No response from server. Please check your connection.");
      } else {
        alert(`API Error: ${error.message}`);
      }
    }
  };

  const handlePreview = async (survey) => {
    setPreviewSurvey(survey);
    setPreviewDetails(null);
    setPreviewQuestions([]);
    setPreviewError("");
    setIsPreviewLoading(true);

    try {
      const [qRes, dRes] = await Promise.allSettled([
        api.get(`/getSurveyQuestions/${survey.id}`),
        api.get(`/getSurveyDetails/${survey.id}`),
      ]);

      if (qRes.status === "fulfilled") {
        const qData = qRes.value.data;
        const list = qData?.Questions || qData?.questions || [];
        setPreviewQuestions(list);
      } else {
        setPreviewError("Could not load survey questions.");
      }

      if (dRes.status === "fulfilled" && dRes.value.data) {
        setPreviewDetails(dRes.value.data);
      }
    } catch (err) {
      setPreviewError("Error loading survey preview.");
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const closePreview = () => {
    setPreviewSurvey(null);
    setPreviewDetails(null);
    setPreviewQuestions([]);
    setPreviewError("");
  };

  const openRejectModal = (survey) => {
    setRejectTargetSurvey(survey);
    setRejectRemarks(survey.remarks || "");
  };

  const closeRejectModal = () => {
    setRejectTargetSurvey(null);
    setRejectRemarks("");
    setIsSubmittingReject(false);
  };

  const updateSurveyStatus = async (id, newStatus, remarks = null) => {
    try {
      const payload = {
        surveyId: id,
        status: newStatus,
      };
      if (newStatus === "rejected") {
        payload.remarks = remarks;
      }

      const response = await api.post("/updateStatus", payload);

      if (response.status === 200 || response.status === 204) {
        if (previewSurvey && previewSurvey.id === id) {
          closePreview();
        }
        if (newStatus === "rejected") {
          closeRejectModal();
        }
        fetchSurveys(activeTab);
      } else {
        alert(response.data?.message || "Status update failed");
      }
    } catch (error) {
      if (error.response) {
        alert(error.response.data?.message || `Server error: ${error.response.status}`);
      } else if (error.request) {
        alert("Network Error: Cannot reach server");
      } else {
        alert(`Error: ${error.message}`);
      }
    }
  };

  const confirmRejectWithRemarks = async (e) => {
    e.preventDefault();
    if (!rejectTargetSurvey) return;

    const trimmedRemarks = rejectRemarks.trim();
    if (!trimmedRemarks) {
      alert("Please enter remarks before rejecting the survey.");
      return;
    }

    setIsSubmittingReject(true);
    await updateSurveyStatus(rejectTargetSurvey.id, "rejected", trimmedRemarks);
    setIsSubmittingReject(false);
  };

  const filteredSurveys = surveys.filter((s) => {
    return (
      s.status === activeTab &&
      (s.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.studentName.toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.department.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  });

  const handleApprove = (id) => {
    updateSurveyStatus(id, "approved");
  };

  const handleRejectClick = (survey) => {
    openRejectModal(survey);
  };

  return (
    <div className="wrapper">
      <div className="container-box">
        <h2 className="title">Pending Approvals</h2>

        <input
          type="text"
          className="search-input"
          placeholder="Search..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        <div className="tabs">
          {["pending", "approved", "rejected"].map((tab) => (
            <button
              key={tab}
              className={`tab-btn ${activeTab === tab ? "active" : ""}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        {filteredSurveys.map((survey) => (
          <div key={survey.id} className="card">
            <span className={`status ${survey.status}`}>{survey.status}</span>

            <h4 className="card-title">{survey.title}</h4>

            <p className="meta">
              {survey.studentName} • {survey.department}
            </p>

            {survey.status === "rejected" && survey.remarks && (
              <p
                style={{
                  fontSize: "12px",
                  color: "#b91c1c",
                  background: "#fef2f2",
                  padding: "6px 10px",
                  borderRadius: "8px",
                  marginTop: "6px",
                }}
              >
                <strong>Remarks:</strong> {survey.remarks}
              </p>
            )}

            <div className="actions">
              <button
                type="button"
                className="preview-btn"
                onClick={() => handlePreview(survey)}
              >
                Preview
              </button>

              {activeTab === "pending" && (
                <>
                  <button
                    type="button"
                    className="approve-btn"
                    onClick={() => handleApprove(survey.id)}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="reject-btn"
                    onClick={() => handleRejectClick(survey)}
                  >
                    Reject
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Reject Remarks Modal */}
      {rejectTargetSurvey && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.55)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: "16px",
            zIndex: 1100,
          }}
        >
          <div
            style={{
              backgroundColor: "#fff",
              borderRadius: "12px",
              maxWidth: "420px",
              width: "100%",
              padding: "20px",
              boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid #eee",
                paddingBottom: "10px",
                marginBottom: "12px",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "16px" }}>Reject Survey Remarks</h3>
              <button
                type="button"
                onClick={closeRejectModal}
                disabled={isSubmittingReject}
                style={{
                  background: "transparent",
                  border: "none",
                  fontSize: "18px",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>

            <p style={{ margin: "0 0 10px 0", fontSize: "13px", color: "#444" }}>
              <strong>Survey:</strong> {rejectTargetSurvey.title}
            </p>

            <form onSubmit={confirmRejectWithRemarks}>
              <label
                htmlFor="reject-remarks-input"
                style={{
                  display: "block",
                  fontSize: "13px",
                  fontWeight: "600",
                  marginBottom: "6px",
                }}
              >
                Remarks (Required)
              </label>
              <textarea
                id="reject-remarks-input"
                rows={3}
                value={rejectRemarks}
                onChange={(e) => setRejectRemarks(e.target.value)}
                placeholder="Write reason / remarks for rejecting this survey..."
                disabled={isSubmittingReject}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  resize: "vertical",
                }}
              />

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                  marginTop: "14px",
                }}
              >
                <button
                  type="button"
                  className="tab-btn"
                  onClick={closeRejectModal}
                  disabled={isSubmittingReject}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="reject-btn"
                  disabled={isSubmittingReject}
                >
                  {isSubmittingReject ? "Rejecting..." : "Confirm Reject"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewSurvey && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.55)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: "16px",
            zIndex: 1000,
          }}
        >
          <div
            style={{
              backgroundColor: "#fff",
              borderRadius: "10px",
              maxWidth: "600px",
              width: "100%",
              maxHeight: "85vh",
              overflowY: "auto",
              padding: "20px",
              boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid #eee",
                paddingBottom: "10px",
                marginBottom: "14px",
              }}
            >
              <h3 style={{ margin: 0 }}>Survey Preview</h3>
              <button
                type="button"
                onClick={closePreview}
                style={{
                  background: "transparent",
                  border: "none",
                  fontSize: "18px",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>

            <p style={{ margin: "4px 0" }}>
              <strong>Title:</strong> {previewSurvey.title}
            </p>
            <p style={{ margin: "4px 0" }}>
              <strong>Created By:</strong> {previewSurvey.studentName} •{" "}
              <strong>Dept:</strong> {previewSurvey.department}
            </p>

            {previewDetails && (
              <div
                style={{
                  background: "#f8f9fa",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  marginTop: "10px",
                  fontSize: "13px",
                }}
              >
                <div>
                  <strong>Target Type:</strong>{" "}
                  {previewDetails.targetUserType || previewDetails.Target_UserType || "All"}
                </div>
                <div>
                  <strong>Target Dept:</strong>{" "}
                  {previewDetails.targetDept || previewDetails.Target_Dept || "All"}
                </div>
                <div>
                  <strong>Semesters:</strong>{" "}
                  {previewDetails.targetDisciplines || previewDetails.Target_Disciplines || "All"}
                </div>
                <div>
                  <strong>Gender:</strong>{" "}
                  {previewDetails.targetGender || previewDetails.Target_Gender || "All"} |{" "}
                  <strong>Section:</strong>{" "}
                  {previewDetails.section || previewDetails.Section || "All"}
                </div>
                <div>
                  <strong>CGPA:</strong>{" "}
                  {previewDetails.cgpa ?? previewDetails.CGPA ?? "N/A"}
                  {(previewDetails.marks ?? previewDetails.Marks) != null && (
                    <>
                      {" "}
                      | <strong>1st Sem Marks:</strong>{" "}
                      {previewDetails.marks ?? previewDetails.Marks}
                    </>
                  )}
                </div>
              </div>
            )}

            <div style={{ marginTop: "16px" }}>
              <h4 style={{ marginBottom: "8px" }}>Questions</h4>

              {isPreviewLoading && <p>Loading preview...</p>}
              {previewError && <p style={{ color: "#e53e3e" }}>{previewError}</p>}

              {!isPreviewLoading && previewQuestions.length === 0 && !previewError && (
                <p style={{ color: "#666" }}>No questions found for this survey.</p>
              )}

              {previewQuestions.map((q, idx) => {
                const qText = q.Text || q.text || "";
                const qType = q.Type || q.type || "MCQs";
                const opts = q.Options || q.options || [];

                return (
                  <div
                    key={q.Id || q.id || idx}
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: "8px",
                      padding: "10px 12px",
                      marginBottom: "10px",
                    }}
                  >
                    <div style={{ fontWeight: "600", marginBottom: "6px" }}>
                      {idx + 1}. {qText}{" "}
                      <span style={{ fontSize: "12px", color: "#555" }}>({qType})</span>
                    </div>
                    <ul style={{ margin: "4px 0 0 18px", padding: 0 }}>
                      {opts.map((opt, oIdx) => (
                        <li key={oIdx} style={{ fontSize: "13px", marginBottom: "2px" }}>
                          {opt}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                marginTop: "16px",
                borderTop: "1px solid #eee",
                paddingTop: "12px",
              }}
            >
              {previewSurvey.status === "pending" && (
                <>
                  <button
                    type="button"
                    className="approve-btn"
                    onClick={() => handleApprove(previewSurvey.id)}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="reject-btn"
                    onClick={() => handleRejectClick(previewSurvey)}
                  >
                    Reject
                  </button>
                </>
              )}
              <button
                type="button"
                className="tab-btn"
                onClick={closePreview}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PendingApprovals;