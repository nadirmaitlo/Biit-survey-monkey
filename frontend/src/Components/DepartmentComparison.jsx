import React, { useState, useEffect } from 'react';
import './ResultScreen.css';

const DepartmentComparison = ({ onBack }) => {
  const [surveys, setSurveys] = useState([]);
  const [selectedSurvey, setSelectedSurvey] = useState('');
  const [comparisonData, setComparisonData] = useState([]);
  const [loading, setLoading] = useState(false);

  const BASE_URL = "http://192.168.1.6:5111/api/Survey";

  // 1. All surveys load karein dropdown ke liye
  useEffect(() => {
    fetch(`${BASE_URL}/getAllRecords`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          const formatted = data.map(item => ({
            id: item.surveyId || item.id,
            title: item.surveyTitle || item.title
          }));
          setSurveys(formatted);
        }
      })
      .catch(err => console.error("Error fetching surveys:", err));
  }, []);

  // 2. Jab survey select ho toh department comparison data fetch karein
  useEffect(() => {
    if (!selectedSurvey) {
      setComparisonData([]);
      return;
    }

    setLoading(true);
    fetch(`${BASE_URL}/departmentComparison/${selectedSurvey}`)
      .then(res => res.json())
      .then(data => {
        console.log("🔍 API Response Data:", data); // ✅ Debugging log added
        setComparisonData(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(err => {
        console.error("Error fetching comparison:", err);
        setLoading(false);
      });
  }, [selectedSurvey]);

  return (
    <div className="result-container" style={{ padding: '20px' }}>
      <div className="result-card" style={{ background: '#fff', padding: '25px', borderRadius: '12px' }}>
        {onBack && (
          <button className="back-button" onClick={onBack} style={{ marginBottom: '15px', padding: '8px 15px', cursor: 'pointer' }}>
            ← Back
          </button>
        )}

        <h2 className="title" style={{ color: '#1b5e20', marginBottom: '20px' }}>📊 Department-Wise Survey Comparison</h2>

        {/* Survey Selection Dropdown */}
        <select
          className="survey-select"
          value={selectedSurvey}
          onChange={(e) => setSelectedSurvey(e.target.value)}
          style={{ width: '100%', padding: '10px', marginBottom: '20px', borderRadius: '6px', border: '1px solid #ccc' }}
        >
          <option value="">-- Select Survey for Department Comparison --</option>
          {surveys.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>

        {loading && <p>Loading comparison data...</p>}

        {/* Comparison Content */}
        {selectedSurvey && !loading && comparisonData.length === 0 && (
          <p className="empty-text">No responses found for department comparison in this survey.</p>
        )}

        {comparisonData.map((q, qIndex) => (
          <div key={qIndex} style={{ marginBottom: '30px', borderBottom: '1px solid #eee', paddingBottom: '20px' }}>
            <h4 style={{ color: '#333', fontSize: '16px', marginBottom: '15px' }}>
              Q{qIndex + 1}: {q.questionText}
            </h4>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '15px' }}>
              {q.departments && q.departments.map((dept, dIndex) => (
                <div key={dIndex} style={{ background: '#f9f9f9', padding: '15px', borderRadius: '8px', borderLeft: '4px solid #1b5e20' }}>
                  <h5 style={{ margin: '0 0 10px 0', color: '#1b5e20', textTransform: 'uppercase', fontSize: '14px' }}>
                    🏛️ Department: {dept.department}
                  </h5>
                  <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '13px', color: '#555' }}>
                    {dept.options && dept.options.map((opt, oIndex) => (
                      <li key={oIndex} style={{ marginBottom: '5px' }}>
                        <strong>{opt.optionText}:</strong> {opt.voteCount} votes
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DepartmentComparison;