import { Typography } from 'antd'

const { Title } = Typography

const IMAGES = [
  { src: '/terminal/portfolio.png',      alt: 'Portfolio — Holdings, Performance & Sector Breakdown' },
  { src: '/terminal/nodes.png',          alt: 'Nodes — Visual Workflow Builder' },
  { src: '/terminal/equity-research.png', alt: 'Equity Research & Trade Visualization' },
  { src: '/terminal/news-feed.png',      alt: 'News Feed — Real-time Intel & Article Analysis' },
]

export default function TerminalPage() {
  return (
    <div style={{ background: '#fff', minHeight: '100vh', padding: '32px 40px' }}>
      <Title level={2} style={{ color: '#1a1a1a', marginBottom: 8 }}>Terminal</Title>
      <p style={{ color: '#6b7280', fontSize: 14, marginBottom: 32 }}>
        Professional-grade trading terminal — portfolio management, visual algo builder, equity research, and real-time news intelligence.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 40 }}>
        {IMAGES.map(img => (
          <div key={img.src}>
            <img
              src={img.src}
              alt={img.alt}
              style={{ width: '100%', borderRadius: 8, border: '1px solid #e5e7eb', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}
            />
            <p style={{ color: '#9ca3af', fontSize: 12, marginTop: 8, textAlign: 'center' }}>{img.alt}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
