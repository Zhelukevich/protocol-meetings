export const error = (message: string, status: number) =>
  Response.json({ message }, { status });
export function validRequest(req: Request) {
  return (
    req.headers.get("content-type")?.split(";")[0] === "application/json" &&
    req.headers.get("sec-fetch-site") !== "cross-site"
  );
}
