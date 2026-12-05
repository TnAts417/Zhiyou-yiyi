import { investigate, ZhihuSearchError } from "../../../lib/zhihu";
import { locations } from "../../../lib/locations";
import { serviceError, modelSignal } from "../../../lib/ai";

export async function POST(request: Request) {
  const input = await request.json().catch(() => null);
  if (!input || !["guided","quick","deep"].includes(input.depth) || !locations.some(p => p.id === input.place)
      || ["topic","argument","context","keywords"].some(key => typeof input[key] !== "string" || input[key].length > 6000)
      || (input.depth === "deep" && !input.keywords.trim())) {
    return Response.json({error:"请选择调查地点，深度调查需要关键词。"}, {status:400});
  }
  try {
    return Response.json(await investigate(input,undefined,modelSignal(request.signal)));
  } catch (error) {
    if (error instanceof ZhihuSearchError) return Response.json({error:error.message,query:error.query,place:error.place}, {status:error.status});
    return serviceError(error);
  }
}
