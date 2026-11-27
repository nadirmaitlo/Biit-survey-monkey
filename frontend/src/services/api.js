// src/services/api.js
// BiitSurveyMonkey Centralized API Service

// ===== CONFIGURATION =====
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5111/api';
const API_TIMEOUT = parseInt(process.env.REACT_APP_API_TIMEOUT) || 30000;

console.log('🔗 API URL:', API_BASE_URL);

// ===== HELPER: Fetch with Timeout =====
const fetchWithTimeout = (url, options = {}, timeout = API_TIMEOUT) => {
  return Promise.race([
    fetch(url, options),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Request timeout')), timeout)
    )
  ]);
};

// Helper function to handle response errors safely
const handleResponse = async (response) => {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error || `HTTP error! status: ${response.status}`);
  }
  return data;
};


// ==========================================
// 1. AUTHENTICATION ENDPOINTS
// ==========================================

export const loginUser = async (userId, password, role) => {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ userId: userId.trim(), password, role: role.toLowerCase() }),
    });

    const data = await handleResponse(response);
    if (data.success) {
      localStorage.setItem('user', JSON.stringify(data));
      localStorage.setItem('token', data.userId);
      localStorage.setItem('loginTime', new Date().toISOString());
      return data;
    } else {
      throw new Error(data.message || 'Login unsuccessful');
    }
  } catch (error) {
    console.error('❌ Login Error:', error.message);
    throw error;
  }
};

export const getAllUsers = async () => {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/auth/getAllUsers`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('❌ Get Users Error:', error.message);
    throw error;
  }
};


// ==========================================
// 2. SURVEY MANAGEMENT ENDPOINTS
// ==========================================

export const publishSurvey = async (payload) => {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/Survey/publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('❌ Publish Survey Error:', error.message);
    throw error;
  }
};

export const getSurveyHistory = async () => {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/Survey/history`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      credentials: 'include',
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('❌ Get Survey History Error:', error.message);
    throw error;
  }
};

export const submitSurveyResponse = async (submissionPayload) => {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/Survey/submitSurveyResponse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(submissionPayload),
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('❌ Submit Response Error:', error.message);
    throw error;
  }
};

export const getMySurveys = async (userType, department) => {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/Survey/GetMySurveys?userType=${userType}&department=${department}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      credentials: 'include',
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('❌ Get My Surveys Error:', error.message);
    throw error;
  }
};

export const getAdminStats = async () => {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/Survey/GetAdminStats`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      credentials: 'include',
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('❌ Get Admin Stats Error:', error.message);
    throw error;
  }
};

export const updateSurveyStatus = async (surveyId, status) => {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/Survey/updateStatus`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ surveyId, status }),
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('❌ Update Status Error:', error.message);
    throw error;
  }
};

export const getSurveysByStatus = async (status) => {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/Survey/getByStatus?status=${status}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      credentials: 'include',
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('❌ Get By Status Error:', error.message);
    throw error;
  }
};

export const getAllSurveyRecords = async () => {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/Survey/getAllRecords`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      credentials: 'include',
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('❌ Get All Records Error:', error.message);
    throw error;
  }
};

export const getUserSurveys = async (userId) => {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/Survey/getUserSurveys/${userId}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      credentials: 'include',
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('❌ Get User Surveys Error:', error.message);
    throw error;
  }
};

export const getSurveyQuestions = async (surveyId) => {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/Survey/getSurveyQuestions/${surveyId}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      credentials: 'include',
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('❌ Get Survey Questions Error:', error.message);
    throw error;
  }
};

export const checkAndUpdateExpiredSurveys = async () => {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/Survey/checkAndUpdateExpiredSurveys`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      credentials: 'include',
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('❌ Expired Check Error:', error.message);
    throw error;
  }
};


// ==========================================
// 3. ALERT & NOTIFICATION ENDPOINTS
// ==========================================

export const saveAlertSettings = async (alertPayload) => {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/Survey/saveAlertSettings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(alertPayload),
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('❌ Save Alert Error:', error.message);
    throw error;
  }
};

export const getStudentAlerts = async (userId) => {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/Survey/getStudentAlerts/${userId}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      credentials: 'include',
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('❌ Get Alerts Error:', error.message);
    throw error;
  }
};


// ==========================================
// 4. UTILITY & LOCALSTORAGE HELPERS
// ==========================================

export const getCurrentUser = () => {
  try {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  } catch (error) {
    console.error('Error parsing user:', error);
    return null;
  }
};

export const isUserAuthenticated = () => {
  return localStorage.getItem('user') !== null;
};

export const getUserToken = () => {
  return localStorage.getItem('token');
};

export const logoutUser = () => {
  console.log('🚪 Logging out user...');
  localStorage.removeItem('user');
  localStorage.removeItem('token');
  localStorage.removeItem('loginTime');
};

export const clearAllStorage = () => {
  localStorage.clear();
  sessionStorage.clear();
};

console.log('✅ Centralized API Service Loaded Successfully');