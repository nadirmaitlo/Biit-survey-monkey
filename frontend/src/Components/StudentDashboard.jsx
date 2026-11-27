import React, { useEffect, useState } from 'react';
import './StudentDashboard.css';
import CreateSurvey from './CreateSurvey';
import SurveyResponse from './SurveyResponse';
import TotalSurveys from './TotalSurveys';
import MySubmissions from './MySubmissions';
import SurveyRecords from './SurveyRecords';
import RePublishSurvey from './RePublishSurvey';
import ResultScreen from './ResultsScreen';

const StudentDashboard = ({ userName , onLogout, onNavigate, userId }) => {
  const [currentScreen, setCurrentScreen] = useState('dashboard');
  const [selectedSurvey, setSelectedSurvey] = useState(null);
  
  // ✅ Survey Records se ID receive karne ke liye state
  const [selectedSurveyResultId, setSelectedSurveyResultId] = useState(null);

  // API DATA STATE
  const [surveys, setSurveys] = useState([]);
  const [allRecordsSurveys, setAllRecordsSurveys] = useState([]);
  const [completedSurveyIds, setCompletedSurveyIds] = useState([]); 
  const [loading, setLoading] = useState(true);

  // 🔔 Alert & Notification States Integrated
  const [notifications, setNotifications] = useState([]);
  const [showAlertModal, setShowAlertModal] = useState(false);

  /* ================= NOTIFICATIONS POLLING (Every 10s) ================= */
  useEffect(() => {
    if (!userId) return;

    const fetchAlerts = () => {
      fetch(`http://localhost:5111/api/Survey/getStudentAlerts/${userId}`)
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data) && data.length > 0) {
            setNotifications(data);
          } else {
            setNotifications([]);
          }
        })
        .catch(err => console.error('Error fetching alerts:', err));
    };

    fetchAlerts();
    const alertInterval = setInterval(fetchAlerts, 10000);

    return () => clearInterval(alertInterval);
  }, [userId]);

  /* ================= FETCH COMPLETED SURVEYS FROM DB ================= */
  useEffect(() => {
    if (!userId) return;

    const fetchCompletedSurveys = () => {
      fetch(`http://localhost:5111/api/Survey/getCompletedSurveys/${userId}`)
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            setCompletedSurveyIds(data);
          }
        })
        .catch(err => console.error('Error fetching completed surveys:', err));
    };

    fetchCompletedSurveys();
  }, [userId]);

  /* ================= API CALLS WITH 5-SECOND AUTO-REFRESH ================= */
  useEffect(() => {
    if (!userId) return;

    const fetchSurveysData = () => {
      fetch('http://localhost:5111/api/Survey/checkAndUpdateExpiredSurveys')
        .catch(err => console.error('Error updating expired surveys:', err));

      fetch(`http://localhost:5111/api/Survey/getUserSurveys/${userId}`)
        .then(res => res.json())
        .then(data => {
          const mappedSurveys = data.map(survey => ({
            id: survey.surveyId || survey.Survey_id || survey.id,
            title: survey.surveyTitle || survey.Survey_title || survey.title,
            status: survey.status === 'approved' ? 'active' : survey.status === 'rejected' ? 'done' : 'pending'
          }));
          setSurveys(mappedSurveys);
          setLoading(false);
        })
        .catch(err => {
          console.error('Error fetching surveys:', err);
          setLoading(false);
        });

      fetch(`http://localhost:5111/api/Survey/GetMySurveys?userId=${userId}`)
        .then(res => res.json())
        .then(data => {
          let surveysData = Array.isArray(data) ? data : (data.data || data.surveys || []);
          
          const formattedSurveys = surveysData.map(survey => ({
            id: survey.id || survey.Survey_id || survey.surveyId,
            title: survey.title || survey.Survey_title || survey.surveyTitle || 'Untitled Survey',
            status: 'active'
          }));
          
          setAllRecordsSurveys(formattedSurveys);
        })
        .catch(err => {
          console.error('Error fetching student surveys:', err);
        });
    };

    fetchSurveysData();
    const intervalId = setInterval(fetchSurveysData, 5000);

    return () => clearInterval(intervalId);

  }, [userId]);

  /* ================= STATS ================= */
  const baseActiveSurveys = allRecordsSurveys.length > 0 ? allRecordsSurveys : surveys.filter(s => s.status === 'active');
  const activeSurveys = baseActiveSurveys.filter(s => !completedSurveyIds.includes(s.id));

  const stats = {
    available: activeSurveys.length,
    pending: surveys.filter(s => s.status === 'pending').length,
    done: surveys.filter(s => s.status === 'done').length + completedSurveyIds.length
  };

  /* ================= NAVIGATION ================= */
  const goToDashboard = () => setCurrentScreen('dashboard');
  const goToCreateSurvey = () => setCurrentScreen('createSurvey');
  const goToTotalSurveys = () => setCurrentScreen('totalSurveys');
  const goToMySubmissions = () => setCurrentScreen('mySubmissions');
  const goToRecords = () => setCurrentScreen('records');
  const goToRePublish = () => setCurrentScreen('rePublish');

  const handleStartSurvey = (surveyId, surveyTitle) => {
    setSelectedSurvey({ id: surveyId, title: surveyTitle });
    setCurrentScreen('surveyResponse');
  };

  const handleSurveySubmitted = () => {
    if (selectedSurvey) {
      setCompletedSurveyIds(prev => [...prev, selectedSurvey.id]);
    }
    goToDashboard();
  };

  const getScreenTitle = () => {
    switch (currentScreen) {
      case 'totalSurveys': return 'All Surveys';
      case 'mySubmissions': return 'My Submissions';
      case 'records': return 'Survey Records';
      case 'resultScreen': return 'Survey Results & Analysis';
      case 'surveyResponse': return selectedSurvey?.title || 'Survey';
      case 'createSurvey': return 'Create New Survey';
      case 'rePublish': return 'Re-Publish Survey';
      default: return '';
    }
  };

  /* ================= SCREEN RENDER ================= */
  const renderCurrentComponent = () => {
    switch (currentScreen) {
      case 'createSurvey':
        return <CreateSurvey onNavigate={goToDashboard} userId={userId} />;

      case 'surveyResponse':
        return <SurveyResponse survey={selectedSurvey} userId={userId} onBack={handleSurveySubmitted} />;

      case 'totalSurveys':
        return <TotalSurveys surveys={activeSurveys} onStartSurvey={handleStartSurvey} />;

      case 'mySubmissions':
        return <MySubmissions userId={userId} />;

      case 'records':
        return <SurveyRecords onNavigate={setCurrentScreen} setSelectedSurveyId={setSelectedSurveyResultId} />;

      case 'resultScreen':
        return <ResultScreen surveyIdProp={selectedSurveyResultId} onBack={goToRecords} />;

      case 'rePublish':
        return <RePublishSurvey onNavigate={goToDashboard} userId={userId} />;

      default:
        return (
          <>
            <div className="dashboard-content">
              <div className="welcome-section">
                <h2 className="welcome-text">Welcome back, {userName}!</h2>
              </div>

              <div className="stats-container">
                <div className="stat-card">
                  <div className="stat-icon available">📋</div>
                  <div className="stat-label">AVAILABLE</div>
                  <div className="stat-number">{stats.available}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon pending">🎁</div>
                  <div className="stat-label">PENDING</div>
                  <div className="stat-number">{stats.pending}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon done">✓</div>
                  <div className="stat-label">DONE</div>
                  <div className="stat-number">{stats.done}</div>
                </div>
              </div>

              <section className="surveys-section">
                <div className="section-header">
                  <h3 className="section-title">Active Surveys</h3>
                  <button className="view-all-btn" onClick={goToTotalSurveys}>
                    View All
                  </button>
                </div>

                <div className="surveys-list">
                  {loading ? (
                    <p>Loading surveys...</p>
                  ) : activeSurveys.length === 0 ? (
                    <p>No active survey</p>
                  ) : (
                    activeSurveys.map((survey) => (
                      <div key={survey.id} className="survey-card">
                        <h4 className="survey-title">{survey.title}</h4>
                        <button
                          className="start-survey-btn"
                          onClick={() => handleStartSurvey(survey.id, survey.title)}
                        >
                          Start Survey 🚀
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>

            <button className="fab-btn" onClick={goToCreateSurvey}>
              +
            </button>
          </>
        );
    }
  };

  /* ================= LAYOUT ================= */
  return (
    <div className="dashboard-wrapper">
      <div className="dashboard-container">
        <header className="dashboard-header">
          <div className="header-logo">
            <div className="logo-icon">📊</div>
            <h1 className="logo-text">
              {currentScreen === 'dashboard'
                ? 'BIIT Survey Monkey'
                : getScreenTitle()}
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <div 
              className="notification-bell-container" 
              onClick={() => setShowAlertModal(true)} 
              style={{ cursor: 'pointer', position: 'relative', fontSize: '20px' }}
            >
              🔔 
              {notifications.length > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '-5px',
                  right: '-8px',
                  backgroundColor: 'red',
                  color: 'white',
                  borderRadius: '50%',
                  padding: '1px 5px',
                  fontSize: '10px',
                  fontWeight: 'bold'
                }}>
                  {notifications.length}
                </span>
              )}
            </div>

            {currentScreen === 'dashboard' && (
              <button className="logout-btn" onClick={onLogout}>
                🚪
              </button>
            )}
          </div>
        </header>

        {renderCurrentComponent()}

        {/* ✅ Updated Alert Modal Popup */}
        {showAlertModal && (
          <div style={{
            position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
            backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
          }}>
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '10px', width: '90%', maxWidth: '400px', maxHeight: '80vh', overflowY: 'auto' }}>
              <h3 style={{ marginBottom: '15px', color: '#333' }}>📢 Survey Notifications</h3>
              {notifications.length === 0 ? (
                <p>No new alerts at this moment.</p>
              ) : (
                notifications.map((note, index) => (
                  <div key={index} style={{ borderBottom: '1px solid #eee', padding: '12px 0' }}>
                    <p style={{ margin: '0 0 5px', fontWeight: 'bold', color: '#1b5e20' }}>
                      📋 {note.SurveyTitle}
                    </p>
                    <div style={{ fontSize: '13px', color: '#555' }}>
                      <span style={{ color: 'red', fontWeight: 'bold' }}>⚠️ {note.AlertType}</span><br />
                      <span>📅 Date: {note.AlertDate}</span><br />
                      <span>⏰ Time: {note.AlertTime}</span>
                    </div>
                  </div>
                ))
              )}
              <button 
                onClick={() => setShowAlertModal(false)}
                style={{ marginTop: '15px', width: '100%', padding: '10px', backgroundColor: '#1b5e20', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                Close
              </button>
            </div>
          </div>
        )}

        <nav className="bottom-navigation">
          <button 
            onClick={goToDashboard}
            className={currentScreen === 'dashboard' ? 'active' : ''}
          >
            🏠 Home
          </button>
          <button 
            onClick={goToTotalSurveys}
            className={currentScreen === 'totalSurveys' ? 'active' : ''}
          >
            📋 Surveys
          </button>
          <button 
            onClick={goToMySubmissions}
            className={currentScreen === 'mySubmissions' ? 'active' : ''}
          >
            📝 Submissions
          </button>
          <button 
            onClick={goToRecords}
            className={currentScreen === 'records' ? 'active' : ''}
          >
            📊 Records
          </button>
          <button 
            onClick={goToRePublish}
            className={currentScreen === 'rePublish' ? 'active' : ''}
          >
            🔄 RePublish
          </button>
        </nav>
      </div>
    </div>
  );
};

export default StudentDashboard;