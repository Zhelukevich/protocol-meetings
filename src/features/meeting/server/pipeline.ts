import { summarize } from "./agents/summarize";
import { extractTasks } from "./agents/extract-tasks";
import { verify } from "./agents/verify";

export async function analyze(
  text: string,
  signal = AbortSignal.timeout(90000),
) {
  const stop = new AbortController();
  const combined = AbortSignal.any([signal, stop.signal]);
  try {
    const [summary, tasks] = await Promise.all([
      summarize(text, combined),
      extractTasks(text, combined),
    ]);
    return await verify(text, { ...summary, ...tasks }, combined);
  } finally {
    stop.abort();
  }
}
