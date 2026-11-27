import React from 'react';
import './SurveySuccess.css';

export default function SurveySuccess() {
  const handleBack = () => {
    console.log('Back to Dashboard clicked');
  };

  const handleNavigation = (page) => {
    console.log('Navigate to:', page);
  };

  return (
    <div className="success-page">
      <div className="success-container">
        <header className="success-header">
          <button className="back-btn" onClick={handleBack}>
            <span>←</span>
          </button>
          <h1>Success</h1>
          <div></div>
        </header>

        <div className="success-content">
          <div className="checkmark-circle">
            <svg viewBox="0 0 24 24" className="checkmark-icon">
              <polyline points="20 6 9 17 4 12" stroke="white" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <h2 className="success-title">Survey<br />Submitted<br />Successfully!</h2>

          <p className="thank-you-text">
            Thank you for your valuable feedback. Your responses have been recorded in our system.
          </p>

          <div className="info-box">
            <svg viewBox="0 0 24 24" className="info-icon">
              <circle cx="12" cy="12" r="10" stroke="#2e7d32" strokeWidth="2" fill="none" />
              <text x="12" y="16" textAnchor="middle" fontSize="14" fontWeight="bold" fill="#2e7d32">i</text>
            </svg>
            <p className="info-text">
              Your feedback helps BIIT improve the curriculum for future semesters.
            </p>
          </div>

          <button className="dashboard-btn" onClick={handleBack}>
            Back to Dashboard
          </button>
        </div>
      </div>

      <nav className="bottom-nav">
        <button className="nav-item" onClick={() => handleNavigation('home')}>
          <svg viewBox="0 0 24 24" className="nav-icon">
            <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" fill="currentColor" />
          </svg>
          <span>Home</span>
        </button>
        <button className="nav-item active" onClick={() => handleNavigation('surveys')}>
          <svg viewBox="0 0 24 24" className="nav-icon">
            <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14z" fill="currentColor" />
            <rect x="7" y="8" width="10" height="2" fill="currentColor" />
            <rect x="7" y="12" width="10" height="2" fill="currentColor" />
          </svg>
          <span>Surveys</span>
        </button>
        <button className="nav-item" onClick={() => handleNavigation('submissions')}>
          <svg viewBox="0 0 24 24" className="nav-icon">
            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" fill="currentColor" />
          </svg>
          <span>Submissions</span>
        </button>
      </nav>
    </div>
  );
}