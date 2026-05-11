import axios from 'axios';
import type { Category, ImageInfo, Topic, VotePayload, OverviewStats, ImageStats, AdminImage } from '../types';

const api = axios.create({ baseURL: '/api' });

// ===== 公开接口 =====
export const getCategories = () => api.get<{ data: Category[] }>('/categories');
export const getRandomImages = (categoryId?: number) =>
  api.get<{ data: { left: ImageInfo; right: ImageInfo } }>('/images/random', {
    params: categoryId ? { category_id: categoryId } : {},
  });
export const getTopics = () => api.get<{ data: Topic[] }>('/topics');
export const getTopicDetail = (id: number) => api.get<{ data: Topic & { images: ImageInfo[] } }>(`/topics/${id}`);
export const getTopicCompare = (id: number) =>
  api.get<{ data: { topic: Topic; left: ImageInfo; right: ImageInfo } }>(`/topics/${id}/compare`);
export const submitVote = (payload: VotePayload) => api.post('/votes', payload);
export const getPublicSettings = () => api.get<{ data: { default_question: string } }>('/settings/public');

// ===== 管理接口 =====
const adminApi = axios.create({ baseURL: '/api/admin' });

adminApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

adminApi.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 || err.response?.status === 403) {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_username');
      window.location.href = '/admin/login';
    }
    return Promise.reject(err);
  }
);

export const adminLogin = (username: string, password: string) =>
  adminApi.post<{ data: { token: string; username: string } }>('/login', { username, password });

export const getOverviewStats = () => adminApi.get<{ data: OverviewStats }>('/stats/overview');
export const getImageStats = () => adminApi.get<{ data: ImageStats[] }>('/stats/by-image');
export const getTopImages = () => adminApi.get<{ data: ImageStats[] }>('/stats/top-images');

export const getAdminImages = (params?: { page?: number; pageSize?: number; category_id?: number }) =>
  adminApi.get<{ data: { list: AdminImage[]; total: number; page: number; pageSize: number } }>('/images', { params });

export const uploadImage = (formData: FormData) =>
  adminApi.post('/images', formData, { headers: { 'Content-Type': 'multipart/form-data' } });

export const deleteImage = (id: number) => adminApi.delete(`/images/${id}`);

export const getAdminCategories = () => adminApi.get<{ data: (Category & { image_count: number })[] }>('/categories');
export const createCategory = (data: { name: string; description?: string }) =>
  adminApi.post('/categories', data);
export const updateCategory = (id: number, data: { name: string; description?: string }) =>
  adminApi.put(`/categories/${id}`, data);
export const deleteCategory = (id: number) => adminApi.delete(`/categories/${id}`);

export const getAdminTopics = () => adminApi.get<{ data: Topic[] }>('/topics');
export const createTopic = (data: { title: string; question_text?: string; image_ids: number[] }) =>
  adminApi.post('/topics', data);
export const updateTopic = (id: number, data: { title: string; question_text?: string; image_ids: number[] }) =>
  adminApi.put(`/topics/${id}`, data);
export const deleteTopic = (id: number) => adminApi.delete(`/topics/${id}`);

export const updateSettings = (key: string, value: string) => adminApi.put('/settings', { key, value });
export const getAdminSettings = () => adminApi.get<{ data: { setting_key: string; setting_value: string }[] }>('/settings');
