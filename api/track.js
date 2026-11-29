// Recebe cliques/visitas da página pública no MESMO domínio (via
// navigator.sendBeacon) e repassa para a RPC track_view_or_click no Supabase.
//
// Por quê: o clique era enviado direto ao Supabase com fetch keepalive. Por ser
// outro domínio com cabeçalhos próprios (apikey, JSON), o navegador precisa de
// uma checagem CORS antes, e vários navegadores descartam requisições keepalive
// que dependem dessa checagem — os cliques se perdiam sem nenhum erro.
const SUPABASE_URL = process.env.SUPABASE_URL || "https://lujsstahllhcrkfgjmcw.supabase.co";
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx1anNzdGFobGxoY3JrZmdqbWN3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ4OTk2NzMsImV4cCI6MjEwMDQ3NTY3M30.Hz5792fPykt248SHcQBhxKb0yxfZsBLxXUKvXNKuppc";

const clip = (v, max) => (v === undefined || v === null ? null : String(v).slice(0, max));

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).end();
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = null; }
  }
  if (!body || typeof body !== 'object') {
    res.status(400).end();
    return;
  }

  const action = body.p_action === 'view' ? 'view' : body.p_action === 'click' ? 'click' : null;
  const storeId = clip(body.p_store_id, 120);
  if (!action || !storeId) {
    res.status(400).end();
    return;
  }

  const params = {
    p_store_id: storeId,
    p_action: action,
    p_today_str: clip(body.p_today_str, 10),
    p_link_index: clip(body.p_link_index, 120),
    p_referrer: clip(body.p_referrer, 60)
  };

  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/track_view_or_click`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(params)
    });
    res.status(r.ok ? 204 : 502).end();
  } catch (e) {
    res.status(502).end();
  }
}
