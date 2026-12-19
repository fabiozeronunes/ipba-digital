// Diagnóstico temporário: testa egress da função Vercel → Supabase.
// GET /api/ping

export default async function handler(req, res) {
  const url = process.env.SUPABASE_URL || ''
  const out = {
    urlHost: (() => {
      try {
        return new URL(url).host
      } catch (e) {
        return `INVÁLIDA: ${String(url).slice(0, 60)}`
      }
    })(),
    hasServiceKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    hasAnonKey: !!process.env.SUPABASE_ANON_KEY,
    node: process.version,
  }

  /* 1) URL configurada no env */
  try {
    const r = await fetch(`${url}/auth/v1/health`, {
      headers: { apikey: process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '' },
    })
    out.envUrlStatus = r.status
    out.envUrlBody = (await r.text()).slice(0, 200)
  } catch (e) {
    out.envUrlErr = String(e?.message || e)
    out.envUrlCause = e?.cause ? `${e.cause.code || ''} ${e.cause.message || String(e.cause)}` : null
  }

  /* 2) Host fixo conhecido (compara: se falhar aqui, é egress da Vercel) */
  try {
    const r = await fetch('https://qwbeumgbwknmzeoxnrvz.supabase.co/auth/v1/health', {
      headers: { apikey: process.env.SUPABASE_ANON_KEY || '' },
    })
    out.fixedHostStatus = r.status
  } catch (e) {
    out.fixedHostErr = String(e?.message || e)
    out.fixedHostCause = e?.cause ? `${e.cause.code || ''} ${e.cause.message || String(e.cause)}` : null
  }

  /* 3) Service key é real? (rest/v1 com service key → 200 = ok, 401 = placeholder) */
  try {
    const r = await fetch('https://qwbeumgbwknmzeoxnrvz.supabase.co/rest/v1/', {
      headers: { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY || '' },
    })
    out.serviceKeyStatus = r.status
  } catch (e) {
    out.serviceKeyErr = String(e?.message || e)
  }

  /* 4) Usuários sem email confirmado (diagnóstico) */
  try {
    const { createClient } = await import('@supabase/supabase-js')
    const admin = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false } }
    )
    const { data: list, error: listErr } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
    out.totalUsers = list?.users?.length ?? null
    out.unconfirmed = listErr
      ? `erro: ${listErr.message}`
      : (list?.users || [])
          .filter((u) => !u.email_confirmed_at)
          .map((u) => u.email)
    out.roles = (list?.users || []).map(
      (u) => `${u.id} ${u.email}: ${u.user_metadata?.function_role || '(sem)'}`
    )
  } catch (e) {
    out.unconfirmedErr = String(e?.message || e)
  }

  /* 5) Doações recentes direto do banco (service key ignora RLS) */
  try {
    const r = await fetch(
      'https://qwbeumgbwknmzeoxnrvz.supabase.co/rest/v1/donations?select=id,product_name,status,donor_id,created_at&order=created_at.desc&limit=5',
      { headers: { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY || '' } }
    )
    out.recentDonations = await r.json()
  } catch (e) {
    out.donationsErr = String(e?.message || e)
  }

  res.status(200).json(out)
}
