import { api } from './api';

export interface Project {
  id: string;
  title: string;
  canvasData: any;
  thumbnailUrl?: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectComment {
  id: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export const getProjects = async (): Promise<Project[]> => {
  const response = await api.get('/projects');
  return response.data;
};

export const getProjectById = async (id: string): Promise<Project> => {
  const response = await api.get(`/projects/${id}`);
  return response.data;
};

export const getSharedProject = async (token: string): Promise<Project> => {
  const response = await api.get(`/projects/shared/${token}`);
  return response.data;
};

export const createProject = async (data: { title?: string; width?: number; height?: number }): Promise<Project> => {
  const response = await api.post('/projects', data);
  return response.data;
};

export const updateProject = async (id: string, data: Partial<Project>): Promise<Project> => {
  const response = await api.put(`/projects/${id}`, data);
  return response.data;
};

export const updateSharedProject = async (
  token: string,
  data: Pick<Project, 'canvasData'> & { thumbnailUrl?: string },
): Promise<Pick<Project, 'id' | 'updatedAt'>> => {
  const response = await api.put(`/projects/shared/${token}`, data);
  return response.data;
};

export const getSharedProjectComments = async (token: string): Promise<ProjectComment[]> => {
  const response = await api.get(`/projects/shared/${encodeURIComponent(token)}/comments`);
  return response.data;
};

export const createSharedProjectComment = async (
  token: string,
  data: { authorName: string; content: string },
): Promise<ProjectComment> => {
  const response = await api.post(
    `/projects/shared/${encodeURIComponent(token)}/comments`,
    data,
  );
  return response.data;
};

export const getProjectComments = async (projectId: string): Promise<ProjectComment[]> => {
  const response = await api.get(`/projects/${projectId}/comments`);
  return response.data;
};

export const createProjectComment = async (
  projectId: string,
  data: { authorName: string; content: string },
): Promise<ProjectComment> => {
  const response = await api.post(`/projects/${projectId}/comments`, data);
  return response.data;
};

export const enableProjectSharing = async (id: string): Promise<{ shareToken: string }> => {
  const response = await api.post(`/projects/${id}/share`);
  return response.data;
};

export const disableProjectSharing = async (id: string): Promise<void> => {
  await api.delete(`/projects/${id}/share`);
};

export const deleteProject = async (id: string): Promise<void> => {
  await api.delete(`/projects/${id}`);
};
