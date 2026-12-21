import { allowed } from "../../../server/rate-limit";
import { example, demoReport } from "../example";
import { analyze } from "./pipeline";

export async function analyzeMeeting(
  text: string,
  sessionId: string,
  signal: AbortSignal,
) {
  if (!process.env.DEEPSEEK_API_KEY) {
    return text === example ? demoReport : "demo-only";
  }
  if (!(await allowed("session", sessionId))) return "session-limit";
  if (!(await allowed("team", "all"))) return "team-limit";
  return analyze(text, signal);
}
