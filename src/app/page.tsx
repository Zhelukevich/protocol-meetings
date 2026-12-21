import { connection } from "next/server";
import { session, protectedMode } from "@/features/auth/server/session";
import { historyEnabled } from "@/features/meeting/server/history";
import MeetingWorkspace from "@/features/meeting/components/MeetingWorkspace";
export default async function Page() {
  await connection();
  return (
    <MeetingWorkspace
      initialAccess={Boolean(await session())}
      gated={protectedMode()}
      demo={!process.env.DEEPSEEK_API_KEY}
      historyEnabled={historyEnabled()}
    />
  );
}
