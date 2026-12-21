export async function postJson(url: string, data: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(105000),
  });
  const body: unknown = await response.json();
  if (!response.ok) {
    if (
      !body ||
      typeof body !== "object" ||
      !("message" in body) ||
      typeof body.message !== "string"
    )
      throw Error("Invalid error response");
    return {
      ok: false,
      status: response.status,
      message: body.message,
    } as const;
  }
  return { ok: true, body } as const;
}
