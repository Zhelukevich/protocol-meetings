import { protectedMode } from "@/features/auth/server/session";
import { meetingHistory, savedMeeting, type Report } from "@/lib/schemas";
import { database, databaseConfigured } from "@/server/db";

export function historyEnabled() {
  return protectedMode() && databaseConfigured();
}

export async function getMeeting(id: string) {
  const sql = database();
  const [row] = await sql`
    SELECT id, created_at::text AS created_at, report
    FROM meetings WHERE id = ${id}::uuid
  `;
  if (!row) return null;
  return savedMeeting.parse({
    id: row.id,
    createdAt: new Date(row.created_at).toISOString(),
    report: row.report,
  });
}

export async function saveMeeting(id: string, report: Report) {
  const sql = database();
  await sql`
    INSERT INTO meetings (id, report)
    VALUES (${id}::uuid, ${JSON.stringify(report)}::jsonb)
    ON CONFLICT (id) DO NOTHING
  `;
  const meeting = await getMeeting(id);
  if (!meeting) throw new Error("Saved meeting is unavailable");
  return meeting;
}

export async function listMeetings(cursor: string | null) {
  const pageSize = 20;
  const sql = database();
  const rows = await sql`
    SELECT id, created_at::text AS created_at, left(report->>'summary', 240) AS summary
    FROM meetings
    WHERE ${cursor}::uuid IS NULL OR (created_at, id) < (
      SELECT created_at, id FROM meetings WHERE id = ${cursor}::uuid
    )
    ORDER BY created_at DESC, id DESC
    LIMIT ${pageSize + 1}
  `;
  const page = rows.slice(0, pageSize);
  return meetingHistory.parse({
    meetings: page.map((row) => ({
      id: row.id,
      createdAt: new Date(row.created_at).toISOString(),
      summary: row.summary,
    })),
    nextCursor: rows.length > pageSize ? page.at(-1)?.id : null,
  });
}
