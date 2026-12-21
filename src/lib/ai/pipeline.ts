import { summarize } from "./summarize";
import { extractTasks } from "./extract-tasks";
import { verify } from "./verify";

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
