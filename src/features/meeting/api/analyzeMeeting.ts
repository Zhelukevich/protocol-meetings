import { postJson } from "@/shared/api/postJson";
import { analysisResponse } from "@/lib/schemas";
export async function analyzeMeeting(text: string, meetingId?: string) {
  const response = await postJson("/api/analyze", { text, meetingId });
  if (!response.ok) return response;
  const { id, ...report } = analysisResponse.parse(response.body);
  return { ok: true, report, id } as const;
}
