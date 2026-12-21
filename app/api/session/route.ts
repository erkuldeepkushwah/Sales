import { onRequestGet } from '@/functions/api/session';
import { getMockD1 } from '@/lib/mock-d1';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  return onRequestGet({
    request,
    env: { SALES_DB: getMockD1() },
  });
}
