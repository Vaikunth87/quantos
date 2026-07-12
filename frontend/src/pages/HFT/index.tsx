import { Typography, Tag } from 'antd'

const { Title } = Typography

const SECTIONS = [
  {
    src: '/hft/lob-imbalances.gif',
    alt: 'Limit Order Book — Real-time Imbalance Visualization',
    label: 'Live LOB',
    desc: 'Full depth order book with real-time imbalance heatmap. Red = ask pressure, green = bid pressure.',
  },
  {
    src: '/hft/lob-fulldepth.gif',
    alt: 'Full Depth Order Book',
    label: 'Full Depth',
    desc: 'Complete order book depth visualization across 10+ price levels per side with trade flow overlay.',
  },
  {
    src: '/hft/order-book.png',
    alt: 'Order Book — Binance BTC/USD',
    label: 'Order Book',
    desc: 'Live bid/ask ladder for BTC/USD on Binance. Supports Bitfinex, Bitstamp, Coinbase, Gemini, Kraken, KuCoin.',
  },
  {
    src: '/hft/statistics.png',
    alt: 'Strategy Statistics — PnL, Latency, Fill Rate',
    label: 'Execution Analytics',
    desc: 'Real-time strategy stats: P&L, winners vs losers, acknowledgement latency (26ms), execution latency, fill rates.',
  },
  {
    src: '/hft/lob-orderflow.png',
    alt: 'Order Flow & Market Microstructure',
    label: 'Microstructure',
    desc: 'Order flow dynamics across time — trade size clustering, spread evolution, and bid/ask volume imbalance.',
  },
  {
    src: '/hft/architecture.png',
    alt: 'VisualHFT System Architecture',
    label: 'Architecture',
    desc: 'VisualHFT connects to your core trading system via WebSocket + REST, reads from SQL Server, and renders everything in real time.',
  },
]

const PLUGINS = ['Binance', 'Bitfinex', 'Bitstamp', 'Coinbase', 'Gemini', 'Kraken', 'KuCoin', 'WebSocket']
const STUDIES = ['VPIN', 'LOB Imbalance', 'Market Resilience', 'OTT Ratio']

export default function HFTPage() {
  return (
    <div style={{ background: '#fff', minHeight: '100vh', padding: '32px 40px' }}>
      <Title level={2} style={{ color: '#1a1a1a', marginBottom: 4 }}>HFT — VisualHFT</Title>
      <p style={{ color: '#6b7280', fontSize: 14, marginBottom: 16 }}>
        Real-time market microstructure analysis — limit order book visualization, execution quality analytics, and advanced microstructure studies.
      </p>

      <div style={{ marginBottom: 28, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <span style={{ fontSize: 12, color: '#9ca3af', alignSelf: 'center' }}>Venues:</span>
        {PLUGINS.map(p => <Tag key={p} color="blue">{p}</Tag>)}
        <span style={{ fontSize: 12, color: '#9ca3af', alignSelf: 'center', marginLeft: 8 }}>Studies:</span>
        {STUDIES.map(s => <Tag key={s} color="purple">{s}</Tag>)}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 40 }}>
        {SECTIONS.map(item => (
          <div key={item.src}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <Tag color="geekblue" style={{ fontWeight: 600 }}>{item.label}</Tag>
              <span style={{ color: '#6b7280', fontSize: 13 }}>{item.desc}</span>
            </div>
            <img
              src={item.src}
              alt={item.alt}
              style={{ width: '100%', borderRadius: 8, border: '1px solid #e5e7eb', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}
            />
          </div>
        ))}
      </div>

      <div style={{ marginTop: 40, padding: '16px 20px', background: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb' }}>
        <p style={{ margin: 0, color: '#6b7280', fontSize: 13 }}>
          <strong style={{ color: '#374151' }}>VisualHFT</strong> is an open-source C#/WPF desktop application.
          Source code: <code style={{ fontSize: 12 }}>engines/hft/</code> — open <code style={{ fontSize: 12 }}>VisualHFT.sln</code> in Visual Studio (.NET 7.0).
        </p>
      </div>
    </div>
  )
}
