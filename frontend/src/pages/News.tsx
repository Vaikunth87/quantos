import { Typography, Card } from 'antd'
const { Title, Text } = Typography
export default function News() {
  return (
    <div>
      <Title level={4}>News</Title>
      <Card><Text type="secondary">News module — under development</Text></Card>
    </div>
  )
}
