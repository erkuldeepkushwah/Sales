import { ADMIN_UID, type SalesUserStatus } from '../../lib/sales-roles';
import { authorize, changeUser, json, listUsers, type PagesContext } from '../../lib/server-sales-auth';

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const actor = await authorize(context);
  if (actor instanceof Response) return actor;
  if (actor.role !== 'admin') return json({ error: 'Admin access required.' }, 403);
  try {
    return json({ users: await listUsers(context.env.SALES_DB) });
  } catch {
    return json({ error: 'Could not load users.' }, 500);
  }
}

export async function onRequestPatch(context: PagesContext): Promise<Response> {
  const actor = await authorize(context);
  if (actor instanceof Response) return actor;
  if (actor.role !== 'admin') return json({ error: 'Admin access required.' }, 403);
  try {
    const raw = await context.request.text();
    if (raw.length > 2000) return json({ error: 'Payload too large.' }, 413);
    const body = JSON.parse(raw) as { id?: unknown; name?: unknown; status?: unknown };
    if (typeof body.id !== 'string' || !body.id || body.id.length > 128) return json({ error: 'Invalid user.' }, 400);
    if (body.id === ADMIN_UID) return json({ error: 'The primary admin cannot be changed or removed.' }, 403);
    const changes: { name?: string; status?: SalesUserStatus } = {};
    if (body.name !== undefined) {
      if (typeof body.name !== 'string' || body.name.trim().length < 2 || body.name.trim().length > 100) return json({ error: 'Enter a valid name.' }, 400);
      changes.name = body.name.trim();
    }
    if (body.status !== undefined) {
      if (body.status !== 'active' && body.status !== 'blocked' && body.status !== 'removed') return json({ error: 'Invalid status.' }, 400);
      changes.status = body.status;
    }
    if (!Object.keys(changes).length) return json({ error: 'No changes provided.' }, 400);
    const user = await changeUser(context.env.SALES_DB, body.id, changes);
    return user ? json({ user }) : json({ error: 'User not found.' }, 404);
  } catch {
    return json({ error: 'Could not update user.' }, 500);
  }
}
