import { z } from "zod";

export const limit = 60000;
export const meetingId = z.uuid();
export const input = z.object({
  text: z.string().max(limit).trim().min(1),
  meetingId: meetingId.optional(),
});
const phrase = z.string().trim().min(1);
export const summary = z.object({ summary: phrase });
export const tasks = z.object({
  tasks: z.array(
    z.object({
      title: phrase,
      assignee: phrase.nullable(),
      deadline: phrase.nullable(),
      evidence: phrase,
    }),
  ),
});
export const result = summary.extend(tasks.shape);
export const analysisResponse = result.extend({ id: meetingId.optional() });
const meetingMetadata = z.object({
  id: meetingId,
  createdAt: z.iso.datetime(),
});
export const savedMeeting = meetingMetadata.extend({ report: result });
export const meetingHistory = z.object({
  meetings: z.array(meetingMetadata.extend(summary.shape)),
  nextCursor: meetingId.nullable(),
});
export type Report = z.infer<typeof result>;
export type SavedMeeting = z.infer<typeof savedMeeting>;
export type MeetingHistory = z.infer<typeof meetingHistory>;
