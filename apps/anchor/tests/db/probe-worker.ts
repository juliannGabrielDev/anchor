import { eq } from 'drizzle-orm';
import { getDb, schema } from '../../src/lib/server/db/index.js';

interface ProbePayload {
  id: string;
  value: string;
}

function isProbePayload(input: unknown): input is ProbePayload {
  if (!input || typeof input !== 'object') {
    return false;
  }
  const candidate = input as Record<string, unknown>;
  return typeof candidate.id === 'string' && typeof candidate.value === 'string';
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'GET' && url.pathname === '/health') {
      return jsonResponse({ ok: true });
    }

    if (url.pathname !== '/probe') {
      return jsonResponse({ error: 'Not found' }, 404);
    }

    const db = getDb();

    if (request.method === 'POST') {
      const payload: unknown = await request.json();
      if (!isProbePayload(payload) || payload.id.length === 0) {
        return jsonResponse({ error: 'Invalid probe payload' }, 400);
      }
      await db.insert(schema.infrastructureProbe).values({
        id: payload.id,
        value: payload.value,
      });
      return jsonResponse({ id: payload.id, value: payload.value }, 201);
    }

    if (request.method === 'GET') {
      const id = url.searchParams.get('id');
      if (!id) {
        return jsonResponse({ error: 'Missing id parameter' }, 400);
      }
      const rows = await db
        .select()
        .from(schema.infrastructureProbe)
        .where(eq(schema.infrastructureProbe.id, id));
      const row = rows[0];
      if (!row) {
        return jsonResponse({ error: 'Probe not found' }, 404);
      }
      return jsonResponse(row);
    }

    if (request.method === 'PATCH') {
      const payload: unknown = await request.json();
      if (!isProbePayload(payload) || payload.id.length === 0) {
        return jsonResponse({ error: 'Invalid probe payload' }, 400);
      }
      await db
        .update(schema.infrastructureProbe)
        .set({ value: payload.value })
        .where(eq(schema.infrastructureProbe.id, payload.id));
      return jsonResponse({ id: payload.id, value: payload.value });
    }

    return jsonResponse({ error: 'Method not allowed' }, 405);
  },
};
