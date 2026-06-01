import { Typography, Card } from 'antd'
const { Title, Text } = Typography
export default function Portfolio() {
  return (
    <div>
      <Title level={4}>Portfolio</Title>
      <Card><Text type="secondary">Portfolio module — under development</Text></Card>
    </div>
  )
}
