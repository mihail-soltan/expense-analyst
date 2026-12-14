import { apiClient } from "./client";

export interface RagQueryResponse {
  output?: string;
  answer?: string;
  status?: string;
  sql?: string;
}

export async function askRagAssistant(
  workspaceId: number,
  query: string
): Promise<string> {
  const { data } = await apiClient.post<RagQueryResponse>(
    `/rag/${workspaceId}/chat`,
    { query }
  );
  return data.output ?? data.answer ?? "";
}