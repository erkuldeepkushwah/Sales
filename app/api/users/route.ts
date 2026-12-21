import { onRequestGet, onRequestPatch } from '@/functions/api/users';
import { getMockD1 } from '@/lib/mock-d1';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  return onRequestGet({
    request,
    env: { SALES_DB: getMockD1() },
  });
}

export async function PATCH(request: Request): Promise<Response> {
  return onRequestPatch({
    request,
    env: { SALES_DB: getMockD1() },
  });
}
