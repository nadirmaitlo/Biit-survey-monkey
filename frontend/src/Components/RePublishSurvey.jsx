import React, { useState, useEffect } from "react";
import axios from "axios";
import SelectPopulation from "./SelectPopulation";
import AlertNotificationSettings from "./AlertNotificationSettings";
import SurveyPreview from "./SurveyPreview";
import "./CreateSurvey.css";

const API_BASE_URL = "http://192.168.1.5:5111/api";
const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

const RePublishSurvey = ({ onNavigate, userId }) => {
  const [oldSurveys, setOldSurveys] = useState([]);
  const [selectedSurvey, setSelectedSurvey] = useState(null);
  const [targetYear, setTargetYear] = useState("2026");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [editableQuestions, setEditableQuestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Alert & Preview States
  const [alertSettings, setAlertSettings] = useState({
    enabled: true,
    alertDate: "2026-10-24",
    alertTime: "09:00",
    previewMessage: "Survey will start soon!",
  });

  // Target Population State
  const [targetPopulation, setTargetPopulation] = useState({
    surveyType: "targeted-student",
    targetUserType: "Targeted Student",
    targetDept: "Bsse",
    targetDisciplines: "1,2,3,4,5,6,7,8",
    targetGender: "All",
    Section: "All",
    CGPA: 4.0,
    Marks: null,
  });

  const [showPopulationSelector, setShowPopulationSelector] = useState(false);
  const [showAlertSettings, setShowAlertSettings] = useState(false);
  const [showLivePreview, setShowLivePreview] = useState(false);

  useEffect(() => {
    fetchPastSurveys();
  }, []);

  const fetchPastSurveys = async () => {
    try {
      const res = await axiosInstance.get("/Survey/history");
      setOldSurveys(res.data || []);
    } catch (err) {
      console.error("Error fetching past surveys, loading default demo data", err);
      setOldSurveys([
        {
          id: 101,
          title: "University Evaluation Survey (2023)",
          status: "Expired",
          endDate: "2023-12-31T23:59:59",
          year: 2023,
          questions: [
            {
              id: 1,
              text: "How satisfied are you with facilities?",
              type: "MCQs",
              options: ["Very Satisfied", "Satisfied", "Neutral", "Poor"],
            },
          ],
          targetUserType: "Targeted Student",
          targetDept: "Bsse",
          targetDisciplines: "1,2,3,4,5,6,7,8",
          targetGender: "All",
          section: "A",
          cgpa: 4.0,
          marks: 1100,
        },
      ]);
    }
  };

  const isSurveyCompletedOrExpired = (survey) => {
    const status = (survey.status || survey.Status || "").toString().trim().toLowerCase();
    if (status === "expired" || status === "completed" || status === "closed") {
      return true;
    }

    const rawEndDate = survey.endDate || survey.End_date || survey.end_date;
    if (rawEndDate) {
      const parsedEnd = new Date(rawEndDate);
      if (!Number.isNaN(parsedEnd.getTime())) {
        return parsedEnd < new Date();
      }
    }

    return false;
  };

  const mapUserTypeToSurveyType = (userType) => {
    if (!userType) return "targeted-student";
    const lower = userType.toLowerCase();
    if (lower.includes("faculty") || lower.includes("teacher")) return "faculty-teachers";
    if (lower.includes("admin")) return "administration";
    if (lower.includes("institute") || lower.includes("entire")) return "entire-institute";
    return "targeted-student";
  };

  const handleSurveySelect = async (surveyId) => {
    if (!surveyId) {
      setSelectedSurvey(null);
      setEditableQuestions([]);
      return;
    }

    let survey = oldSurveys.find(
      (s) => (s.id || s.surveyId || s.SurveyId) === parseInt(surveyId)
    );

    if (survey) {
      try {
        const detailRes = await axiosInstance.get(`/Survey/getSurveyDetails/${surveyId}`);
        if (detailRes.data) {
          survey = { ...survey, ...detailRes.data };
        }
      } catch (err) {
        console.warn("Using history survey data directly:", err);
      }
    }

    setSelectedSurvey(survey);

    if (survey) {
      const rawQuestions = survey.questions || survey.Questions || [];
      const normalizedQuestions = rawQuestions.map((q, idx) => ({
        id: q.id || q.questionId || q.QuestionId || Date.now() + idx,
        text: q.text || q.Text || q.questionText || q.QuestionText || "",
        type: q.type || q.Type || "MCQs",
        options: q.options || q.Options || ["", "", "", ""],
      }));
      setEditableQuestions(JSON.parse(JSON.stringify(normalizedQuestions)));

      const dbUserType =
        survey.targetUserType || survey.TargetUserType || "Targeted Student";
      const dbDept = survey.targetDept || survey.TargetDept || "All";
      const dbDisciplines =
        survey.targetDisciplines || survey.TargetDisciplines || "1,2,3,4,5,6,7,8";
      const dbGender = survey.targetGender || survey.TargetGender || "All";
      const dbSection = survey.section || survey.Section || "All";
      const dbCgpa =
        survey.cgpa !== undefined && survey.cgpa !== null
          ? parseFloat(survey.cgpa)
          : survey.CGPA !== undefined && survey.CGPA !== null
          ? parseFloat(survey.CGPA)
          : 4.0;
      const dbMarks =
        survey.marks !== undefined && survey.marks !== null
          ? parseInt(survey.marks, 10)
          : survey.Marks !== undefined && survey.Marks !== null
          ? parseInt(survey.Marks, 10)
          : null;

      setTargetPopulation({
        surveyType: mapUserTypeToSurveyType(dbUserType),
        targetUserType: dbUserType,
        targetDept: dbDept,
        targetDisciplines: dbDisciplines,
        targetGender: dbGender,
        Section: dbSection,
        CGPA: dbCgpa,
        Marks: dbMarks,
      });
    } else {
      setEditableQuestions([]);
    }
  };

  const filteredSurveys = oldSurveys.filter((s) => {
    if (!isSurveyCompletedOrExpired(s)) return false;

    const title = s.title || s.surveyTitle || s.SurveyTitle || "";
    const year = s.year || s.surveyYear || s.SurveyYear;
    const matchesYear = year
      ? year.toString() === targetYear
      : title.includes(targetYear);
    return matchesYear;
  });

  const updateQuestion = (id, data) => {
    setEditableQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, ...data } : q))
    );
  };

  const addQuestion = () => {
    setEditableQuestions((prev) => [
      ...prev,
      { id: Date.now(), text: "", type: "MCQs", options: ["", "", "", ""] },
    ]);
  };

  const changeType = (id, type) => {
    if (type === "MCQs") {
      updateQuestion(id, { type: "MCQs", options: ["", "", "", ""] });
    } else {
      updateQuestion(id, { type: "True/False", options: ["True", "False"] });
    }
  };

  const removeQuestion = (index) => {
    const updated = editableQuestions.filter((_, i) => i !== index);
    setEditableQuestions(updated);
  };

  const handleRePublish = async () => {
    if (!selectedSurvey) {
      alert("Please select a previous survey");
      return;
    }
    if (!targetYear) {
      alert("Please enter target year");
      return;
    }
    if (!startDate || !endDate) {
      alert("Please select start and end date");
      return;
    }
    if (editableQuestions.some((q) => !q.text.trim())) {
      alert("Please fill in all question texts");
      return;
    }

    setIsLoading(true);
    setErrorMsg("");

    const rawTitle =
      selectedSurvey.title ||
      selectedSurvey.surveyTitle ||
      selectedSurvey.SurveyTitle ||
      "";
    const cleanTitle = rawTitle.replace(/\(\d{4}\)/g, "").trim();
    const originalId =
      selectedSurvey.id || selectedSurvey.surveyId || selectedSurvey.SurveyId;

    const hasFirstSem = (targetPopulation.targetDisciplines || "")
      .split(",")
      .some((s) => s.trim() === "1" || s.trim() === "1-8");

    const payload = {
      OriginalSurveyId: originalId,
      SurveyTitle: `${cleanTitle} (${targetYear})`,
      Created_By: userId,
      SurveyYear: parseInt(targetYear),
      StartDate: startDate ? startDate + ":00" : "",
      EndDate: endDate ? endDate + ":00" : "",
      TargetUserType: targetPopulation.targetUserType || "Targeted Student",
      TargetDept: targetPopulation.targetDept || "All",
      TargetDisciplines: targetPopulation.targetDisciplines || "1,2,3,4,5,6,7,8",
      TargetGender: targetPopulation.targetGender || "All",
      Section: targetPopulation.Section || "All",
      CGPA:
        targetPopulation.CGPA !== undefined && targetPopulation.CGPA !== null
          ? parseFloat(targetPopulation.CGPA)
          : 4.0,
      Marks:
        hasFirstSem && targetPopulation.Marks !== undefined && targetPopulation.Marks !== null
          ? parseInt(targetPopulation.Marks, 10)
          : null,
      Questions: editableQuestions.map((q) => ({
        Type: q.type,
        Text: q.text.trim(),
        Options:
          q.type === "MCQs"
            ? q.options.filter((opt) => opt.trim() !== "")
            : ["True", "False"],
      })),
      HasAlert: alertSettings.enabled,
      AlertDate: alertSettings.alertDate,
      AlertTime: alertSettings.alertTime + ":00",
      PreviewMessage: alertSettings.previewMessage,
    };

    try {
      await axiosInstance.post("/Survey/publish", payload);
      alert(`Survey successfully re-published for ${targetYear}!`);
      onNavigate("dashboard");
    } catch (error) {
      let errMsg = "";
      if (error.response) {
        errMsg = `Server error (${error.response.status}): ${JSON.stringify(
          error.response.data
        )}`;
        setErrorMsg(errMsg);
        alert(errMsg);
      } else if (error.request) {
        errMsg = "No response from server. Check your network connection.";
        setErrorMsg(errMsg);
        alert(errMsg);
      } else {
        errMsg = `Request error: ${error.message}`;
        setErrorMsg(errMsg);
        alert(errMsg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (showPopulationSelector) {
    return (
      <SelectPopulation
        onNavigate={onNavigate}
        onContinue={(data) => {
          setTargetPopulation(data);
          setShowPopulationSelector(false);
        }}
      />
    );
  }

  if (showAlertSettings) {
    return (
      <div style={{ padding: "20px" }}>
        <AlertNotificationSettings
          initialValues={alertSettings}
          onSave={(settings) => setAlertSettings(settings)}
          onBack={() => setShowAlertSettings(false)}
        />
      </div>
    );
  }

  if (showLivePreview) {
    const rawTitle = selectedSurvey
      ? selectedSurvey.title ||
        selectedSurvey.surveyTitle ||
        selectedSurvey.SurveyTitle ||
        ""
      : "";
    return (
      <SurveyPreview
        surveyTitle={
          selectedSurvey
            ? `${rawTitle.replace(/\(\d{4}\)/g, "").trim()} (${targetYear})`
            : "Re-published Survey"
        }
        targetPopulation={targetPopulation}
        questions={editableQuestions}
        onClose={() => setShowLivePreview(false)}
      />
    );
  }

  return (
    <div className="create-survey-wrapper">
      {errorMsg && (
        <div className="error-debug">
          <strong>Error Details:</strong>
          <br />
          {errorMsg}
          <br />
          <small>Check browser console for more info</small>
        </div>
      )}
      <div className="create-survey-container">
        <header className="survey-header">
          <button
            className="back-btn"
            onClick={() => onNavigate("dashboard")}
            disabled={isLoading}
          >
            ←
          </button>
          <h1 className="header-title">Re-Publish Survey</h1>
        </header>

        {/* Target Year Selection */}
        <section className="form-section">
          <h2>Target Year</h2>
          <label>Enter Target Year</label>
          <input
            type="number"
            className="form-input"
            value={targetYear}
            onChange={(e) => {
              setTargetYear(e.target.value);
              setSelectedSurvey(null);
              setEditableQuestions([]);
            }}
            placeholder="Enter year"
            disabled={isLoading}
          />
        </section>

        {/* Select Previous Survey */}
        <section className="form-section">
          <h2>Select Previous Survey (Completed / Expired Only)</h2>
          <select
            className="form-input"
            onChange={(e) => handleSurveySelect(e.target.value)}
            value={
              selectedSurvey
                ? selectedSurvey.id ||
                  selectedSurvey.surveyId ||
                  selectedSurvey.SurveyId
                : ""
            }
            disabled={isLoading}
          >
            <option value="">-- Select Completed Past Survey --</option>
            {filteredSurveys.map((s) => {
              const sId = s.id || s.surveyId || s.SurveyId;
              const sTitle = s.title || s.surveyTitle || s.SurveyTitle;
              return (
                <option key={sId} value={sId}>
                  {sTitle} (ID: {sId})
                </option>
              );
            })}
          </select>
          {filteredSurveys.length === 0 && (
            <p style={{ color: "#e53e3e", fontSize: "13px", marginTop: "5px" }}>
              No completed or expired surveys available for {targetYear}.
            </p>
          )}
        </section>

        {selectedSurvey && (
          <>
            {/* Survey Schedule */}
            <section className="form-section">
              <h2>New Survey Schedule</h2>
              <label>Start Date</label>
              <input
                type="datetime-local"
                className="form-input"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                disabled={isLoading}
              />
              <label>End Date</label>
              <input
                type="datetime-local"
                className="form-input"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                disabled={isLoading}
                style={{ marginBottom: "15px" }}
              />
            </section>

            {/* Question Builder / Modifier */}
            <section className="form-section">
              <h2>Modify Questions</h2>
              {editableQuestions.map((question, index) => (
                <div key={question.id} className="question-card">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "8px",
                    }}
                  >
                    <h3>Question {index + 1}</h3>
                    <button
                      onClick={() => removeQuestion(index)}
                      style={{
                        background: "#e53e3e",
                        color: "white",
                        border: "none",
                        padding: "4px 8px",
                        borderRadius: "4px",
                        cursor: "pointer",
                        fontSize: "12px",
                      }}
                      disabled={isLoading}
                    >
                      Delete
                    </button>
                  </div>

                  <label>Question Text</label>
                  <input
                    type="text"
                    className="form-input"
                    value={question.text}
                    onChange={(e) =>
                      updateQuestion(question.id, { text: e.target.value })
                    }
                    placeholder="Enter question"
                    disabled={isLoading}
                  />

                  <div className="type-buttons">
                    <button
                      className={
                        question.type === "MCQs" ? "type-btn active" : "type-btn"
                      }
                      onClick={() => changeType(question.id, "MCQs")}
                      disabled={isLoading}
                    >
                      MCQs
                    </button>
                    <button
                      className={
                        question.type === "True/False"
                          ? "type-btn active"
                          : "type-btn"
                      }
                      onClick={() => changeType(question.id, "True/False")}
                      disabled={isLoading}
                    >
                      True / False
                    </button>
                  </div>

                  {question.type === "MCQs" &&
                    question.options.map((opt, i) => (
                      <input
                        key={i}
                        type="text"
                        className="form-input"
                        value={opt}
                        placeholder={`Option ${i + 1}`}
                        onChange={(e) => {
                          const updated = [...question.options];
                          updated[i] = e.target.value;
                          updateQuestion(question.id, { options: updated });
                        }}
                        disabled={isLoading}
                      />
                    ))}
                </div>
              ))}
              <button
                className="green-btn"
                onClick={addQuestion}
                disabled={isLoading}
                style={{
                  border: "1px dashed #2e7d32",
                  background: "transparent",
                  color: "#2e7d32",
                  marginBottom: "15px",
                }}
              >
                + ADD ANOTHER QUESTION
              </button>
            </section>

            {/* Target Audience Section */}
            <section className="form-section">
              <h2>Target Audience (Loaded from Previous Survey)</h2>
              <div className="target-box" style={{ marginBottom: "10px" }}>
                <p>
                  <strong>Type:</strong> {targetPopulation.targetUserType}
                </p>
                <p>
                  <strong>Departments:</strong> {targetPopulation.targetDept}
                </p>
                <p>
                  <strong>Semesters:</strong> {targetPopulation.targetDisciplines}
                </p>
                <p>
                  <strong>Gender:</strong> {targetPopulation.targetGender}
                </p>
                <p>
                  <strong>Section:</strong> {targetPopulation.Section}
                </p>
                <p>
                  <strong>CGPA:</strong> {targetPopulation.CGPA}
                </p>
                {targetPopulation.Marks !== null && targetPopulation.Marks !== undefined && (
                  <p>
                    <strong>1st Sem Marks:</strong> {targetPopulation.Marks}
                  </p>
                )}
              </div>
              <button
                className="green-btn"
                onClick={() => setShowPopulationSelector(true)}
                disabled={isLoading}
                style={{
                  backgroundColor: "#e8f5e9",
                  color: "#2e7d32",
                  border: "1px dashed #2e7d32",
                  fontWeight: "bold",
                }}
              >
                Change Population Selection
              </button>
            </section>

            {/* Footer Actions */}
            <div
              className="footer-actions"
              style={{ display: "flex", flexDirection: "column", gap: "15px" }}
            >
              <button
                className="publish-btn"
                onClick={() => setShowLivePreview(true)}
                disabled={isLoading}
              >
                Live Preview
              </button>

              <button
                className="green-btn"
                onClick={() => setShowAlertSettings(true)}
                disabled={isLoading}
              >
                Configure Survey Alerts
              </button>

              <button
                className="publish-btn"
                onClick={handleRePublish}
                disabled={isLoading}
              >
                {isLoading ? "Publishing..." : `Publish For ${targetYear}`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default RePublishSurvey;