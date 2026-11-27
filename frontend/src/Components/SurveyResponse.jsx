import React, { useState, useEffect } from "react";
import "./SurveyResponse.css";

const SurveyResponse = ({ survey = null, userId, onBack }) => {
  const BASE_URL = "http://192.168.1.5:5111/api/Survey";

  const [surveyData, setSurveyData] = useState({
    id: survey?.id || null,
    title: survey?.title || "",
    questions: [],
  });

  const [responses, setResponses] = useState({});
  const [feedbackText, setFeedbackText] = useState(""); // ✅ Feedback state added
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitLoading, setSubmitLoading] = useState(false);

  // ✅ FETCH QUESTIONS FROM API
  useEffect(() => {
    if (surveyData.id) {
      fetchQuestions();
    }
  }, [surveyData.id]);

  const fetchQuestions = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${BASE_URL}/getSurveyQuestions/${surveyData.id}`);
      const data = await res.json();

      if (res.ok && data) {
        if (data.title) {
          setSurveyData(prev => ({ ...prev, title: data.title }));
        }

        const formatted = data.questions?.map((q, index) => ({
          id: q.id,
          text: q.text,
          type: q.type === "True/False" ? "truefalse" : "mcq",
          options: q.type === "True/False" 
            ? { "True": "True", "False": "False" }
            : q.options?.reduce((acc, opt, idx) => {
                acc[opt] = opt;
                return acc;
              }, {}) || {}
        })) || [];

        setSurveyData((prev) => ({
          ...prev,
          questions: formatted,
        }));
      } else {
        setError(data?.message || "Failed to load questions");
      }
    } catch (err) {
      console.error("API Error:", err);
      setError("Network error. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };

  const handleAnswerChange = (id, answer) => {
    setResponses((prev) => ({
      ...prev,
      [id]: answer,
    }));
  };

  // ✅ SUBMIT SURVEY RESPONSES & FEEDBACK TO API
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (Object.keys(responses).length !== surveyData.questions.length) {
      alert(`Please answer all questions (${Object.keys(responses).length}/${surveyData.questions.length} answered)`);
      return;
    }

    setSubmitLoading(true);
    setError("");

    const payload = {
      SurveyId: surveyData.id,
      UserId: userId,
      Answers: Object.entries(responses).map(([id, answer]) => ({
        QuestionId: parseInt(id),
        Answer: answer,
      })),
    };

    try {
      // 1. Submit Survey Responses
      const res = await fetch(`${BASE_URL}/submitSurveyResponse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const responseText = await res.text();
        throw new Error(responseText || `Server error: ${res.status}`);
      }

      // 2. ✅ Submit Feedback API Call if text is provided
      if (feedbackText.trim() !== "") {
        await fetch(`${BASE_URL}/submitFeedback`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            UserId: userId,
            SurveyId: surveyData.id,
            Result: feedbackText,
          }),
        });
      }

      setSubmitted(true);
      setTimeout(() => {
        if (onBack) {
          onBack();
        }
      }, 2000);
    } catch (err) {
      console.error("Submit Error:", err);
      const errorMessage = `Error: ${err.message}`;
      setError(errorMessage);
      alert(`❌ ${errorMessage}`);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleGoBack = () => {
    if (onBack) {
      onBack();
    }
  };

  if (submitted) {
    return (
      <div className="survey-wrapper">
        <div className="survey-container success">
          <div className="success-icon">✅</div>
          <h2>Survey Submitted Successfully!</h2>
          <p>Thank you for your response and feedback!</p>
          <button className="back-btn" onClick={handleGoBack}>
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="survey-wrapper">
      <div className="survey-container">
        <button className="back-button" onClick={handleGoBack}>
          ← Back to Dashboard
        </button>
        <h1 className="survey-title">{surveyData.title || "Survey"}</h1>

        {loading ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p>Loading questions...</p>
          </div>
        ) : error ? (
          <div className="error-container">
            <p className="error-message">❌ {error}</p>
            <button className="retry-btn" onClick={fetchQuestions}>
              Retry
            </button>
          </div>
        ) : surveyData.questions.length === 0 ? (
          <div className="no-questions">
            <p>No questions found for this survey.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {surveyData.questions.map((q, index) => (
              <div key={q.id} className="question-card">
                <h3>
                  <span className="question-number">{index + 1}</span>
                  {q.text}
                </h3>

                <div className="options-group">
                  {Object.entries(q.options).map(([key, value]) => (
                    <label
                      key={key}
                      className={`option ${
                        responses[q.id] === key ? "selected" : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q_${q.id}`}
                        onChange={() => handleAnswerChange(q.id, key)}
                        checked={responses[q.id] === key}
                      />
                      <span>{value}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}

            {/* ✅ Feedback / Review Text Area Added */}
            <div className="question-card" style={{ marginTop: '20px' }}>
              <h3 style={{ marginBottom: '10px', fontSize: '15px' }}>💬 Overall Feedback / Comments (Optional)</h3>
              <textarea
                rows="3"
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="Write your overall review or comments about this survey..."
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid #ccc',
                  fontSize: '14px',
                  resize: 'vertical'
                }}
              />
            </div>

            <button type="submit" className="submit-btn" disabled={submitLoading}>
              {submitLoading ? "Submitting..." : "Submit Survey"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default SurveyResponse;