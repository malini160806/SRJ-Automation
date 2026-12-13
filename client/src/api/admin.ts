import { adminApiClient, apiClient, API_BASE_URL } from './client.js';
import type {
  AdminCandidateDetailResponse,
  AdminCandidateListResponse,
  AdminStatsResponse,
} from '../types.js';

export interface AdminLoginResponse {
  accessToken: string;
  admin: { id: string; email: string; name: string };
}

export async function adminLogin(email: string, password: string): Promise<AdminLoginResponse> {
  const { data } = await apiClient.post<AdminLoginResponse>('/admin/auth/login', { email, password });
  return data;
}

export interface ListCandidatesParams {
  search?: string;
  department?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export async function listCandidates(params: ListCandidatesParams): Promise<AdminCandidateListResponse> {
  const { data } = await adminApiClient.get<AdminCandidateListResponse>('/admin/candidates', { params });
  return data;
}

export async function getCandidateDetail(candidateId: string): Promise<AdminCandidateDetailResponse> {
  const { data } = await adminApiClient.get<AdminCandidateDetailResponse>(`/admin/candidates/${candidateId}`);
  return data;
}

export async function getStats(): Promise<AdminStatsResponse> {
  const { data } = await adminApiClient.get<AdminStatsResponse>('/admin/stats');
  return data;
}

export function getExportUrl(format: 'csv' | 'excel'): string {
  return `${API_BASE_URL}/admin/export/${format}`;
}

export async function downloadExport(format: 'csv' | 'excel'): Promise<void> {
  const response = await adminApiClient.get(`/admin/export/${format}`, { responseType: 'blob' });
  const blob = new Blob([response.data]);
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', format === 'csv' ? 'candidate-answers.csv' : 'candidate-answers.xlsx');
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
