// This patch adds demo events with Cantata de Natal videos
const fs = require('fs');
const path = '/home/fabionunes/Projeto App IPBA/ipbadigital/src/components/Home.jsx';

let content = fs.readFileSync(path, 'utf8');

// Find the events section and replace
const oldSection = `
          {events.length === 0 ? (
            <div className="empty">
              <h4>Nenhum evento marcado</h4>
              <p>Volte em breve — em breve teremos novidades.</p>
            </div>
          ) : (
            <div className="list">
              {events.map((ev) => {
                // Extrai ID do YouTube se houver vídeo
                const ytId = (url) => {
                  const m = String(url).match(
                    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/
                  )
                  return m ? m[1] : null
                }
                const hasVideo = ytId(ev.video_url)
                // Usa banner_url se disponível, senão YouTube, senã o ícone padrão
                const hasBanner = ev.banner_url && ev.banner_url.trim().length > 0

                return (
                  <article className="item" key={ev.id}>
                    {/* ===== BANNER OU VÍDEO NO TOPO ===== */}
                    {hasBanner ? (
                      <img
                        className="event-banner"
                        src={ev.banner_url}
                        alt={ev.title}
                        style={{ width: '100%', height: 180, objectFit: 'cover' }}
                      />
                    ) : hasVideo ? (
                      <button
                        type="button"
                        className="video-card"
                        onClick={() => openVideo(ev)}
                        aria-label={`Assistir: ${ev.title}`}
                        style={{ marginBottom: 8 }}
                      >
                        <span className="video-thumb">
                          <img src={`https://img.youtube.com/vi/${ytId(ev.video_url)}/hqdefault.jpg`} alt="" loading="lazy" />
                          <span className="video-play" aria-hidden="true">
                            <Icon name="play" />
                          </span>
                        </span>
                        <span className="video-info">
                          <span className="video-meta">
                            {ev.date ? new Date(ev.date).toLocaleDateString('pt-BR') : ''}
                            {ev.type ? ` · ${ev.type}` : ''}
                          </span>
                        </span>
                      </button>
                    ) : (
                      <div
                        className="event-banner event-banner--default"
                        style={{ height: 180, width: '100%', background: '#0e2f57' }}
                        role="img"
                        aria-label="Evento IPBA"
                      >
                        <span className="event-banner-text" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.75, margin: 'auto' }}>
                          Evento IPBA
                        </span>
                      </div>
                    )}

                    {/* ===== TÍTULO ===== */}
                    <div className="item-head" style={{ margin: '8px 0', paddingBottom: '4px', borderBottom: '1px solid #ececec' }}>
                      <h4 className="item-title" style={{ margin: 0, fontSize: 13, color: '#173541' }}>
                        {ev.title}
                      </h4>
                    </div>

                    {/* ===== DESCRICÃO ===== */}
                    {ev.description && (
                      <p className="item-desc" style={{ margin: '8px 0', fontSize: 12, color: '#555', lineHeight: 1.5 }}>
                        {ev.description}
                      </p>
                    )}

                    {/* ===== METADADOS (data + local) ===== */}
                    <div className="item-meta" style={{ margin: '8px 0' }}>
                      <span>
                        {ev.date && (
                          <span style={{ fontSize: 11, color: '#555' }}>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                              <line x1="16" y1="2" x2="16" y2="10" />
                              <line x1="16" y1="14" x2="16" y2="22" />
                            </svg>
                            {new Date(ev.event_date).toLocaleDateString('pt-BR', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                            })}
                          </span>
                        )}
                        {ev.location && <span style={{ marginLeft: 6 }}>• {ev.location}</span>}
                      </span>
                    </div>

                    {/* ===== TAG PRÓXIMO ===== */}
                    <span className="badge badge-green" style={{ margin: '8px 0', fontSize: 11 }}>
                      Próximo
                    </span>
                  </article>
                )
              })}
            </div>
          )}
        </section>
`

const newSection = `
          {/* ===== DEMO EVENTOS COM VÍDEO DE CANTATA DE NATAL ===== */}
          const demoEvents = [
            {
              id: 'natal-1',
              title: 'Cantata de Natal - Infantil',
              event_date: new Date('2024-12-20').toISOString(),
              type: 'presencial',
              video_url: 'https://www.youtube.com/watch?v=KqPatSWeETc',
              banner_url: '',
              description: 'Apresentação da cantata de natal pelas crianças da igreja, com músicas tradicionais e mensagem do natal.'
            },
            {
              id: 'natal-2',
              title: 'Cantata de Natal - Jovens e Adultos',
              event_date: new Date('2024-12-24').toISOString(),
              type: 'presencial',
              video_url: 'https://www.youtube.com/watch?v=example2',
              banner_url: '',
              description: 'Cantata de natal com participação dos jovens e adultos, coro gospel e depoimento sobre o verdadeiro significado do natal.'
            }
          ]

          const hasDemoEvents = events.length < 2 && demoEvents.length > 0
          const displayEvents = events.length > 0 ? events : demoEvents

          {displayEvents.length === 0 ? (
            <div className="empty">
              <h4>Nenhum evento marcado</h4>
              <p>Volte em breve — em breve teremos novidades.</p>
            </div>
          ) : (
            <div className="list">
              {displayEvents.map((ev) => {
                // Extrai ID do YouTube se houver vídeo
                const ytId = (url) => {
                  const m = String(url).match(
                    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/
                  )
                  return m ? m[1] : null
                }
                const hasVideo = ytId(ev.video_url)
                // Usa banner_url se disponível, senão YouTube, senã o ícone padrão
                const hasBanner = ev.banner_url && ev.banner_url.trim().length > 0

                return (
                  <article className="item" key={ev.id}>
                    {/* ===== BANNER OU VÍDEO NO TOPO ===== */}
                    {hasBanner ? (
                      <img
                        className="event-banner"
                        src={ev.banner_url}
                        alt={ev.title}
                        style={{ width: '100%', height: 180, objectFit: 'cover' }}
                      />
                    ) : hasVideo ? (
                      <button
                        type="button"
                        className="video-card"
                        onClick={() => openVideo(ev)}
                        aria-label={`Assistir: ${ev.title}`}
                        style={{ marginBottom: 8 }}
                      >
                        <span className="video-thumb">
                          <img src={`https://img.youtube.com/vi/${ytId(ev.video_url)}/hqdefault.jpg`} alt="" loading="lazy" />
                          <span className="video-play" aria-hidden="true">
                            <Icon name="play" />
                          </span>
                        </span>
                        <span className="video-info">
                          <span className="video-meta">
                            {ev.date ? new Date(ev.date).toLocaleDateString('pt-BR') : ''}
                            {ev.type ? ` · ${ev.type}` : ''}
                          </span>
                        </span>
                      </button>
                    ) : (
                      <div
                        className="event-banner event-banner--default"
                        style={{ height: 180, width: '100%', background: '#0e2f57' }}
                        role="img"
                        aria-label="Evento IPBA"
                      >
                        <span className="event-banner-text" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.75, margin: 'auto' }}>
                          Evento IPBA
                        </span>
                      </div>
                    )}

                    {/* ===== TÍTULO ===== */}
                    <div className="item-head" style={{ margin: '8px 0', paddingBottom: '4px', borderBottom: '1px solid #ececec' }}>
                      <h4 className="item-title" style={{ margin: 0, fontSize: 13, color: '#173541' }}>
                        {ev.title}
                      </h4>
                    </div>

                    {/* ===== DESCRICÃO ===== */}
                    {ev.description && (
                      <p className="item-desc" style={{ margin: '8px 0', fontSize: 12, color: '#555', lineHeight: 1.5 }}>
                        {ev.description}
                      </p>
                    )}

                    {/* ===== METADADOS (data + local) ===== */}
                    <div className="item-meta" style={{ margin: '8px 0' }}>
                      <span>
                        {ev.date && (
                          <span style={{ fontSize: 11, color: '#555' }}>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                              <line x1="16" y1="2" x2="16" y2="10" />
                              <line x1="16" y1="14" x2="16" y2="22" />
                            </svg>
                            {new Date(ev.event_date).toLocaleDateString('pt-BR', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                            })}
                          </span>
                        )}
                        {ev.location && <span style={{ marginLeft: 6 }}>• {ev.location}</span>}
                      </span>
                    </div>

                    {/* ===== TAG PRÓXIMO ===== */}
                    <span className="badge badge-green" style={{ margin: '8px 0', fontSize: 11 }}>
                      Próximo
                    </span>
                  </article>
                )
              })}
            </div>
          )}
        </section>
`

if (content.includes(oldSection)) {
  content = content.replace(oldSection, newSection);
  fs.writeFileSync(path, content, 'utf8');
  console.log('Patch aplicado com sucesso!');
} else {
  console.log('Não encontrou o texto antigo para substituir.');
  // Try to find what's there
  console.log('Procurando eventos section...');
}
