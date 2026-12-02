import { api } from '../services/api';

export const getApplications = () => api('/applications');
export const createApplication = data => api('/applications', { method: 'POST', body: JSON.stringify(data) });

export function uploadDocument(file, type, applicationId) {
  const body = new FormData();
  body.append('file', file);
  body.append('type', type);
  if (applicationId) body.append('applicationId', applicationId);
  return api('/documents', { method: 'POST', body });
}
