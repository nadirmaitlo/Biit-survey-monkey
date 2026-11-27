import React, { useState, useEffect } from 'react';
import './TrendAndBestTeacher.css';

const TrendAndBestTeacher = () => {
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      // ✅ Direct API integration using IP 192.168.1.7
      const response = await fetch('http://192.168.1.7:5111/api/Survey/bestTeacherLeaderboard', {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        credentials: 'include',
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setLeaderboard(data.data);
      } else {
        console.error('Failed to fetch leaderboard data');
      }
    } catch (err) {
      console.error('Error loading leaderboard:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="analytics-container">
      <h2>🏆 Best Teacher Leaderboard & Trend Analytics</h2>
      <p>Statistics accumulated across all historical surveys (2023, 2024, up to 2026).</p>

      {loading ? (
        <p>Loading analytics data...</p>
      ) : (
        <div className="leaderboard-section">
          <h3>🌟 Top Rated Teachers (Overall Accumulated Score)</h3>
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Teacher Name ID</th>
                <th>Overall Score / 5.0</th>
                <th>Total Feedbacks</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((teacher, index) => (
                <tr key={teacher.teacherId}>
                  <td>#{index + 1}</td>
                  <td>{teacher.teacherName} ({teacher.teacherId})</td>
                  <td>⭐ {Number(teacher.overallScore).toFixed(2)}</td>
                  <td>{teacher.totalFeedbackCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default TrendAndBestTeacher;