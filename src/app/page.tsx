import { connection } from "next/server";
import { session, protectedMode } from "@/lib/access";
import Workspace from "@/components/Workspace";
export default async function Page() {
  await connection();
  return (
    <Workspace
      initialAccess={Boolean(await session())}
      gated={protectedMode()}
      demo={!process.env.DEEPSEEK_API_KEY}
    />
  );
}
