import { Typography } from 'antd'

const { Title } = Typography

const IMAGES = [
  { src: '/agent-team/overview.png',        alt: 'TradingAgents Overview' },
  { src: '/agent-team/analyst-team.png',    alt: 'Analyst Team' },
  { src: '/agent-team/researcher-team.png', alt: 'Researcher Team' },
  { src: '/agent-team/trader-agent.png',    alt: 'Trader Agent' },
  { src: '/agent-team/risk-management.png', alt: 'Risk Management & Portfolio Manager' },
]

export default function AgentTeamPage() {
  return (
    <div style={{ background: '#fff', minHeight: '100vh', padding: '32px 40px' }}>
      <Title level={2} style={{ color: '#1a1a1a', marginBottom: 8 }}>Agent Team</Title>
      <p style={{ color: '#6b7280', fontSize: 14, marginBottom: 32 }}>
        Multi-agent trading framework — specialized LLM-powered agents collaborating to evaluate markets and execute decisions.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 40 }}>
        {IMAGES.map(img => (
          <div key={img.src}>
            <img
              src={img.src}
              alt={img.alt}
              style={{ width: '100%', borderRadius: 8, border: '1px solid #e5e7eb', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}
            />
          </div>
        ))}
      </div>
    </div>
  )
}
