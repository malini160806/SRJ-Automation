import { apiClient } from './client.js';

export async function listDepartments(): Promise<string[]> {
  const { data } = await apiClient.get<string[]>('/interviews/departments');
  return data;
}
