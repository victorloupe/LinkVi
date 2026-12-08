// Avisos da "Minha agenda" com o app fechado (Web Push).
//
// GET  /api/push            → { key } chave pública VAPID, para o celular ativar os avisos.
// POST /api/push {id, kind} → avisa o profissional do horário `id`.
//      kind = "novo" (cliente pediu / dono marcou) ou "cancelado".
//
// Quem chama é a página de agendamento (e o painel) logo depois de criar ou cancelar.
// Não confia em quem chamou: a função booking_push_claim do banco confere se o
// horário é mesmo recente (até 15 min), marca como avisado (nunca avisa duas vezes)
// e devolve os celulares do profissional. Os dados do aviso saem do banco.
//
// Variáveis na Vercel: SUPABASE_SERVICE_ROLE_KEY, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY.
// Criptografia do push feita aqui mesmo (RFC 8291 aes128gcm + VAPID RFC 8292),
// sem pacote externo.

import crypto from "node:crypto";

const SUPABASE_URL = process.env.SUPABASE_URL || "https://lujsstahllhcrkfgjmcw.supabase.co";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const VAPID_PUBLIC = (process.env.VAPID_PUBLIC_KEY || "").trim();
const VAPID_PRIVATE = (process.env.VAPID_PRIVATE_KEY || "").trim();

const b64u = (buf) => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s) => Buffer.from(String(s).replace(/-/g, "+").replace(/_/g, "/"), "base64");

function hkdf(salt, ikm, info, len) {
  const prk = crypto.createHmac("sha256", salt).update(ikm).digest();
  return crypto.createHmac("sha256", prk).update(Buffer.concat([info, Buffer.from([1])])).digest().subarray(0, len);
}

// RFC 8291: cifra a mensagem para o celular (p256dh + auth da inscrição).
// `fixed` só existe para conferir com o exemplo da RFC nos testes.
export function encryptPayload(payload, p256dh, authSecret, fixed) {
  const uaPublic = unb64u(p256dh), auth = unb64u(authSecret);
  const ecdh = crypto.createECDH("prime256v1");
  if (fixed && fixed.asPrivate) ecdh.setPrivateKey(unb64u(fixed.asPrivate)); else ecdh.generateKeys();
  const asPublic = ecdh.getPublicKey();
  const shared = ecdh.computeSecret(uaPublic);
  const ikm = hkdf(auth, shared, Buffer.concat([Buffer.from("WebPush: info\0"), uaPublic, asPublic]), 32);
  const salt = fixed && fixed.salt ? unb64u(fixed.salt) : crypto.randomBytes(16);
  const cek = hkdf(salt, ikm, Buffer.from("Content-Encoding: aes128gcm\0"), 16);
  const nonce = hkdf(salt, ikm, Buffer.from("Content-Encoding: nonce\0"), 12);
  const cipher = crypto.createCipheriv("aes-128-gcm", cek, nonce);
  const body = Buffer.concat([cipher.update(Buffer.concat([Buffer.from(payload), Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);
  const head = Buffer.alloc(21);
  salt.copy(head, 0); head.writeUInt32BE(4096, 16); head[20] = asPublic.length;
  return Buffer.concat([head, asPublic, body]);
}

// RFC 8292: assinatura do servidor (o serviço de push só entrega se bater com a chave pública)
function vapidAuth(endpoint, subject) {
  const pub = unb64u(VAPID_PUBLIC);
  const key = crypto.createPrivateKey({
    key: { kty: "EC", crv: "P-256", d: VAPID_PRIVATE, x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33, 65)) },
    format: "jwk",
  });
  const head = b64u(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const claims = b64u(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject }));
  const sig = crypto.sign("sha256", Buffer.from(head + "." + claims), { key, dsaEncoding: "ieee-p1363" });
  return `vapid t=${head}.${claims}.${b64u(sig)}, k=${VAPID_PUBLIC}`;
}

function serviceHeaders() {
  const h = { apikey: SERVICE_KEY, "Content-Type": "application/json" };
  if (SERVICE_KEY.startsWith("eyJ")) h.Authorization = `Bearer ${SERVICE_KEY}`;
  return h;
}
async function rpc(fn, args) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, { method: "POST", headers: serviceHeaders(), body: JSON.stringify(args) });
  if (!r.ok) throw new Error(`${fn}: ${r.status} ${await r.text()}`);
  return r.status === 204 ? null : r.json();
}

function when(iso) {
  const d = new Date(iso), tz = "America/Sao_Paulo";
  const day = new Intl.DateTimeFormat("pt-BR", { timeZone: tz, weekday: "short", day: "numeric", month: "short" }).format(d).replace(/\./g, "");
  const hour = new Intl.DateTimeFormat("pt-BR", { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(d);
  return `${day} às ${hour}`;
}
export function message(row, kind) {
  const first = String(row.customer_name || "Cliente").trim().split(" ")[0];
  const url = `/equipe.html?store=${encodeURIComponent(row.store_id)}`;
  if (kind === "cancelado") {
    return { title: "Horário cancelado", body: `${first} cancelou ${row.service_name} — ${when(row.starts_at)}. O horário ficou livre.`, tag: `lv-cancel-${row.store_id}`, url };
  }
  if (row.status === "pendente") {
    return { title: "Novo pedido de horário", body: `${first} quer ${row.service_name} — ${when(row.starts_at)}. Toque para aprovar.`, tag: `lv-booking-${row.store_id}`, url };
  }
  return { title: "Novo horário na sua agenda", body: `${first} · ${row.service_name} — ${when(row.starts_at)}.`, tag: `lv-booking-${row.store_id}`, url };
}

async function send(row, msg, subject) {
  const body = encryptPayload(JSON.stringify(msg), row.p256dh, row.auth);
  const r = await fetch(row.endpoint, {
    method: "POST",
    headers: {
      Authorization: vapidAuth(row.endpoint, subject),
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: "86400",
      Urgency: "high",
    },
    body,
  });
  // 404/410: o celular desinstalou o app ou desligou os avisos
  if (r.status === 404 || r.status === 410) await rpc("booking_push_drop", { p_endpoint: row.endpoint }).catch(() => {});
  return r.status;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const ready = !!(SERVICE_KEY && VAPID_PUBLIC && VAPID_PRIVATE);

  if (req.method === "GET") {
    res.status(200).json({ key: ready ? VAPID_PUBLIC : null });
    return;
  }
  if (req.method !== "POST") { res.status(405).json({ error: "Método não permitido" }); return; }
  if (!ready) { res.status(200).json({ sent: 0, off: true }); return; }

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  const { id, kind } = body || {};
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id) || (kind !== "novo" && kind !== "cancelado")) {
    res.status(400).json({ error: "Dados inválidos" });
    return;
  }
  try {
    const rows = (await rpc("booking_push_claim", { p_booking_id: id, p_kind: kind })) || [];
    const subject = `https://${req.headers.host || "linksvi.com.br"}`;
    const results = await Promise.all(rows.map((row) => send(row, message(row, kind), subject).catch(() => 0)));
    res.status(200).json({ sent: results.filter((s) => s >= 200 && s < 300).length });
  } catch (e) {
    console.error("push", e && e.message);
    res.status(500).json({ error: "Falha ao avisar" });
  }
}
