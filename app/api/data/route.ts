import { onRequestDelete, onRequestGet, onRequestPost } from '@/functions/api/data';
import { getMockD1 } from '@/lib/mock-d1';

export const dynamic = 'force-dynamic';

function getEnv() {
  return { SALES_DB: getMockD1() };
}

export async function GET(request: Request): Promise<Response> {
  return onRequestGet({ request, env: getEnv() });
}

export async function POST(request: Request): Promise<Response> {
  return onRequestPost({ request, env: getEnv() });
}

export async function DELETE(request: Request): Promise<Response> {
  return onRequestDelete({ request, env: getEnv() });
}
