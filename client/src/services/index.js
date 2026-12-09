// One function per endpoint in docs/API_CONTRACT.md. Components never call axios directly.
import { http } from './api.js';

export const authService = {
  register: (body) => http.post('/auth/register', body),
  login: (body) => http.post('/auth/login', body),
  me: () => http.get('/auth/me'),
  logout: () => http.post('/auth/logout'),
  forgotPassword: (email) => http.post('/auth/forgot-password', { email }),
  resetPassword: (body) => http.post('/auth/reset-password', body),
  updateProfile: (body) => http.patch('/users/me', body),
  changePassword: (body) => http.patch('/users/me/password', body),
};

export const workspaceService = {
  list: () => http.get('/workspaces'),
  create: (body) => http.post('/workspaces', body),
  join: (inviteCode) => http.post('/workspaces/join', { inviteCode }),
  update: (id, body) => http.patch(`/workspaces/${id}`, body),
  remove: (id) => http.delete(`/workspaces/${id}`),
  regenerateInvite: (id) => http.post(`/workspaces/${id}/invite-code`),
  members: (id) => http.get(`/workspaces/${id}/members`),
  updateMember: (id, memberId, role) => http.patch(`/workspaces/${id}/members/${memberId}`, { role }),
  removeMember: (id, memberId) => http.delete(`/workspaces/${id}/members/${memberId}`),
  dashboard: (id) => http.get(`/workspaces/${id}/dashboard`),
  activity: (id, params) => http.list(`/workspaces/${id}/activity`, params),
};

export const projectService = {
  list: (wid, params) => http.list(`/workspaces/${wid}/projects`, params),
  get: (id) => http.get(`/projects/${id}`),
  create: (wid, body) => http.post(`/workspaces/${wid}/projects`, body),
  update: (id, body) => http.patch(`/projects/${id}`, body),
  setMembers: (id, userIds) => http.put(`/projects/${id}/members`, { userIds }),
};

export const taskService = {
  list: (wid, params) => http.list(`/workspaces/${wid}/tasks`, params),
  get: (id) => http.get(`/tasks/${id}`),
  create: (projectId, body) => http.post(`/projects/${projectId}/tasks`, body),
  update: (id, body) => http.patch(`/tasks/${id}`, body),
  setStatus: (id, status) => http.patch(`/tasks/${id}/status`, { status }),
  remove: (id) => http.delete(`/tasks/${id}`),
  comments: (id) => http.get(`/tasks/${id}/comments`),
  addComment: (id, body) => http.post(`/tasks/${id}/comments`, { body }),
  removeComment: (commentId) => http.delete(`/comments/${commentId}`),
  addAttachment: (id, body) => http.post(`/tasks/${id}/attachments`, body),
  removeAttachment: (id, attachmentId) => http.delete(`/tasks/${id}/attachments/${attachmentId}`),
};

export const milestoneService = {
  list: (wid, params) => http.get(`/workspaces/${wid}/milestones`, params),
  create: (projectId, body) => http.post(`/projects/${projectId}/milestones`, body),
  update: (id, body) => http.patch(`/milestones/${id}`, body),
  remove: (id) => http.delete(`/milestones/${id}`),
};

export const notificationService = {
  list: (params) => http.list('/notifications', params),
  setRead: (id, read) => http.patch(`/notifications/${id}`, { read }),
  readAll: () => http.post('/notifications/read-all'),
};
