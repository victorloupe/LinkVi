// Keep-alive do Supabase.
// O plano Free pausa o projeto após 7 dias sem atividade. Este endpoint é chamado
// diariamente pelo Vercel Cron (ver "crons" em vercel.json) e faz uma consulta
// real ao banco, o que conta como atividade e impede a pausa.

const SUPABASE_URL = process.env.SUPABASE_URL || "https://lujsstahllhcrkfgjmcw.supabase.co";
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx1anNzdGFobGxoY3JrZmdqbWN3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ4OTk2NzMsImV4cCI6MjEwMDQ3NTY3M30.Hz5792fPykt248SHcQBhxKb0yxfZsBLxXUKvXNKuppc";

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/stores?select=id&limit=1`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
    });

    const ok = response.ok;
    res.status(ok ? 200 : 502).json({
      ok,
      status: response.status,
      checkedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Keep-alive falhou:', err);
    res.status(500).json({ ok: false, error: String(err) });
  }
}
