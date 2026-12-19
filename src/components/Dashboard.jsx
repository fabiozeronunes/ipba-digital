import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import AppBar from './AppBar'

/* ===== DASHBOARD / ESTATÍSTICAS (somente admin) ===== */

const COLORS = ['#1156A0', '#173541', '#2f9e6e', '#e0a52e', '#d9534f', '#7b5ea7', '#3aa0b8', '#c77d3a']

const roleLabels = {
  admin: 'Administrador',
  pastor: 'Pastor',
  membro: 'Membro',
  lider_celula: 'Líder de Célula',
  presbitero: 'Presbítero',
  diakono: 'Diácono',
  visitante: 'Visitante',
}

const statusLabels = {
  confirmado: 'Confirmado',
  pendente: 'Pendente',
  recusado: 'Recusado',
}

const brl = (v) =>
  Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

const last6Months = () => {
  const out = []
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    out.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
    })
  }
  return out
}

const monthKey = (iso) => (iso ? String(iso).slice(0, 7) : '')

/* ===== Gráfico de pizza (SVG) ===== */
const Pie = ({ data }) => {
  const total = data.reduce((s, x) => s + x.value, 0)
  if (!total) return <p style={{ fontSize: 13, color: '#777', margin: 0 }}>Sem dados ainda.</p>
  const R = 62
  const C = 2 * Math.PI * R
  let acc = 0
  return (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
      <svg width="150" height="150" viewBox="0 0 150 150" role="img" aria-label="Gráfico de pizza">
        {data.map((x, i) => {
          const frac = x.value / total
          const el = (
            <circle
              key={i}
              cx="75"
              cy="75"
              r={R}
              fill="none"
              stroke={x.color}
              strokeWidth="30"
              strokeDasharray={`${frac * C} ${C}`}
              strokeDashoffset={-acc}
              transform="rotate(-90 75 75)"
            >
              <title>{`${x.label}: ${x.value}`}</title>
            </circle>
          )
          acc += frac * C
          return el
        })}
      </svg>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, fontSize: 13 }}>
        {data.map((x, i) => (
          <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: x.color, flex: '0 0 auto' }} />
            <span style={{ color: '#333' }}>{x.label}</span>
            <strong style={{ color: '#173541' }}>{x.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ===== Gráfico de barras ===== */
const Bars = ({ data, format = (v) => v, color = '#1156A0' }) => {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', height: 170 }}>
      {data.map((d, i) => (
        <div
          key={i}
          style={{
            flex: 1,
            minWidth: 0,
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'flex-end',
          }}
        >
          <span style={{ fontSize: 10, color: '#555', marginBottom: 4, whiteSpace: 'nowrap' }}>
            {d.value > 0 ? format(d.value) : ''}
          </span>
          <div
            title={`${d.label}: ${format(d.value)}`}
            style={{
              width: '100%',
              maxWidth: 46,
              height: `${(d.value / max) * 100}%`,
              minHeight: d.value > 0 ? 4 : 0,
              background: Array.isArray(color) ? color[i % color.length] : color,
              borderRadius: '4px 4px 0 0',
            }}
          />
          <span style={{ fontSize: 10, color: '#777', marginTop: 6 }}>{d.label}</span>
        </div>
      ))}
    </div>
  )
}

/* ===== Barras agrupadas (2 séries por mês) ===== */
const GroupedBars = ({ data, series }) => {
  const max = Math.max(...data.flatMap((d) => d.values), 1)
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', height: 170 }}>
      {data.map((d, i) => (
        <div
          key={i}
          style={{
            flex: 1,
            minWidth: 0,
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'flex-end',
          }}
        >
          <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', width: '100%', justifyContent: 'center', flex: 1 }}>
            {d.values.map((v, j) => (
              <div
                key={j}
                title={`${d.label} — ${series[j].label}: ${v}`}
                style={{
                  width: '38%',
                  maxWidth: 20,
                  height: `${(v / max) * 100}%`,
                  minHeight: v > 0 ? 4 : 0,
                  background: series[j].color,
                  borderRadius: '3px 3px 0 0',
                }}
              />
            ))}
          </div>
          <span style={{ fontSize: 10, color: '#777', marginTop: 6 }}>{d.label}</span>
        </div>
      ))}
    </div>
  )
}

const Kpi = ({ label, value, hint }) => (
  <div className="dash-kpi">
    <div className="dash-kpi-value">{value}</div>
    <div className="dash-kpi-label">{label}</div>
    {hint && <div className="dash-kpi-hint">{hint}</div>}
  </div>
)

const Dashboard = () => {
  const navigate = useNavigate()
  const [allowed, setAllowed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [errors, setErrors] = useState({})
  const [members, setMembers] = useState([])
  const [donations, setDonations] = useState([])
  const [contributions, setContributions] = useState([])
  const [events, setEvents] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [cells, setCells] = useState([])
  const [ebdLessons, setEbdLessons] = useState([])
  const [ebdAttendance, setEbdAttendance] = useState([])
  const [ebdTotal, setEbdTotal] = useState(0)

  useEffect(() => {
    const check = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user || user.user_metadata?.function_role !== 'admin') {
        navigate('/home')
        return
      }
      setAllowed(true)
    }
    check()
  }, [navigate])

  useEffect(() => {
    if (!allowed) return
    const load = async () => {
      const errs = {}
      const grab = async (name, table) => {
        const { data, error } = await supabase.from(table).select('*').limit(1000)
        if (error) {
          errs[name] = error.code === '42P01'
            ? `${table}: tabela não existe — rode CRIAR_EBD.sql / SQLs pendentes no Supabase.`
            : `${table}: ${error.message}`
        }
        return data || []
      }
      const [m, d, c, ev, an, ce, el, ea] = await Promise.all([
        grab('members', 'members'),
        grab('donations', 'donations'),
        grab('contributions', 'contributions'),
        grab('events', 'events'),
        grab('announcements', 'announcements'),
        grab('cells', 'cells'),
        grab('ebd_lessons', 'ebd_lessons'),
        grab('ebd_attendance', 'ebd_attendance'),
      ])
      setMembers(m)
      setDonations(d)
      setContributions(c)
      setEvents(ev)
      setAnnouncements(an)
      setCells(ce)
      setEbdLessons(el)
      setEbdAttendance(ea)
      const cres = await supabase.from('ebd_course').select('total_lessons').eq('id', 1).maybeSingle()
      if (!cres.error && cres.data) setEbdTotal(cres.data.total_lessons || 0)
      else if (cres.error && cres.error.code !== '42P01') errs.ebd_course = `ebd_course: ${cres.error.message}`
      setErrors(errs)
      setLoading(false)
    }
    load()
  }, [allowed])

  if (!allowed) return null

  /* ===== Agregações ===== */
  const countBy = (rows, keyFn) => {
    const map = {}
    rows.forEach((r) => {
      const k = keyFn(r) || '—'
      map[k] = (map[k] || 0) + 1
    })
    return map
  }

  const roleCount = countBy(members, (m) => m.function_role)
  const pieRoles = Object.entries(roleCount)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v], i) => ({ label: roleLabels[k] || k, value: v, color: COLORS[i % COLORS.length] }))

  const donStatus = countBy(donations, (d) => d.status)
  const pieDonations = Object.entries(donStatus)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v], i) => ({ label: statusLabels[k] || k, value: v, color: COLORS[i % COLORS.length] }))

  const contribType = countBy(contributions, (c) => c.type)
  const pieContrib = Object.entries(contribType)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v], i) => ({ label: k || '—', value: v, color: COLORS[i % COLORS.length] }))

  const months = last6Months()

  const barContrib = months.map((mo) => ({
    label: mo.label,
    value: contributions
      .filter((c) => monthKey(c.date) === mo.key && c.status === 'confirmado')
      .reduce((s, c) => s + Number(c.amount || 0), 0),
  }))

  const barMembers = months.map((mo) => ({
    label: mo.label,
    value: members.filter((m) => monthKey(m.created_at) === mo.key).length,
  }))

  const barActivity = months.map((mo) => ({
    label: mo.label,
    values: [
      events.filter((e) => monthKey(e.created_at || e.event_date) === mo.key).length,
      announcements.filter((a) => monthKey(a.created_at) === mo.key).length,
    ],
  }))

  const totalContribConfirmado = contributions
    .filter((c) => c.status === 'confirmado')
    .reduce((s, c) => s + Number(c.amount || 0), 0)
  const pendDonations = donations.filter((d) => d.status === 'pendente').length

  /* ===== EBD ===== */
  const ebdDone = ebdLessons.filter((l) => l.done).length
  const ebdPresentTotal = ebdAttendance.filter((a) => a.present).length
  const ebdAvgPresence = ebdDone > 0
    ? (ebdAttendance.filter((a) => a.present).length / ebdDone)
    : 0
  const barEbd = months.map((mo) => ({
    label: mo.label,
    value: ebdLessons.filter((l) => l.done && monthKey(l.done_at || l.lesson_date) === mo.key).length,
  }))

  const errList = Object.values(errors)

  return (
    <div className="app-shell">
      <AppBar title="Dashboard" />

      <main className="page">
        <div className="page-head">
          <h2 className="page-title">Dashboard — Estatísticas</h2>
          <p className="page-sub">Visão geral de tudo que acontece no app</p>
        </div>

        {errList.map((e) => (
          <div className="form-alert" role="alert" key={e}>
            {e}
          </div>
        ))}

        {loading ? (
          <div className="empty"><h4>Carregando estatísticas...</h4></div>
        ) : (
          <>
            {/* ===== KPIs ===== */}
            <div className="dash-kpi-grid">
              <Kpi label="Membros" value={members.length} hint={`${pieRoles.length} funções`} />
              <Kpi label="Doações" value={donations.length} hint={`${pendDonations} pendente(s)`} />
              <Kpi label="Dízimos e ofertas (confirmado)" value={brl(totalContribConfirmado)} />
              <Kpi label="Eventos" value={events.length} />
              <Kpi label="Informativos" value={announcements.length} />
              <Kpi label="Células" value={cells.length} />
              <Kpi
                label="EBD — aulas realizadas"
                value={ebdTotal > 0 ? `${ebdDone}/${ebdTotal}` : ebdDone}
                hint={`${ebdLessons.length} cadastrada(s)`}
              />
              <Kpi
                label="EBD — presenças marcadas"
                value={ebdPresentTotal}
                hint={ebdDone > 0 ? `média ${ebdAvgPresence.toFixed(1)} por aula` : 'sem aulas realizadas'}
              />
            </div>

            {/* ===== PIZZE ===== */}
            <div className="dash-grid">
              <div className="panel">
                <div className="panel-title">Membros por função</div>
                <Pie data={pieRoles} />
              </div>

              <div className="panel">
                <div className="panel-title">Doações por status</div>
                <Pie data={pieDonations} />
              </div>

              <div className="panel">
                <div className="panel-title">Contribuições por tipo</div>
                <Pie data={pieContrib} />
              </div>
            </div>

            {/* ===== BARRAS ===== */}
            <div className="panel" style={{ marginTop: 16 }}>
              <div className="panel-title">Dízimos e ofertas confirmados — últimos 6 meses</div>
              <Bars data={barContrib} format={(v) => brl(v)} color="#2f9e6e" />
            </div>

            <div className="panel" style={{ marginTop: 16 }}>
              <div className="panel-title">Aulas EBD realizadas por mês — últimos 6 meses</div>
              <Bars data={barEbd} color="#7b5ea7" />
            </div>

            <div className="dash-grid" style={{ marginTop: 16 }}>
              <div className="panel">
                <div className="panel-title">Novos membros por mês</div>
                <Bars data={barMembers} color="#1156A0" />
              </div>

              <div className="panel">
                <div className="panel-title">
                  Eventos × Informativos por mês{' '}
                  <span style={{ fontSize: 11, fontWeight: 400, color: '#777' }}>
                    <span style={{ color: '#e0a52e' }}>■</span> eventos{' '}
                    <span style={{ color: '#7b5ea7' }}>■</span> informativos
                  </span>
                </div>
                <GroupedBars
                  data={barActivity}
                  series={[
                    { label: 'Eventos', color: '#e0a52e' },
                    { label: 'Informativos', color: '#7b5ea7' },
                  ]}
                />
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}

export default Dashboard
