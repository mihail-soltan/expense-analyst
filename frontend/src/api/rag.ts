import { apiClient } from "./client";

export interface RagQueryResponse {
  answer: string;
  sql?: string;
}

export async function askRagAssistant(
  workspaceId: number,
  question: string
): Promise<RagQueryResponse> {
  const { data } = await apiClient.post<RagQueryResponse>(
    `/rag/${workspaceId}/chat`,
    { question }
  );
  return data;
}