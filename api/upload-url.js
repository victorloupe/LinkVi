// Libera upload no bucket `logos` só para quem prova a senha da loja (ou do admin).
//
// Fluxo: o painel envia { storeId, password, fileName }. Esta função valida a senha
// pela RPC login_store, confere se o nome do arquivo pertence àquela loja e devolve
// um token de upload assinado (gerado com a service role, que nunca sai do servidor).
// O arquivo em si vai direto do navegador para o Supabase, sem passar pela Vercel.

const SUPABASE_URL = process.env.SUPABASE_URL || "https://lujsstahllhcrkfgjmcw.supabase.co";
const ANON_KEY = process.env.SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx1anNzdGFobGxoY3JrZmdqbWN3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ4OTk2NzMsImV4cCI6MjEwMDQ3NTY3M30.Hz5792fPykt248SHcQBhxKb0yxfZsBLxXUKvXNKuppc";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET = "logos";
const ADMIN_IDS = ["contato@linksvi.com.br", "contato@linkvi.com.br"];

// Aceita tanto a chave nova (sb_secret_...) quanto a legada service_role (JWT).
// A chave nova vai só no header apikey; mandar ela no Authorization falha, pois não é um JWT.
function serviceHeaders() {
  const h = { apikey: SERVICE_KEY, "Content-Type": "application/json" };
  if (SERVICE_KEY.startsWith("eyJ")) h.Authorization = `Bearer ${SERVICE_KEY}`;
  return h;
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function passwordMatches(username, password) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/login_store`, {
    method: "POST",
    headers: {
      apikey: ANON_KEY,
      Authorization: `Bearer ${ANON_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ p_username: username, p_password: password }),
  });
  if (!r.ok) return false;
  const rows = await r.json();
  return Array.isArray(rows) && rows.length > 0 && !!rows[0].id;
}

async function isAuthorized(storeId, password) {
  if (await passwordMatches(storeId, password)) return true;
  // O admin gerencia todas as lojas com a própria senha.
  return passwordMatches(ADMIN_IDS[0], password);
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.status(405).json({ error: "Método não permitido" });
    return;
  }
  if (!SERVICE_KEY) {
    console.error("SUPABASE_SERVICE_ROLE_KEY não configurada na Vercel");
    res.status(500).json({ error: "Upload não configurado no servidor" });
    return;
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const { storeId, password, fileName } = body || {};

  if (typeof storeId !== "string" || typeof password !== "string" || typeof fileName !== "string" ||
      !storeId || !password || storeId.length > 200 || password.length > 200) {
    res.status(400).json({ error: "Dados inválidos" });
    return;
  }

  // O nome precisa seguir o padrão que o painel gera: [prefixo-]<loja>-<timestamp>[-n].<ext>
  // Assim uma loja não consegue gravar o logo.png/favicon do LinksVi nem arquivos de outra loja.
  const namePattern = new RegExp(
    `^(?:catalogo-|carousel-|vaga-|custom-icon-|bg-)?${escapeRegex(storeId)}-\\d{10,}(?:-\\d{1,4})?\\.[A-Za-z0-9]{1,5}$`
  );
  if (!namePattern.test(fileName)) {
    res.status(400).json({ error: "Nome de arquivo inválido" });
    return;
  }

  try {
    if (!(await isAuthorized(storeId, password))) {
      res.status(401).json({ error: "Senha incorreta" });
      return;
    }

    // Sem x-upsert: arquivos existentes nunca são sobrescritos (os nomes já têm timestamp).
    const signRes = await fetch(
      `${SUPABASE_URL}/storage/v1/object/upload/sign/${BUCKET}/${encodeURIComponent(fileName)}`,
      {
        method: "POST",
        headers: serviceHeaders(),
        body: "{}",
      }
    );

    if (!signRes.ok) {
      const detail = await signRes.text();
      console.error("Falha ao assinar upload:", signRes.status, detail);
      res.status(502).json({ error: "Falha ao preparar upload" });
      return;
    }

    const { url } = await signRes.json();
    const token = url ? new URL(url, SUPABASE_URL).searchParams.get("token") : null;
    if (!token) {
      res.status(502).json({ error: "Resposta inesperada do Storage" });
      return;
    }

    res.status(200).json({ path: fileName, token });
  } catch (err) {
    console.error("Erro no upload-url:", err);
    res.status(500).json({ error: "Erro interno" });
  }
}
