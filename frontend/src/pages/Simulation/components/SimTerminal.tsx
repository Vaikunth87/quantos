import { useEffect, useRef } from 'react'

interface Props {
  logs: string[]
  height?: number
}

export default function SimTerminal({ logs, height = 200 }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])

  return (
    <div style={{
      background: '#0a0a0a',
      borderRadius: 6,
      padding: '10px 14px',
      height,
      overflowY: 'auto',
      fontFamily: 'monospace',
      fontSize: 12,
    }}>
      <div style={{ color: '#94a3b8', marginBottom: 6, fontSize: 11 }}>SYSTEM DASHBOARD</div>
      {logs.map((line, i) => (
        <div key={i} style={{ color: i === logs.length - 1 ? '#22c55e' : '#d1d5db', lineHeight: 1.6 }}>
          {line}
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  )
}
