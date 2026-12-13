import { apiClient } from './client.js';
import type { RegisterResponse } from '../types.js';

export interface RegisterCandidatePayload {
  fullName: string;
  registrationNumber: string;
  mobileNumber: string;
  email: string;
  department: string;
}

export async function registerCandidate(payload: RegisterCandidatePayload): Promise<RegisterResponse> {
  const { data } = await apiClient.post<RegisterResponse>('/candidates/register', payload);
  return data;
}
