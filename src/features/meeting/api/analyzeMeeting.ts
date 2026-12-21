import { postJson } from "@/shared/api/postJson";
import { result } from "@/lib/schemas";
export async function analyzeMeeting(text: string) {
  const response = await postJson("/api/analyze", { text });
  if (!response.ok) return response;
  return { ok: true, report: result.parse(response.body) } as const;
}
