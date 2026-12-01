const projects = new Set(['in-mates', 'em-depilacion', 'lm-tienda-deco']);
const snapshotSql = `
  SELECT p.base_count AS base, p.revision,
    (SELECT COUNT(*) FROM votes WHERE project_id = p.id) AS votes,
    EXISTS(SELECT 1 FROM votes WHERE project_id = p.id AND visitor_id = ?) AS liked
  FROM projects p WHERE p.id = ?
`;

function json(data, status, headers) {
  return Response.json(data, {status, headers});
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const project = /^\/api\/likes\/([a-z-]+)$/.exec(url.pathname)?.[1];
    const headers = new Headers({'Cache-Control': 'no-store'});
    if (!projects.has(project)) return json({error: 'Proyecto desconocido'}, 404, headers);
    if (request.method !== 'PUT' && request.method !== 'GET') {
      headers.set('Allow', 'GET, PUT');
      return json({error: 'Método no permitido'}, 405, headers);
    }

    let liked;
    if (request.method === 'PUT') {
      if (request.headers.get('Origin') !== url.origin ||
          !request.headers.get('Content-Type')?.startsWith('application/json')) {
        return json({error: 'Origen no autorizado'}, 403, headers);
      }
      try {
        const body = await request.text();
        if (body.length > 1024) return json({error: 'Datos inválidos'}, 400, headers);
        liked = JSON.parse(body)?.liked;
      } catch {
        return json({error: 'Datos inválidos'}, 400, headers);
      }
      if (typeof liked !== 'boolean') return json({error: 'Estado inválido'}, 400, headers);
    }

    let id = /(?:^|;\s*)talo_session=([a-f0-9]{48})(?:;|$)/.exec(request.headers.get('Cookie') || '')?.[1];
    if (!id) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(24)), byte => byte.toString(16).padStart(2, '0')).join('');
      const secure = url.protocol === 'https:' ? '; Secure' : '';
      headers.set('Set-Cookie', 'talo_session=' + id + '; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax' + secure);
    }
    try {
      const select = env.DB.prepare(snapshotSql).bind(id, project);
      let row;
      if (request.method === 'PUT') {
        const update = env.DB.prepare(liked
          ? 'INSERT OR IGNORE INTO votes(project_id,visitor_id) VALUES(?,?)'
          : 'DELETE FROM votes WHERE project_id=? AND visitor_id=?').bind(project, id);
        const [, result] = await env.DB.batch([update, select]);
        row = result.results[0];
      } else {
        row = await select.first();
      }
      if (!row) return json({error: 'Proyecto sin configurar'}, 503, headers);
      return json({...row, liked: Boolean(row.liked), total: row.base + row.votes, refreshMs: 15000}, 200, headers);
    } catch (error) {
      console.error(error);
      return json({error: 'Servicio temporalmente no disponible'}, 503, headers);
    }
  }
};
