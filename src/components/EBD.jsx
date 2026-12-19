import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import AppBar from './AppBar'
import { Icon } from './Icon'

/* ===== EBD — Escola Bíblica Dominical ===== */

const LEADER_ROLES = ['admin', 'pastor', 'presbitero', 'diakono', 'lider_celula']

const emptyDraft = () => ({
  lesson_number: '',
  title: '',
  topic: '',
  text_ref: '',
  notes: '',
  lesson_date: '',
})

const EBD = () => {
  const [lessons, setLessons] = useState([])
  const [total, setTotal] = useState(0)
  const [members, setMembers] = useState([]) /* id, name (chamada) */
  const [attendance, setAttendance] = useState({}) /* lesson_id -> {member_id: bool} */
  const [openLesson, setOpenLesson] = useState(null) /* lesson_id com lista de presença aberta */
  const [loading, setLoading] = useState(true)
  const [isLeader, setIsLeader] = useState(false)
  const [draft, setDraft] = useState(emptyDraft())
  const [editId, setEditId] = useState(null)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [totalInput, setTotalInput] = useState('')

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    setIsLeader(LEADER_ROLES.includes(user?.user_metadata?.function_role))

    const lres = await supabase
      .from('ebd_lessons')
      .select('*')
      .order('lesson_number', { ascending: true })
    if (lres.error) {
      setError(
        lres.error.code === '42P01' || (lres.error.message || '').includes('ebd_lessons')
          ? 'Rode CRIAR_EBD.sql no Supabase.'
          : `Erro: ${lres.error.message}`
      )
    } else {
      setLessons(lres.data || [])
    }

    const cres = await supabase.from('ebd_course').select('total_lessons').eq('id', 1).maybeSingle()
    if (!cres.error && cres.data) {
      setTotal(cres.data.total_lessons || 0)
      setTotalInput(String(cres.data.total_lessons || 0))
    }

    /* Membros (chamada da aula) */
    const mres = await supabase.from('members').select('id, name').order('name')
    if (!mres.error && mres.data) setMembers(mres.data)

    /* Presenças marcadas */
    const ares = await supabase.from('ebd_attendance').select('lesson_id, member_id, present')
    if (!ares.error && ares.data) {
      const map = {}
      ares.data.forEach((r) => {
        if (!map[r.lesson_id]) map[r.lesson_id] = {}
        map[r.lesson_id][r.member_id] = r.present
      })
      setAttendance(map)
    } else if (ares.error && ares.error.code !== '42P01' && !(ares.error.message || '').includes('ebd_attendance')) {
      setError(`Erro: ${ares.error.message}`)
    }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const saveTotal = async (e) => {
    e.preventDefault()
    setError('')
    setOk('')
    const n = Math.max(0, Number(totalInput) || 0)
    const { error } = await supabase
      .from('ebd_course')
      .upsert({ id: 1, total_lessons: n, updated_at: new Date().toISOString() })
    if (error) {
      setError(
        error.code === '42P01' || (error.message || '').includes('ebd_course')
          ? 'Rode CRIAR_EBD.sql no Supabase.'
          : `Erro: ${error.message}`
      )
      return
    }
    setTotal(n)
    setOk('Número de aulas salvo.')
  }

  const saveLesson = async (e) => {
    e.preventDefault()
    setError('')
    setOk('')
    if (!isLeader) {
      setError('Apenas líderes cadastram aulas.')
      return
    }
    const num = Number(draft.lesson_number)
    if (!num || num < 1) {
      setError('Informe o número da aula.')
      return
    }
    const payload = {
      lesson_number: num,
      title: draft.title.trim(),
      topic: draft.topic.trim(),
      text_ref: draft.text_ref.trim(),
      notes: draft.notes.trim(),
      lesson_date: draft.lesson_date || null,
    }
    const { error } = editId
      ? await supabase.from('ebd_lessons').update(payload).eq('id', editId)
      : await supabase.from('ebd_lessons').insert([payload])
    if (error) {
      setError(
        error.code === '23505'
          ? `Já existe aula com o número ${num}. Edite a aula existente.`
          : `Erro: ${error.message}`
      )
      return
    }
    setOk(editId ? 'Aula atualizada.' : 'Aula cadastrada.')
    setDraft(emptyDraft())
    setEditId(null)
    load()
  }

  const toggleDone = async (lesson) => {
    setError('')
    setOk('')
    const done = !lesson.done
    const { error } = await supabase
      .from('ebd_lessons')
      .update({ done, done_at: done ? new Date().toISOString() : null })
      .eq('id', lesson.id)
    if (error) {
      setError(`Erro: ${error.message}`)
      return
    }
    setOk(done ? `Aula ${lesson.lesson_number} marcada como realizada.` : `Aula ${lesson.lesson_number} voltou pra pendente.`)
    load()
  }

  const removeLesson = async (lesson) => {
    setError('')
    setOk('')
    if (!window.confirm(`Excluir a aula ${lesson.lesson_number}?`)) return
    const { error } = await supabase.from('ebd_lessons').delete().eq('id', lesson.id)
    if (error) {
      setError(`Erro: ${error.message}`)
      return
    }
    if (editId === lesson.id) {
      setEditId(null)
      setDraft(emptyDraft())
    }
    setOk('Aula excluída.')
    load()
  }

  /* Presença: toca no nome do membro → marca/desmarca */
  const togglePresence = async (lesson, memberId) => {
    if (!isLeader) return
    const current = !!attendance[lesson.id]?.[memberId]
    const present = !current
    const { error } = await supabase
      .from('ebd_attendance')
      .upsert(
        {
          lesson_id: lesson.id,
          member_id: memberId,
          present,
          marked_at: new Date().toISOString(),
        },
        { onConflict: 'lesson_id,member_id' }
      )
    if (error) {
      setError(
        error.code === '42P01' || (error.message || '').includes('ebd_attendance')
          ? 'Rode CRIAR_EBD_ATTENDANCE.sql no Supabase.'
          : `Erro: ${error.message}`
      )
      return
    }
    setAttendance({
      ...attendance,
      [lesson.id]: { ...(attendance[lesson.id] || {}), [memberId]: present },
    })
  }

  const presentCount = (lesson) =>
    Object.values(attendance[lesson.id] || {}).filter(Boolean).length

  const startEdit = (lesson) => {
    setEditId(lesson.id)
    setDraft({
      lesson_number: String(lesson.lesson_number),
      title: lesson.title || '',
      topic: lesson.topic || '',
      text_ref: lesson.text_ref || '',
      notes: lesson.notes || '',
      lesson_date: lesson.lesson_date || '',
    })
    setError('')
    setOk('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  /* Próximo número livre */
  const nextNumber = () => {
    const used = new Set(lessons.map((l) => l.lesson_number))
    let n = 1
    while (used.has(n)) n++
    return String(n)
  }

  /* Lista 1..total (com aulas cadastradas fora do total também) */
  const maxNumber = Math.max(total, ...lessons.map((l) => l.lesson_number), 0)
  const byNumber = {}
  lessons.forEach((l) => { byNumber[l.lesson_number] = l })
  const rows = []
  for (let n = 1; n <= maxNumber; n++) rows.push({ number: n, lesson: byNumber[n] || null })

  const doneCount = lessons.filter((l) => l.done).length

  const fmtDate = (d) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString('pt-BR') : '—')

  return (
    <div className="app-shell">
      <AppBar title="EBD" />

      <main className="page">
        <div className="page-head">
          <h2 className="page-title">EBD — Escola Bíblica Dominical</h2>
          <p className="page-sub">
            Aulas do curso: {doneCount} realizadas de {lessons.length} cadastradas
            {total > 0 ? ` (curso de ${total} aulas)` : ''}
          </p>
        </div>

        {error && <div className="form-alert" role="alert">{error}</div>}
        {ok && <div className="form-ok" role="status">{ok}</div>}

        {loading ? (
          <div className="empty"><h4>Carregando...</h4></div>
        ) : (
          <>
            {/* ===== NÚMERO DE AULAS DO CURSO ===== */}
            <form className="panel" onSubmit={saveTotal}>
              <div className="panel-title">Número de aulas do curso</div>
              {isLeader ? (
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                  <div className="field" style={{ flex: '0 0 140px' }}>
                    <label htmlFor="ebd-total">Total de aulas</label>
                    <input
                      id="ebd-total"
                      type="number"
                      min="0"
                      inputMode="numeric"
                      value={totalInput}
                      onChange={(e) => setTotalInput(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-small">Salvar</button>
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: 13, color: '#666' }}>
                  {total > 0 ? `Curso com ${total} aulas.` : 'Ainda não definido.'}
                </p>
              )}
            </form>

            {/* ===== CADASTRAR / EDITAR AULA ===== */}
            {isLeader && (
              <form className="panel" style={{ marginTop: 16 }} onSubmit={saveLesson}>
                <div className="panel-title">{editId ? `Editar aula ${draft.lesson_number}` : 'Nova aula da semana'}</div>

                <div className="field-row">
                  <div className="field">
                    <label htmlFor="ebd-number">Número da aula</label>
                    <input
                      id="ebd-number"
                      type="number"
                      min="1"
                      inputMode="numeric"
                      placeholder={nextNumber()}
                      value={draft.lesson_number}
                      onChange={(e) => setDraft({ ...draft, lesson_number: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="ebd-date">Data da aula</label>
                    <input
                      id="ebd-date"
                      type="date"
                      value={draft.lesson_date}
                      onChange={(e) => setDraft({ ...draft, lesson_date: e.target.value })}
                    />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="ebd-title">Tema</label>
                  <input
                    id="ebd-title"
                    type="text"
                    placeholder="Ex.: A fé de Abraão"
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  />
                </div>

                <div className="field-row">
                  <div className="field">
                    <label htmlFor="ebd-topic">Tópico</label>
                    <input
                      id="ebd-topic"
                      type="text"
                      placeholder="Ex.: Gênesis 12-15"
                      value={draft.topic}
                      onChange={(e) => setDraft({ ...draft, topic: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="ebd-text">Texto</label>
                    <input
                      id="ebd-text"
                      type="text"
                      placeholder="Ex.: João 3:16"
                      value={draft.text_ref}
                      onChange={(e) => setDraft({ ...draft, text_ref: e.target.value })}
                    />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="ebd-notes">Observações</label>
                  <textarea
                    id="ebd-notes"
                    rows="3"
                    placeholder="Materiais, recados, dever de casa..."
                    value={draft.notes}
                    onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  />
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="submit" className="btn">
                    {editId ? 'Salvar alterações' : 'Cadastrar aula'}
                  </button>
                  {editId && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => { setEditId(null); setDraft(emptyDraft()) }}
                    >
                      Cancelar
                    </button>
                  )}
                </div>
              </form>
            )}

            {/* ===== AULAS (1..total) ===== */}
            <div className="panel" style={{ marginTop: 16 }}>
              <div className="panel-title">Aulas do curso ({rows.length})</div>

              {rows.length === 0 ? (
                <div className="empty">
                  <h4>Nenhuma aula ainda</h4>
                  <p>Defina o número de aulas do curso e cadastre a primeira aula.</p>
                </div>
              ) : (
                <div className="list">
                  {rows.map(({ number, lesson }) => (
                    <article className="item" key={number}>
                      <div className="item-head">
                        <h4 className="item-title">
                          Aula {number}
                          {lesson?.title ? ` — ${lesson.title}` : ''}
                        </h4>
                        <span className={`badge ${lesson?.done ? 'badge-green' : 'badge-amber'}`}>
                          {lesson?.done ? 'realizada' : 'pendente'}
                        </span>
                      </div>

                      {lesson && (lesson.topic || lesson.text_ref || lesson.notes || lesson.lesson_date) && (
                        <div className="item-meta" style={{ flexWrap: 'wrap' }}>
                          {lesson.topic && <span>Tópico: {lesson.topic}</span>}
                          {lesson.text_ref && <span>Texto: {lesson.text_ref}</span>}
                          {lesson.lesson_date && <span>Data: {fmtDate(lesson.lesson_date)}</span>}
                        </div>
                      )}

                      {lesson?.notes && (
                        <p className="item-desc" style={{ margin: '6px 0 0' }}>{lesson.notes}</p>
                      )}

                      {isLeader && (
                        <div className="item-actions">
                          {lesson ? (
                            <>
                              <button
                                type="button"
                                className={`btn btn-small ${lesson.done ? 'btn-ghost' : ''}`}
                                onClick={() => toggleDone(lesson)}
                              >
                                {lesson.done ? 'Desmarcar' : 'Marcar realizada'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-small"
                                onClick={() => setOpenLesson(openLesson === lesson.id ? null : lesson.id)}
                              >
                                Presença ({presentCount(lesson)})
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-small"
                                onClick={() => startEdit(lesson)}
                              >
                                Editar
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-small"
                                onClick={() => removeLesson(lesson)}
                                aria-label={`Excluir aula ${number}`}
                              >
                                <Icon name="trash" width={14} height={14} />
                              </button>
                            </>
                          ) : (
                            <span style={{ fontSize: 12, color: '#999' }}>Aula não cadastrada</span>
                          )}
                        </div>
                      )}

                      {/* ===== CHAMADA (presença) ===== */}
                      {isLeader && lesson && openLesson === lesson.id && (
                        <div
                          style={{
                            marginTop: 10,
                            padding: '10px 12px',
                            background: '#f7f9fb',
                            border: '1px solid #ececec',
                            borderRadius: 10,
                          }}
                        >
                          <div style={{ fontSize: 12, fontWeight: 700, color: '#173541', marginBottom: 8 }}>
                            Toca no nome para marcar presença
                          </div>
                          {members.length === 0 ? (
                            <span style={{ fontSize: 12, color: '#999' }}>Nenhum membro cadastrado.</span>
                          ) : (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                              {members.map((m) => {
                                const present = !!attendance[lesson.id]?.[m.id]
                                return (
                                  <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => togglePresence(lesson, m.id)}
                                    aria-pressed={present}
                                    style={{
                                      padding: '6px 12px',
                                      borderRadius: 999,
                                      border: present ? '1px solid #2f9e6e' : '1px solid #d5dce3',
                                      background: present ? '#e6f6ee' : '#ffffff',
                                      color: present ? '#1c7a4f' : '#444',
                                      fontSize: 13,
                                      fontWeight: present ? 700 : 500,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    {present ? '✓ ' : ''}{m.name}
                                  </button>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  )
}

export default EBD
