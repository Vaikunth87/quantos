import { useState } from 'react'
import { Input, Button, Typography, Spin } from 'antd'
import { SendOutlined } from '@ant-design/icons'
import { interviewAgent } from '../../../services/simulation'
import type { AgentProfile } from '../../../types/simulation'

const { Text } = Typography

interface Message {
  role: 'user' | 'agent'
  content: string
}

interface Props {
  simulationId: string
  agent: AgentProfile
}

export default function AgentChat({ simulationId, agent }: Props) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)

  const send = async () => {
    const prompt = input.trim()
    if (!prompt) return
    setInput('')
    setMessages(m => [...m, { role: 'user', content: prompt }])
    setLoading(true)
    try {
      const res = await interviewAgent(simulationId, agent.uuid, prompt)
      setMessages(m => [...m, { role: 'agent', content: res.response ?? String(res) }])
    } catch {
      setMessages(m => [...m, { role: 'agent', content: '(Error getting response)' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '8px 12px', borderBottom: '1px solid #e5e7eb', background: '#f8f9fa' }}>
        <Text strong style={{ fontSize: 13 }}>Chat with {agent.name}</Text>
        {agent.role && <Text type="secondary" style={{ fontSize: 11, marginLeft: 8 }}>{agent.role}</Text>}
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
        {messages.map((m, i) => (
          <div key={i} style={{
            display: 'flex',
            justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start',
            marginBottom: 8,
          }}>
            <div style={{
              maxWidth: '80%',
              padding: '6px 12px',
              borderRadius: 10,
              background: m.role === 'user' ? '#7c3aed' : '#f1f5f9',
              color: m.role === 'user' ? '#fff' : '#1a1a1a',
              fontSize: 13,
            }}>
              {m.content}
            </div>
          </div>
        ))}
        {loading && <Spin size="small" />}
      </div>
      <div style={{ padding: 12, borderTop: '1px solid #e5e7eb', display: 'flex', gap: 8 }}>
        <Input
          value={input}
          onChange={e => setInput(e.target.value)}
          onPressEnter={send}
          placeholder="Ask this agent anything..."
          disabled={loading}
        />
        <Button
          type="primary"
          icon={<SendOutlined />}
          onClick={send}
          loading={loading}
          style={{ background: '#7c3aed', borderColor: '#7c3aed' }}
        />
      </div>
    </div>
  )
}
