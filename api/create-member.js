// ==============================================================
// POST /api/create-member — cria conta de membro SEM confirmação
// de email (admin já validou o cadastro no app).
// Protegido: só líderes logados (admin/pastor/presbítero/diácono).
// Usa SUPABASE_SERVICE_ROLE_KEY só no servidor (nunca no bundle).
// ==============================================================

import { createClient } from '@supabase/supabase-js'

const LEADER_ROLES = ['admin', 'pastor', 'presbitero', 'diakono']

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' })
  }

  const url = process.env.SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceKey) {
    return res
      .status(500)
      .json({ error: 'Servidor sem SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY.' })
  }

  /* Quem chamou? Token vem no header Authorization */
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (!token) return res.status(401).json({ error: 'Sessão ausente.' })

  const admin = createClient(url, serviceKey, { auth: { persistSession: false } })

  const { data: { user: caller }, error: userErr } = await admin.auth.getUser(token)
  if (userErr || !caller) {
    /* Diagnóstico: mensagem do GoTrue + claims do token (sem validar assinatura) */
    let diag = userErr?.message || 'user null'
    try {
      const payload = JSON.parse(
        Buffer.from(token.split('.')[1] || '', 'base64url').toString()
      )
      diag += ` | aud=${payload.aud} role=${payload.role} exp=${payload.exp} now=${Math.floor(Date.now() / 1000)}`
    } catch (e) {
      diag += ` | token ilegível: ${e.message}`
    }
    return res.status(401).json({ error: 'Sessão inválida.', detail: diag })
  }

  const role = caller.user_metadata?.function_role || 'membro'
  if (!LEADER_ROLES.includes(role)) {
    return res.status(403).json({ error: 'Apenas líderes podem criar contas.' })
  }

  const { email, password, function_role, name } = req.body || {}
  if (!email || !password) {
    return res.status(400).json({ error: 'Email e senha são obrigatórios.' })
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres.' })
  }

  /* Cria o usuário já confirmado — loga direto, sem email de confirmação */
  const { data, error } = await admin.auth.admin.createUser({
    email: String(email).trim(),
    password: String(password),
    email_confirm: true,
    user_metadata: {
      function_role: function_role || 'membro',
      name: name || '',
    },
  })

  if (error) {
    if (/already registered|already been registered/i.test(error.message || '')) {
      /* Conta duplicada pode ter sido criada sem confirmação (bundle antigo
         com signUp) → confirma aqui; o client vincula o cadastro (409) */
      try {
        const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
        const emailNorm = String(email).trim().toLowerCase()
        const dupe = (list?.users || []).find((u) => (u.email || '').toLowerCase() === emailNorm)
        if (dupe && !dupe.email_confirmed_at) {
          await admin.auth.admin.updateUserById(dupe.id, { email_confirm: true })
        }
      } catch (e) {
        /* melhor esforço — 409 abaixo continua válido */
      }
      return res.status(409).json({ error: 'Este email já possui conta de acesso.' })
    }
    return res.status(500).json({ error: error.message })
  }

  return res.status(200).json({ userId: data.user.id })
}
