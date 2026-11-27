import React, { useState, useEffect } from 'react';
import './ResultScreen.css';

const SurveyComparison = ({ onBack }) => {
  const [surveys, setSurveys] = useState([]);
  const [survey1, setSurvey1] = useState('');
  const [survey2, setSurvey2] = useState('');
  const [comparisonData, setComparisonData] = useState([]);
  const [loading, setLoading] = useState(false);

  const BASE_URL = "http://192.168.1.6:5111/api/Survey";

  // 1. Dropdown ke liye tamam surveys fetch karna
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

  // 2. Jab dono surveys select ho jayein toh comparison fetch karna
  const handleCompare = () => {
    if (!survey1 || !survey2) {
      alert("Please select both surveys to compare!");
      return;
    }

    if (survey1 === survey2) {
      alert("Please select two different surveys for comparison.");
      return;
    }

    setLoading(true);
    fetch(`${BASE_URL}/surveyComparison?surveyId1=${survey1}&surveyId2=${survey2}`)
      .then(res => res.json())
      .then(data => {
        setComparisonData(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Error comparing surveys:", err);
        setLoading(false);
      });
  };

  return (
    <div className="result-container" style={{ padding: '20px' }}>
      <div className="result-card" style={{ background: '#fff', padding: '25px', borderRadius: '12px' }}>
        {onBack && (
          <button className="back-button" onClick={onBack} style={{ marginBottom: '15px', padding: '8px 15px', cursor: 'pointer' }}>
            ← Back
          </button>
        )}

        <h2 className="title" style={{ color: '#1b5e20', marginBottom: '20px' }}>⚖️ Survey-to-Survey Comparison</h2>

        {/* Survey Selection Section */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '15px', marginBottom: '20px', alignItems: 'center' }}>
          <select
            value={survey1}
            onChange={(e) => setSurvey1(e.target.value)}
            style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }}
          >
            <option value="">-- Select First Survey --</option>
            {surveys.map((s) => (
              <option key={s.id} value={s.id}>{s.title}</option>
            ))}
          </select>

          <select
            value={survey2}
            onChange={(e) => setSurvey2(e.target.value)}
            style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }}
          >
            <option value="">-- Select Second Survey --</option>
            {surveys.map((s) => (
              <option key={s.id} value={s.id}>{s.title}</option>
            ))}
          </select>

          <button
            onClick={handleCompare}
            style={{ padding: '10px 20px', background: '#1b5e20', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            Compare 🚀
          </button>
        </div>

        {loading && <p>Loading comparison results...</p>}

        {/* Comparison Results Display */}
        {!loading && comparisonData.length === 0 && (
          <p className="empty-text">Please select two surveys and click Compare to view results.</p>
        )}

        {comparisonData.map((q, index) => (
          <div key={index} style={{ marginBottom: '30px', borderBottom: '1px solid #eee', paddingBottom: '20px' }}>
            <h4 style={{ color: '#333', fontSize: '16px', marginBottom: '15px' }}>
              Q{index + 1}: {q.questionText}
            </h4>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
              {q.surveys.map((surv, sIndex) => (
                <div key={sIndex} style={{ background: '#f4f9f4', padding: '15px', borderRadius: '8px', borderLeft: '4px solid #2e7d32' }}>
                  <h5 style={{ margin: '0 0 10px 0', color: '#2e7d32', fontSize: '14px' }}>
                    📊 {surv.surveyTitle}
                  </h5>
                  <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '13px', color: '#555' }}>
                    {surv.options.map((opt, oIndex) => (
                      <li key={oIndex} style={{ marginBottom: '6px' }}>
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

export default SurveyComparison;