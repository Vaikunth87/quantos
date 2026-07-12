import { useState } from 'react'

const VIEWS = [
  {
    key: 'process',
    label: 'Knowledge Graph',
    url: 'https://666ghj.github.io/mirofish-demo/console/process/proj_f95898d38529',
  },
  {
    key: 'simulation',
    label: 'Simulation Results',
    url: 'https://666ghj.github.io/mirofish-demo/console/simulation/sim_3b1c86fb56b0',
  },
]

// Height of the MiroFish top nav bar to cover
const COVER_HEIGHT = 56

export default function SimulationPage() {
  const [active, setActive] = useState('process')
  const current = VIEWS.find(v => v.key === active)!

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#0a0a0a' }}>
      {/* QuantOS header bar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 0,
        background: '#111', borderBottom: '1px solid #1f1f1f',
        height: 48, flexShrink: 0, paddingLeft: 24,
      }}>
        <span style={{ fontWeight: 700, fontSize: 16, color: '#7c3aed', marginRight: 32 }}>
          QuantOS · Simulation
        </span>
        {VIEWS.map(v => (
          <button
            key={v.key}
            onClick={() => setActive(v.key)}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              padding: '0 20px', height: 48,
              color: active === v.key ? '#7c3aed' : '#9ca3af',
              fontWeight: active === v.key ? 600 : 400,
              fontSize: 14,
              borderBottom: active === v.key ? '2px solid #7c3aed' : '2px solid transparent',
              transition: 'color 0.15s',
            }}
          >
            {v.label}
          </button>
        ))}
      </div>

      {/* Iframe wrapper — clips the MiroFish top bar */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        {/* Covers the MiroFish header inside the iframe */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0,
          height: COVER_HEIGHT, background: '#111',
          zIndex: 10, pointerEvents: 'none',
        }} />

        <iframe
          key={current.url}
          src={current.url}
          style={{
            width: '100%',
            height: `calc(100% + ${COVER_HEIGHT}px)`,
            marginTop: -COVER_HEIGHT,
            border: 'none',
            display: 'block',
          }}
          title={current.label}
          allow="clipboard-read; clipboard-write"
        />
      </div>
    </div>
  )
}
