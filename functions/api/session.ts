import { authorize, json, type PagesContext } from '../../lib/server-sales-auth';

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const user = await authorize(context, true);
  if (user instanceof Response) return user;
  return json({ user });
}
