import { apiClient } from "./client";

export interface ReportGenerateResponse {
  status: string;
  recipient: string;
}

export async function generateEmailReport(
  workspaceId: number,
  email?: string
): Promise<ReportGenerateResponse> {
  const formData = new FormData();
  if (email && email.trim()) {
    formData.append("email", email.trim());
  }

  const { data } = await apiClient.post<ReportGenerateResponse>(
    `/report/${workspaceId}/generate`,
    formData
  );
  return data;
}