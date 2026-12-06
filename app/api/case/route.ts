import { dossierCase as featuredCase } from "../../../features/ui-skeleton/live-case";

export function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (id && id !== featuredCase.id) return Response.json({ error: "案件不存在" }, { status: 404 });
  return Response.json(id ? featuredCase : [featuredCase]);
}
