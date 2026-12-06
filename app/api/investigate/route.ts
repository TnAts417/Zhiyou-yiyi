import {logStage,traceRequest} from '../../../lib/runtime-trace'
import {investigationRequest} from '../../../lib/investigation-input';
import {handleInvestigation} from '../../../lib/investigation-analysis';
import { investigate, ZhihuSearchError } from "../../../lib/zhihu";
import { locations } from "../../../lib/locations";
import { serviceError, modelSignal } from "../../../lib/ai";

export function POST(request:Request) {
  return traceRequest('investigate',request,()=>handle(request))
}

async function handle(request: Request) {
  const input = await request.json().catch(() => null);
  if(input?.operation){
    const parsed=investigationRequest.safeParse(input);
    if(!parsed.success)return Response.json({error:'请检查本次调查的目标和材料。'},{status:400});
    const data=parsed.data;
    if(data.place==='counterexample'&&!data.target?.text&&!data.argument.trim())
      return Response.json({error:'请选择或填写要查证的论点。'},{status:400});
    try{
      const result=await handleInvestigation(data,modelSignal(request.signal));
      if('status' in result)logStage(data.operation,{kind:result.status});
      return Response.json(result);
    }
    catch(error){
      if(error instanceof ZhihuSearchError)return Response.json({error:error.message,query:error.query},{status:error.status});
      return serviceError(error);
    }
  }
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
