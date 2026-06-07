import { Card, Tag, Typography } from 'antd'
import type { AgentProfile } from '../../../types/simulation'

const { Text, Paragraph } = Typography

interface Props {
  agent: AgentProfile
  selected?: boolean
  onClick?: () => void
}

export default function AgentCard({ agent, selected, onClick }: Props) {
  const tags = agent.interests ?? agent.tags ?? []
  return (
    <Card
      size="small"
      hoverable
      onClick={onClick}
      style={{
        marginBottom: 8,
        border: selected ? '2px solid #7c3aed' : '1px solid #e5e7eb',
        cursor: 'pointer',
        background: '#fff',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <Text strong style={{ color: '#1a1a1a', fontSize: 13 }}>{agent.name}</Text>
          {agent.username && (
            <Text type="secondary" style={{ fontSize: 11, marginLeft: 6 }}>@{agent.username}</Text>
          )}
        </div>
        {agent.role && <Tag color="purple" style={{ fontSize: 10 }}>{agent.role}</Tag>}
      </div>
      {agent.description && (
        <Paragraph
          ellipsis={{ rows: 2 }}
          style={{ fontSize: 11, color: '#6b7280', margin: '4px 0 6px' }}
        >
          {agent.description}
        </Paragraph>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
        {tags.slice(0, 4).map(tag => (
          <Tag key={tag} style={{ fontSize: 10, margin: 0 }}>{tag}</Tag>
        ))}
      </div>
    </Card>
  )
}
