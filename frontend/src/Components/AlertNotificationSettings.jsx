import React, { useState } from 'react';
import './AlertNotificationSettings.css';

const AlertNotificationSettings = ({ initialValues, onSave, onBack }) => {
  const [enabled, setEnabled] = useState(initialValues?.enabled ?? true);
  const [alertDate, setAlertDate] = useState(initialValues?.alertDate || '2026-10-24');
  const [alertTime, setAlertTime] = useState(initialValues?.alertTime || '09:00');
  const [previewMessage, setPreviewMessage] = useState(initialValues?.previewMessage || '');

  const handleSave = (e) => {
    e.preventDefault();

    if (!previewMessage.trim()) {
      alert('Please enter an alert message');
      return;
    }

    // Data parent component ko pass kar rahe hain
    onSave({
      enabled,
      alertDate,
      alertTime,
      previewMessage
    });

    alert('Alert settings configured successfully! You can now publish the survey.');
    onBack();
  };

  return (
    <div className="alert-notification-wrapper">
      <div className="alert-notification-container">
        <div className="alert-card">
          <div className="alert-card-body">
            <h1 className="alert-title">Alert & Notification Settings</h1>

            <div className="toggle-section">
              <div className="toggle-text">
                <h3 className="toggle-label">Enable Survey Start Alert</h3>
                <p className="toggle-description">Send notification before survey start time.</p>
              </div>
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                />
                <span className="slider"></span>
              </label>
            </div>

            <h3 className="section-title">Select Alert Start Date & Time</h3>
            <div className="date-time-row">
              <div className="form-group">
                <label className="form-label">Date</label>
                <input
                  type="date"
                  className="form-control"
                  value={alertDate}
                  onChange={(e) => setAlertDate(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Time</label>
                <input
                  type="time"
                  className="form-control"
                  value={alertTime}
                  onChange={(e) => setAlertTime(e.target.value)}
                />
              </div>
            </div>

            <h3 className="section-title">Enter Alert Preview Message</h3>
            <div className="input-group">
              <span className="input-icon">🔔</span>
              <input
                type="text"
                className="form-control message-input"
                placeholder="e.g: Survey will start in 5 minutes"
                value={previewMessage}
                onChange={(e) => setPreviewMessage(e.target.value)}
              />
            </div>

            {previewMessage && (
              <div className="message-preview">
                <h4 className="preview-title">Message Preview</h4>
                <div className="preview-box">
                  <span className="preview-icon">🔔</span>
                  <p className="preview-text">{previewMessage}</p>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button className="submit-button" onClick={handleSave}>
                Save & Back
              </button>
              <button 
                type="button" 
                onClick={onBack} 
                style={{ backgroundColor: '#ccc', color: '#333', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer' }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AlertNotificationSettings;