import React from 'react'

const NotificationBanner = ({show, title, body, onConfirm, onClose}) => (
  <div style={{
    position: 'fixed',
    top: 80,
    left: 0,
    right: 0,
    background: '#1156A0',
    color: 'white',
    padding: 16,
    borderRadius: 0,
    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
    zIndex: 9999,
    maxWidth: '100%',
    fontSize: 15,
    lineHeight: 1.4,
    marginBottom: 20
  }}>
    <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
      <span>🔔</span>
      <div>
        <strong>Novo Informativo</strong><br/>
        {title}
        {body ? '<br/>' + body : ''}
      </div>
    </div>
    <div style={{marginLeft: 'auto', gap: 10}}>
      <button
        onClick={onConfirm}
        style={{
          background: '#f57f17', color: 'white', border: 'none',
          padding: '6px 12px', borderRadius: '4px', fontSize: 12
        }}
      >
        Confirmar
      </button>
      <button
        onClick={onClose}
        style={{marginLeft: '10px', background: 'transparent', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '4px', fontSize: 12}}
      >
        Fechar
      </button>
    </div>
  </div>
)

export default NotificationBanner