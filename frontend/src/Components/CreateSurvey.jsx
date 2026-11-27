import React, { useState } from "react";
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

const CreateSurvey = ({ onNavigate, userId }) => {
  const [surveyTitle, setSurveyTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [debugInfo, setDebugInfo] = useState("");
  const [lastPayload, setLastPayload] = useState(null);

  const [alertSettings, setAlertSettings] = useState({
    enabled: true,
    alertDate: '2026-10-24',
    alertTime: '09:00',
    previewMessage: ''
  });

  const [questions, setQuestions] = useState([
    { id: 1, text: "", type: "MCQs", options: ["", "", "", ""] },
  ]);

  const [targetPopulation, setTargetPopulation] = useState({
    surveyType: "targeted-student",
    targetUserType: "Targeted Student",
    targetDept: "Bsse",
    targetDisciplines: "1,2,3,4,5,6,7,8",
    targetGender: "All",
    Section: "All",
    CGPA: 4.00,
    Marks: 1100,
    disciplines: { bsse: true, bscs: false, bsai: false },
  });

  const [showPopulationSelector, setShowPopulationSelector] = useState(false);
  const [showAlertSettings, setShowAlertSettings] = useState(false);
  const [showLivePreview, setShowLivePreview] = useState(false);

  const updateQuestion = (id, data) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, ...data } : q))
    );
  };

  const addQuestion = () => {
    setQuestions((prev) => [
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

  const copyPayloadToClipboard = (payload) => {
    navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    alert("✅ Payload copied to clipboard!");
  };

  const publishSurvey = async () => {
    if (!surveyTitle.trim()) {
      alert("Please enter survey title");
      return;
    }
    if (!startDate || !endDate) {
      alert("Please select start and end date");
      return;
    }
    if (questions.some((q) => !q.text.trim())) {
      alert("Please fill in all question texts");
      return;
    }
    if (
      questions.some(
        (q) =>
          q.type === "MCQs" && q.options.filter((o) => o.trim()).length < 2
      )
    ) {
      alert("Each MCQ must have at least 2 options");
      return;
    }

    setIsLoading(true);
    setErrorMsg("");
    setDebugInfo("");

    const hasFirstSem = (targetPopulation.targetDisciplines || "")
      .split(",")
      .some((s) => s.trim() === "1" || s.trim() === "1-8");

    const parsedMarks =
      hasFirstSem && targetPopulation.Marks !== undefined && targetPopulation.Marks !== null
        ? parseInt(targetPopulation.Marks, 10)
        : null;

    const payload = {
      SurveyTitle: surveyTitle.trim(),
      Created_By: userId,
      StartDate: startDate ? startDate + ":00" : "",
      EndDate: endDate ? endDate + ":00" : "",
      TargetUserType: targetPopulation.targetUserType,
      TargetDept: targetPopulation.targetDept || "All",
      TargetDisciplines: targetPopulation.targetDisciplines || "All",
      TargetGender: targetPopulation.targetGender || "All",
      Section: targetPopulation.Section || "All",
      CGPA:
        targetPopulation.CGPA !== undefined && targetPopulation.CGPA !== null
          ? parseFloat(targetPopulation.CGPA)
          : 0.00,
      Marks: parsedMarks,
      Questions: questions.map((q) => ({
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

    setLastPayload(payload);

    try {
      await axiosInstance.post("/Survey/publish", payload);
      alert("✅ Survey published successfully!");
      onNavigate("dashboard");
    } catch (error) {
      let errMsg = "";
      if (error.response) {
        errMsg = `Server error (${error.response.status}): ${JSON.stringify(error.response.data)}`;
        setErrorMsg(errMsg);
        alert(`❌ ${errMsg}`);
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
          setTargetPopulation((prev) => ({
            ...prev,
            ...data,
            Marks: data.Marks !== undefined ? data.Marks : null,
          }));
          setShowPopulationSelector(false);
        }}
      />
    );
  }

  if (showAlertSettings) {
    return (
      <div style={{ padding: '20px' }}>
        <AlertNotificationSettings
          initialValues={alertSettings}
          onSave={(settings) => setAlertSettings(settings)}
          onBack={() => setShowAlertSettings(false)}
        />
      </div>
    );
  }

  if (showLivePreview) {
    return (
      <SurveyPreview
        surveyTitle={surveyTitle}
        targetPopulation={targetPopulation}
        questions={questions}
        onClose={() => setShowLivePreview(false)}
      />
    );
  }

  return (
    <div className="create-survey-wrapper">
      {errorMsg && (
        <div className="error-debug">
          <strong>❌ Error Details:</strong><br />
          {errorMsg}<br />
          <small>📌 Check browser console for more info</small>
        </div>
      )}
      {debugInfo && (
        <div className="debug-box">
          <button className="copy-btn" onClick={() => lastPayload && copyPayloadToClipboard(lastPayload)}>
            📋 Copy Payload
          </button>
          <strong>🔍 Debug Info:</strong><br />
          {debugInfo}
        </div>
      )}
      <div className="create-survey-container">
        <header className="survey-header">
          <button className="back-btn" onClick={() => onNavigate("dashboard")} disabled={isLoading}>
            ←
          </button>
          <h1 className="header-title">Create Survey</h1>
        </header>

        <section className="form-section">
          <h2>Survey Details</h2>
          <label>Survey Title</label>
          <input
            type="text"
            className="form-input"
            value={surveyTitle}
            onChange={(e) => setSurveyTitle(e.target.value)}
            placeholder="Enter survey title"
            disabled={isLoading}
          />
        </section>

        <section className="form-section">
          <h2>Survey Schedule</h2>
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
            style={{ marginBottom: '15px' }}
          />
        </section>

        <section className="form-section">
          <h2>Question Builder</h2>
          {questions.map((question, index) => (
            <div key={question.id} className="question-card">
              <h3>Question {index + 1}</h3>
              <label>Question Text</label>
              <input
                type="text"
                className="form-input"
                value={question.text}
                onChange={(e) => updateQuestion(question.id, { text: e.target.value })}
                placeholder="Enter question"
                disabled={isLoading}
              />
              <div className="type-buttons">
                <button
                  className={question.type === "MCQs" ? "type-btn active" : "type-btn"}
                  onClick={() => changeType(question.id, "MCQs")}
                  disabled={isLoading}
                >
                  MCQs
                </button>
                <button
                  className={question.type === "True/False" ? "type-btn active" : "type-btn"}
                  onClick={() => changeType(question.id, "True/False")}
                  disabled={isLoading}
                >
                  True / False
                </button>
              </div>
              {question.type === "MCQs" && question.options.map((opt, i) => (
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
              {question.type === "True/False" && (
                <div className="true-false-box">
                  <label>
                    <input type="radio" checked readOnly /> True
                  </label>
                  <label>
                    <input type="radio" readOnly /> False
                  </label>
                </div>
              )}
            </div>
          ))}
          <button className="green-btn" onClick={addQuestion} disabled={isLoading}>
            Add Another Question
          </button>
        </section>

        <section className="form-section">
          <h2>Target Audience</h2>
          <div className="target-box">
            <p><strong>Type:</strong> {targetPopulation.targetUserType}</p>
            <p><strong>Departments:</strong> {targetPopulation.targetDept}</p>
            <p><strong>Semesters:</strong> {targetPopulation.targetDisciplines || "All"}</p>
            <p><strong>Section:</strong> {targetPopulation.Section || "All"}</p>
            <p><strong>CGPA:</strong> {targetPopulation.CGPA !== undefined ? targetPopulation.CGPA : "All"}</p>
            <p><strong>1st Sem Marks:</strong> {targetPopulation.Marks !== null && targetPopulation.Marks !== undefined ? targetPopulation.Marks : "N/A"}</p>
          </div>
          <button className="green-btn" onClick={() => setShowPopulationSelector(true)} disabled={isLoading}>
            Change Population Selection
          </button>
        </section>

        <div className="footer-actions" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <button
            className="publish-btn"
            onClick={() => setShowLivePreview(true)}
            disabled={isLoading}
          >
            👁️ Live Preview
          </button>

          <button
            className="green-btn"
            onClick={() => setShowAlertSettings(true)}
            disabled={isLoading}
          >
            🔔 Configure Survey Alerts
          </button>

          <button className="publish-btn" onClick={publishSurvey} disabled={isLoading}>
            {isLoading ? "Publishing..." : "Publish Survey"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateSurvey;