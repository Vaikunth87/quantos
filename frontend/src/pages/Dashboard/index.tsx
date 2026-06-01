import { useEffect, useState } from 'react'
import { Row, Col, Card, Statistic, Table, Tag, Button, Typography, Space, Badge } from 'antd'
import {
  ArrowUpOutlined, ArrowDownOutlined, ThunderboltOutlined,
  RobotOutlined, DollarOutlined, BarChartOutlined,
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'

const { Title, Text } = Typography

export default function Dashboard() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<any>(null)
  const [strategies, setStrategies] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/strategies').then(r => setStrategies(r.data.strategies || [])),
    ]).finally(() => setLoading(false))
  }, [])

  const pnlColor = (v: number) => v >= 0 ? '#52c41a' : '#ff4d4f'

  const strategyColumns = [
    { title: 'Name', dataIndex: 'name', key: 'name',
      render: (v: string, r: any) => <a onClick={() => navigate(`/strategies/${r.id}`)}>{v}</a> },
    { title: 'Engine', dataIndex: 'engine', key: 'engine',
      render: (v: string) => <Tag color="blue">{v}</Tag> },
    { title: 'Asset Class', dataIndex: 'asset_class', key: 'asset_class',
      render: (v: string) => <Tag>{v}</Tag> },
    { title: 'Symbol', dataIndex: 'symbol', key: 'symbol' },
    { title: 'Exchange', dataIndex: 'exchange', key: 'exchange' },
    { title: 'Status', dataIndex: 'status', key: 'status',
      render: (v: string) => <Badge status={v === 'running' ? 'processing' : 'default'} text={v} /> },
    { title: 'Mode', dataIndex: 'is_paper', key: 'mode',
      render: (v: boolean) => <Tag color={v ? 'orange' : 'red'}>{v ? 'Paper' : 'Live'}</Tag> },
  ]

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24, alignItems: 'center' }}>
        <Title level={4} style={{ margin: 0 }}>Dashboard</Title>
        <Space>
          <Button icon={<RobotOutlined />} onClick={() => navigate('/strategies/new')}>New Strategy</Button>
          <Button icon={<ThunderboltOutlined />} onClick={() => navigate('/hft')}>HFT Engine</Button>
          <Button type="primary" icon={<BarChartOutlined />} onClick={() => navigate('/terminal')}>Terminal</Button>
        </Space>
      </div>

      {/* KPI Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {[
          { title: 'Total P&L', value: 0, prefix: '$', suffix: '', color: '#52c41a', icon: <DollarOutlined /> },
          { title: 'Active Strategies', value: strategies.filter(s => s.status === 'running').length, color: '#1677ff', icon: <RobotOutlined /> },
          { title: 'Connected Exchanges', value: 0, color: '#722ed1', icon: <ThunderboltOutlined /> },
          { title: 'Open Positions', value: 0, color: '#fa8c16', icon: <BarChartOutlined /> },
          { title: 'Today\'s Trades', value: 0, color: '#13c2c2', icon: <ArrowUpOutlined /> },
          { title: 'Portfolio Value', value: 0, prefix: '$', color: '#52c41a', icon: <DollarOutlined /> },
        ].map((kpi, i) => (
          <Col xs={24} sm={12} lg={4} key={i}>
            <Card size="small">
              <Statistic
                title={kpi.title}
                value={kpi.value}
                prefix={kpi.prefix}
                valueStyle={{ color: kpi.color, fontSize: 20 }}
              />
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]}>
        {/* Strategies */}
        <Col xs={24} xl={16}>
          <Card
            title="Active Strategies"
            extra={<Button size="small" onClick={() => navigate('/strategies')}>View All</Button>}
          >
            <Table
              dataSource={strategies}
              columns={strategyColumns}
              rowKey="id"
              size="small"
              loading={loading}
              pagination={{ pageSize: 5 }}
            />
          </Card>
        </Col>

        {/* Quick Actions */}
        <Col xs={24} xl={8}>
          <Card title="Quick Actions" style={{ marginBottom: 16 }}>
            <Space direction="vertical" style={{ width: '100%' }}>
              {[
                { label: 'New Strategy', path: '/strategies/new' },
                { label: 'Run Backtest', path: '/backtests/new' },
                { label: 'Connect Exchange', path: '/accounts' },
                { label: 'Portfolio Analysis', path: '/portfolio' },
                { label: 'Risk Dashboard', path: '/risk' },
                { label: 'Market Terminal', path: '/terminal' },
                { label: 'On-Chain Analytics', path: '/onchain' },
                { label: 'Prediction Markets', path: '/prediction-markets' },
                { label: 'Hedge Fund Ops', path: '/hedge-fund' },
              ].map(a => (
                <Button key={a.path} block onClick={() => navigate(a.path)} style={{ textAlign: 'left' }}>
                  {a.label}
                </Button>
              ))}
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  )
}
