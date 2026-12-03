import { chatSafety } from "../../../lib/server/chat";
import { errorResponse, jsonResponse } from "../../../lib/server/errors";
import { readJsonBody, validateChatRequest } from "../../../lib/server/validation";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request): Promise<Response> {
  try { return jsonResponse(await chatSafety(validateChatRequest(await readJsonBody(request)))); }
  catch (error) { return errorResponse(error); }
}
