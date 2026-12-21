import { postJson } from "@/shared/api/postJson";
export function login(code: string) {
  return postJson("/api/session", { code });
}
export async function logout() {
  const response = await fetch("/api/session", { method: "DELETE" });
  if (!response.ok) throw Error("Logout failed");
}
