import React from 'react'

const Notifications = () => {
  return (
    <div style={{
      minHeight: 'calc(100vh - 160px)',
      padding: '20px',
      background: '#f7fafc'
    }}>
      <h2 style={{color: '#1156A0', marginBottom: 20, fontSize: 20}}>
        🔔 Informativos
      </h2>
      <p style={{marginBottom: 20, fontSize: 16}}>
        Sistema de notificações persistentes em implementação.
      </p>
      <p style={{marginBottom: 20, fontSize: 16}}>
        Quando houver novos informativos publicados, um banner
        aparecerá fixo no topo de todas as telas com cor #1156A0.
      </p>
      <p style={{marginBottom: 20, fontSize: 16}}>
        • Banner permanece até o usuário confirmar recebimento
        • Timestamp salvo em user_metadata.notifications_last_check
        • Verificação automática ao carregar a aplicação
      </p>
      <div style={{background: '#fff', border: '1px solid #ececec', borderRadius: 8, padding: 16}}>
        <h4 style={{margin: 0, padding: '8px 12px', color: '#444', fontSize: 14}}>
          Próximos passos
        </h4>
        <ul style={{margin: 0, padding: '0 12px', fontSize: 14}}>
          <li style={{margin: '4px 0', listStyle: 'none'}}>Configurar VAPID secrets no painel Supabase</li>
          <li style={{margin: '4px 0', listStyle: 'none'}}>Inserir dados na tabela announcements</li>
          <li style={{margin: '4px 0', listStyle: 'none'}}>Testar envio via Edge Function send-push</li>
        </ul>
      </div>
    </div>
  )
}

export default Notifications