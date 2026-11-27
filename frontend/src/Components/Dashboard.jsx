import React, { useState, useEffect } from 'react';
import './Dashboard.css';
import CreateSurvey from './CreateSurvey';
import PendingApprovals from './PendingApprovals';
import SurveyRecords from './SurveyRecords';
import RePublishSurvey from './RePublishSurvey';
import ResultScreen from './ResultsScreen';

const Dashboard = ({ onNavigate, userId }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateSurvey, setShowCreateSurvey] = useState(false);
  const [showRePublishSurvey, setShowRePublishSurvey] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState('dashboard');
  const [activeNav, setActiveNav] = useState('home');
  
  // ✅ Survey Records se result view karne ke liye states
  const [selectedSurveyResultId, setSelectedSurveyResultId] = useState(null);
  
  const [activeSurveys, setActiveSurveys] = useState([]);
  const [surveysLoading, setSurveysLoading] = useState(true);

  // 🔔 Notification State Added
  const [notifications, setNotifications] = useState([]);
  const [showAlertModal, setShowAlertModal] = useState(false);

  const [stats, setStats] = useState([
    { id: 1, label: 'TOTAL SURVEYS', value: 0, icon: '📁', bgColor: '#f0f8f4' },
    { id: 2, label: 'ACTIVE', value: 0, icon: '📡', bgColor: '#f0f8f4' },
    { id: 3, label: 'PENDING', value: 0, icon: '⚠️', bgColor: '#fef5f0', border: true },
    { id: 4, label: 'COMPLETED', value: 0, icon: '✓', bgColor: '#f0f8f4' },
  ]);

  // Debug: Check userId
  useEffect(() => {
    console.log("🔍 Dashboard received userId:", userId);
  }, [userId]);

  /* ================= NOTIFICATIONS POLLING (Every 10s) ================= */
  useEffect(() => {
    if (!userId) return;

    const fetchAlerts = () => {
      fetch(`http://192.168.1.5:5111/api/Survey/getStudentAlerts/${userId}`)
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

  useEffect(() => {
    fetchStats();
    fetchActiveSurveys();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch('http://192.168.1.5:5111/api/Survey/GetAdminStats');
      const data = await res.json();
      if (res.ok) {
        setStats([
          { id: 1, label: 'TOTAL SURVEYS', value: data.totalSurveys || 0, icon: '📁', bgColor: '#f0f8f4' },
          { id: 2, label: 'ACTIVE', value: data.activeSurveys || 0, icon: '📡', bgColor: '#f0f8f4' },
          { id: 3, label: 'PENDING', value: data.pendingSurveys || 0, icon: '⚠️', bgColor: '#fef5f0', border: true },
          { id: 4, label: 'COMPLETED', value: data.completedSurveys || 0, icon: '✓', bgColor: '#f0f8f4' },
        ]);
      }
    } catch (error) {
      console.log('API Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchActiveSurveys = async () => {
    setSurveysLoading(true);
    try {
      const res = await fetch('http://192.168.1.5:5111/api/Survey/getAllRecords');
      const data = await res.json();
      
      let surveysData = Array.isArray(data) ? data : (data.data || data.surveys || []);
      
      const active = surveysData.filter(survey => 
        survey.Status?.toLowerCase() === 'approved' || 
        survey.status?.toLowerCase() === 'active' ||
        survey.Status?.toLowerCase() === 'active'
      );
      
      const formattedSurveys = active.map(survey => ({
        id: survey.SurveyId || survey.surveyId || survey.id,
        title: survey.SurveyTitle || survey.surveyTitle || survey.title || 'Untitled Survey'
      }));
      
      setActiveSurveys(formattedSurveys);
    } catch (error) {
      console.log('Error fetching active surveys:', error);
      setActiveSurveys([]);
    } finally {
      setSurveysLoading(false);
    }
  };

  const filteredSurveys = activeSurveys.filter((survey) =>
    survey.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateSurvey = () => setShowCreateSurvey(true);
  
  const handleHomeClick = () => {
    setCurrentView('dashboard');
    setShowCreateSurvey(false);
    setShowRePublishSurvey(false);
    setActiveNav('home');
  };

  const handleRePublishClick = () => {
    setCurrentView('dashboard');
    setShowCreateSurvey(false);
    setShowRePublishSurvey(true);
    setActiveNav('republish');
  };
  
  const handleApprovalsClick = () => {
    setCurrentView('pendingApprovals');
    setShowCreateSurvey(false);
    setShowRePublishSurvey(false);
    setActiveNav('approvals');
  };
  
  const handleRecordsClick = () => {
    setCurrentView('surveyRecords');
    setShowCreateSurvey(false);
    setShowRePublishSurvey(false);
    setActiveNav('records');
  };

  const handleBackFromCreate = () => {
    setShowCreateSurvey(false);
    setShowRePublishSurvey(false);
    fetchActiveSurveys();
  };

  const renderContent = () => {
    if (showCreateSurvey) {
      return <CreateSurvey onNavigate={handleBackFromCreate} userId={userId} />;
    }

    if (showRePublishSurvey) {
      return <RePublishSurvey onNavigate={handleBackFromCreate} userId={userId} />;
    }
    
    if (currentView === 'pendingApprovals') {
      return <PendingApprovals onBack={() => setCurrentView('dashboard')} />;
    }
    
    if (currentView === 'surveyRecords') {
      return (
        <SurveyRecords 
          onNavigate={(screen) => setCurrentView(screen)} 
          setSelectedSurveyId={setSelectedSurveyResultId} 
        />
      );
    }

    if (currentView === 'resultScreen') {
      return (
        <ResultScreen 
          surveyIdProp={selectedSurveyResultId} 
          onBack={() => setCurrentView('surveyRecords')} 
        />
      );
    }
    
    return (
      <>
        <div className="dashboard-content">
          <section className="stats-section">
            <div className="stats-grid">
              {loading ? <p>Loading Stats...</p> : stats.map((stat) => (
                <div key={stat.id} className={`stat-card ${stat.border ? 'stat-card-bordered' : ''}`} style={{ backgroundColor: stat.bgColor }}>
                  <div className="stat-label">{stat.label}</div>
                  <div className="stat-value">
                    {stat.label === 'ACTIVE' ? activeSurveys.length : stat.value}
                  </div>
                  <div className="stat-icon">{stat.icon}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="search-section">
            <div className="search-container">
              <input 
                type="text" 
                className="search-input" 
                placeholder="Search active surveys..." 
                value={searchQuery} 
                onChange={(e) => setSearchQuery(e.target.value)} 
              />
            </div>
          </section>

          <section className="surveys-section">
            <div className="section-header">
              <h2 className="section-title">Active Surveys</h2>
            </div>
            <div className="surveys-list">
              {surveysLoading ? (
                <p>Loading active surveys...</p>
              ) : filteredSurveys.length === 0 ? (
                <p>No active surveys found</p>
              ) : (
                filteredSurveys.map((survey) => (
                  <div key={survey.id} className="survey-card">
                    <h4 className="survey-title">{survey.title}</h4>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        <button className="fab-button" onClick={handleCreateSurvey}>+</button>
      </>
    );
  };

  return (
    <div className="dashboard-wrapper">
      <div className="dashboard-container">
        <header className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="logo-section" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="logo-icon">📁</div>
            <div className="logo-text">
              <h1 className="app-name">BIIT Survey</h1>
              <p className="app-subtitle">DASHBOARD</p>
            </div>
          </div>

          {/* 🔔 Notification Bell Icon */}
          <div 
            className="notification-bell-container" 
            onClick={() => setShowAlertModal(true)} 
            style={{ cursor: 'pointer', position: 'relative', fontSize: '22px', marginRight: '10px' }}
          >
            🔔 
            {notifications.length > 0 && (
              <span style={{
                position: 'absolute',
                top: '-5px',
                right: '-10px',
                backgroundColor: 'red',
                color: 'white',
                borderRadius: '50%',
                padding: '2px 6px',
                fontSize: '10px',
                fontWeight: 'bold'
              }}>
                {notifications.length}
              </span>
            )}
          </div>
        </header>

        {renderContent()}

        {/* 🔔 Alert Modal Popup */}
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

        <nav className="bottom-nav">
          <button className={`nav-item ${activeNav === 'home' ? 'active' : ''}`} onClick={handleHomeClick}>
            <span className="nav-icon">🏠</span>
            <span>Home</span>
          </button>
          
          <button className={`nav-item ${activeNav === 'republish' ? 'active' : ''}`} onClick={handleRePublishClick}>
            <span className="nav-icon">🔄</span>
            <span>Re-Publish</span>
          </button>

          <button className={`nav-item ${activeNav === 'approvals' ? 'active' : ''}`} onClick={handleApprovalsClick}>
            <span className="nav-icon">⏳</span>
            <span>Approvals</span>
          </button>
          
          <button className={`nav-item ${activeNav === 'records' ? 'active' : ''}`} onClick={handleRecordsClick}>
            <span className="nav-icon">📊</span>
            <span>Records</span>
          </button>
        </nav>
      </div>
    </div>
  );
};

export default Dashboard;