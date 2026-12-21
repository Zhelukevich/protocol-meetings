export const privateJson = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
export const error = (message: string, status: number) =>
  privateJson({ message }, status);
export function validRequest(req: Request) {
  return (
    req.headers.get("content-type")?.split(";")[0] === "application/json" &&
    req.headers.get("sec-fetch-site") !== "cross-site"
  );
}
