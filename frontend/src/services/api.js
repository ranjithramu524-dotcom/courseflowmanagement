import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

export const AUTH_TOKEN_KEY = 'courseflow_auth_token';

api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore storage errors
  }
  return config;
});

export const authApi = {
  login: async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    return data;
  },
  registerAccount: async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return data;
  },
  getMe: async () => {
    const { data } = await api.get('/auth/me');
    return data.data;
  },
};

export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data) {
    return {
      message: error.response.data.message || fallback,
      errors: error.response.data.errors || {},
      status: error.response.status,
    };
  }
  return {
    message: error?.message || fallback,
    errors: {},
    status: 0,
  };
}

export const studentApi = {
  getHealth: async () => {
    const { data } = await api.get('/health');
    return data;
  },

  getNextStudentId: async () => {
    const { data } = await api.get('/students/next-id');
    return data.data.nextStudentId;
  },

  getStats: async () => {
    const { data } = await api.get('/students/stats');
    return data.data;
  },

  getStudents: async (params = {}) => {
    const { data } = await api.get('/students', { params });
    return data;
  },

  searchStudents: async (query, params = {}) => {
    const { data } = await api.get('/students/search', {
      params: { q: query, ...params },
    });
    return data;
  },

  getStudentById: async (id) => {
    const { data } = await api.get(`/students/${encodeURIComponent(id)}`);
    return data.data;
  },

  createStudent: async (formData) => {
    const { data } = await api.post('/students', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  updateStudent: async (id, formData) => {
    const { data } = await api.put(`/students/${encodeURIComponent(id)}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  updateStudentStatus: async (id, status) => {
    const { data } = await api.patch(`/students/${encodeURIComponent(id)}/status`, { status });
    return data;
  },

  deleteStudent: async (id) => {
    const { data } = await api.delete(`/students/${encodeURIComponent(id)}`);
    return data;
  },
};

export const hubApi = {
  // 1. Resume Builder
  getResume: async (studentId) => {
    const { data } = await api.get(`/hub/resumes/${encodeURIComponent(studentId)}`);
    return data.data;
  },
  saveResume: async (studentId, payload) => {
    const { data } = await api.put(`/hub/resumes/${encodeURIComponent(studentId)}`, payload);
    return data;
  },

  // 2. Skill Assessment
  getAssessmentTopics: async () => {
    const { data } = await api.get('/hub/assessments/topics');
    return { topics: data.data, meta: data.meta || {} };
  },
  startAssessment: async (topicId) => {
    const { data } = await api.get(`/hub/assessments/topics/${encodeURIComponent(topicId)}/start`);
    return data.data;
  },
  submitAssessment: async (payload) => {
    const { data } = await api.post('/hub/assessments/submit', payload);
    return data;
  },
  getAssessmentHistory: async (studentId = '') => {
    const { data } = await api.get('/hub/assessments/history', {
      params: studentId ? { studentId } : {},
    });
    return data.data;
  },

  // 3. Course Recommendations
  getCourseRecommendations: async (params = {}) => {
    const { data } = await api.get('/hub/courses/recommendations', { params });
    return data.data;
  },
  saveCareerPreferences: async (payload) => {
    const { data } = await api.post('/hub/courses/save', payload);
    return data;
  },

  // 4. Alumni Network
  getAlumniDirectory: async (params = {}) => {
    const { data } = await api.get('/hub/alumni', { params });
    return data.data;
  },
  createAlumni: async (payload) => {
    const { data } = await api.post('/hub/alumni', payload);
    return data;
  },
  requestMentorship: async (payload) => {
    const { data } = await api.post('/hub/alumni/connect', payload);
    return data;
  },
  updateMentorshipStatus: async (requestId, status) => {
    const { data } = await api.patch(`/hub/alumni/requests/${requestId}`, { status });
    return data;
  },

  // 5. Event Certificates
  getCertificates: async (studentId = '') => {
    const { data } = await api.get('/hub/certificates', {
      params: studentId ? { studentId } : {},
    });
    return data.data;
  },
  issueCertificate: async (payload) => {
    const { data } = await api.post('/hub/certificates', payload);
    return data;
  },
  deleteCertificate: async (id) => {
    const { data } = await api.delete(`/hub/certificates/${id}`);
    return data;
  },
};

export const systemsApi = {
  // 1. Student Digital Portfolio
  getPortfolio: async (idOrSlug) => {
    const { data } = await api.get(`/systems/portfolio/${encodeURIComponent(idOrSlug)}`);
    return data.data;
  },
  savePortfolio: async (studentId, payload) => {
    const { data } = await api.put(`/systems/portfolio/${encodeURIComponent(studentId)}`, payload);
    return data;
  },

  // 2. Placement Tracking System
  getPlacementsOverview: async (params = {}) => {
    const { data } = await api.get('/systems/placements', { params });
    return data.data;
  },
  createPlacementDrive: async (payload) => {
    const { data } = await api.post('/systems/placements/drives', payload);
    return data;
  },
  applyToDrive: async (payload) => {
    const { data } = await api.post('/systems/placements/apply', payload);
    return data;
  },
  updateApplication: async (id, payload) => {
    const { data } = await api.patch(`/systems/placements/applications/${id}`, payload);
    return data;
  },

  // 3. Smart Document Verification
  getDocuments: async (params = {}) => {
    const { data } = await api.get('/systems/documents', { params });
    return data.data;
  },
  uploadDocument: async (formData) => {
    const { data } = await api.post('/systems/documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  reviewDocument: async (id, payload) => {
    const { data } = await api.patch(`/systems/documents/${id}/review`, payload);
    return data;
  },
  deleteDocument: async (id) => {
    const { data } = await api.delete(`/systems/documents/${id}`);
    return data;
  },

  // 4. Smart Reminder System
  getReminders: async (params = {}) => {
    const { data } = await api.get('/systems/reminders', { params });
    return data.data;
  },
  createReminder: async (payload) => {
    const { data } = await api.post('/systems/reminders', payload);
    return data;
  },
  generateSmartReminders: async (studentId) => {
    const { data } = await api.post(`/systems/reminders/generate-smart/${encodeURIComponent(studentId)}`);
    return data;
  },
  updateReminder: async (id, payload) => {
    const { data } = await api.patch(`/systems/reminders/${id}`, payload);
    return data;
  },
  deleteReminder: async (id) => {
    const { data } = await api.delete(`/systems/reminders/${id}`);
    return data;
  },
};

export default api;
