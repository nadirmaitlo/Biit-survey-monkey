import React from 'react';
import './SurveyPreview.css';

const SurveyPreview = ({ surveyTitle, targetPopulation, questions, onClose }) => {
  return (
    <div className="preview-wrapper">
      {/* Top Header */}
      <div className="preview-top-bar">
        <button className="close-preview-btn" onClick={onClose}>✕</button>
        <h3 className="preview-header-title">Live Preview</h3>
        <div style={{ width: '24px' }}></div> {/* Spacer for centering */}
      </div>

      {/* Warning Banner */}
      <div className="preview-banner">
        <span className="eye-icon">👁️</span> Viewing current progress
      </div>

      <div className="preview-content">
        {/* Survey Info */}
        <h1 className="preview-survey-title">
          {surveyTitle || "Untitled Survey"}
        </h1>
        <p className="preview-target">
          Target: {targetPopulation?.targetUserType || "General"}
        </p>

        {/* Questions List */}
        <div className="preview-questions-list">
          {questions.map((q, index) => (
            <div key={q.id} className="preview-question-card">
              <h4 className="preview-question-text">
                {index + 1}. {q.text || "(Empty Question)"}
              </h4>
              
              {q.type === "MCQs" ? (
                <div className="preview-options-vertical">
                  {q.options.map((opt, i) => {
                    if (!opt.trim()) return null; // Khali options hide karein
                    return (
                      <label key={i} className="preview-option-box">
                        <input type="radio" name={`preview-q-${q.id}`} disabled />
                        <span className="option-text">{opt}</span>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <div className="preview-options-horizontal">
                  <label className="preview-option-box half-width">
                    <input type="radio" name={`preview-q-${q.id}`} disabled />
                    <span className="option-text">True</span>
                  </label>
                  <label className="preview-option-box half-width">
                    <input type="radio" name={`preview-q-${q.id}`} disabled />
                    <span className="option-text">False</span>
                  </label>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Fixed Button */}
      <div className="preview-footer">
        <button className="continue-editing-btn" onClick={onClose}>
          Continue Editing
        </button>
      </div>
    </div>
  );
};

export default SurveyPreview;