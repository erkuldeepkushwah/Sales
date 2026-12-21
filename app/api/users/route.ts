import { onRequestGet, onRequestPatch } from '@/functions/api/users';
import { getMockD1 } from '@/lib/mock-d1';

export const dynamic = 'force-dynamic';

function getEnv() {
  return { SALES_DB: getMockD1() };
}

export async function GET(request: Request): Promise<Response> {
  return onRequestGet({ request, env: getEnv() });
}

export async function PATCH(request: Request): Promise<Response> {
  return onRequestPatch({ request, env: getEnv() });
}
