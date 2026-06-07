import { useState } from 'react'
import { Button, Input, Typography } from 'antd'
import { BulbOutlined } from '@ant-design/icons'

const { TextArea } = Input
const { Title, Text } = Typography

const TEMPLATES = [
  'Will BTC break $100k in the next 30 days given current macro conditions?',
  'How will the upcoming Fed rate decision impact crypto market sentiment?',
  'What is the most likely price trajectory for ETH over the next 2 weeks?',
  'How will this regulatory news affect institutional adoption of crypto?',
]

interface Props {
  onNext: (goal: string) => void
  onBack: () => void
}

export default function GoalInput({ onNext, onBack }: Props) {
  const [goal, setGoal] = useState('')

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '32px 24px' }}>
      <Title level={3} style={{ color: '#1a1a1a', marginBottom: 4 }}>Define Your Prediction Goal</Title>
      <Text type="secondary" style={{ fontSize: 14 }}>
        Describe in natural language what you want MiroFish to predict or analyze.
      </Text>

      <div style={{ marginTop: 24 }}>
        <Text strong style={{ fontSize: 13, color: '#374151' }}>Quick Templates</Text>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10, marginBottom: 20 }}>
          {TEMPLATES.map(t => (
            <Button
              key={t}
              size="small"
              icon={<BulbOutlined />}
              onClick={() => setGoal(t)}
              style={{ fontSize: 11, height: 'auto', whiteSpace: 'normal', textAlign: 'left', padding: '4px 10px' }}
            >
              {t}
            </Button>
          ))}
        </div>

        <TextArea
          value={goal}
          onChange={e => setGoal(e.target.value)}
          rows={5}
          placeholder="e.g. Will BTC break $100k in the next 30 days given the current macro environment and recent ETF inflows?"
          style={{ fontSize: 13 }}
        />
        <Text type="secondary" style={{ fontSize: 11, marginTop: 4, display: 'block' }}>
          {goal.length} characters — be specific for best results
        </Text>
      </div>

      <div style={{ marginTop: 24, display: 'flex', justifyContent: 'space-between' }}>
        <Button size="large" onClick={onBack}>← Back</Button>
        <Button
          type="primary"
          size="large"
          disabled={goal.trim().length < 20}
          onClick={() => onNext(goal.trim())}
          style={{ background: '#7c3aed', borderColor: '#7c3aed', minWidth: 200 }}
        >
          Launch Simulation →
        </Button>
      </div>
    </div>
  )
}
