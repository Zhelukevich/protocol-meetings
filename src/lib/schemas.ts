import { z } from "zod";

export const limit = 60000;
export const input = z.object({ text: z.string().max(limit).trim().min(1) });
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
export type Report = z.infer<typeof result>;
