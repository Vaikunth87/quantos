import { useState, useEffect } from 'react'
import { Row, Col, Card, Select, Tabs, Statistic, Table, Tag, Typography, Space, Input } from 'antd'
import { SearchOutlined, RiseOutlined, FallOutlined } from '@ant-design/icons'
import api from '../../services/api'

const { Title, Text } = Typography
const { Option } = Select
const { TabPane } = Tabs

export default function Terminal() {
  const [symbol, setSymbol] = useState('BTC/USDT')
  const [overview, setOverview] = useState<any>(null)
  const [fundamentals, setFundamentals] = useState<any>(null)
  const [correlations, setCorrelations] = useState<any>(null)

  useEffect(() => {
    api.get('/intelligence/overview').then(r => setOverview(r.data))
    api.get('/intelligence/correlations').then(r => setCorrelations(r.data))
  }, [])

  useEffect(() => {
    api.get(`/intelligence/fundamentals/${symbol.replace('/', '')}`).then(r => setFundamentals(r.data))
  }, [symbol])

  const macroItems = overview ? [
    { label: 'US 10Y Yield', value: overview.macro?.us_10y_yield, suffix: '%' },
    { label: 'DXY', value: overview.macro?.dxy },
    { label: 'VIX', value: overview.macro?.vix },
    { label: 'Gold', value: overview.macro?.gold, prefix: '$' },
    { label: 'WTI Oil', value: overview.macro?.oil_wti, prefix: '$' },
    { label: 'S&P 500', value: overview.indices?.sp500 },
    { label: 'NASDAQ', value: overview.indices?.nasdaq },
    { label: 'BTC Dom', value: overview.crypto?.btc_dominance, suffix: '%' },
    { label: 'Fear & Greed', value: overview.crypto?.fear_greed_index },
  ] : []

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, alignItems: 'center' }}>
        <Title level={4} style={{ margin: 0 }}>Market Terminal</Title>
        <Input
          prefix={<SearchOutlined />}
          placeholder="Search symbol..."
          style={{ width: 240 }}
          onPressEnter={(e: any) => setSymbol(e.target.value.toUpperCase())}
        />
      </div>

      {/* Macro Ticker */}
      <Card size="small" style={{ marginBottom: 16, background: '#f9f9f9' }}>
        <Row gutter={[16, 8]}>
          {macroItems.map((item, i) => (
            <Col key={i}>
              <Space size={4}>
                <Text type="secondary" style={{ fontSize: 11 }}>{item.label}</Text>
                <Text strong style={{ fontSize: 12 }}>
                  {item.prefix}{item.value?.toFixed(2) ?? '-'}{item.suffix}
                </Text>
              </Space>
            </Col>
          ))}
        </Row>
      </Card>

      <Row gutter={[16, 16]}>
        {/* Crypto Market Overview */}
        <Col xs={24} lg={8}>
          <Card title="Crypto Market" size="small">
            {overview?.crypto && (
              <Space direction="vertical" style={{ width: '100%' }}>
                <Statistic title="Total Market Cap" value={overview.crypto.total_market_cap} prefix="$" />
                <Statistic title="BTC Dominance" value={overview.crypto.btc_dominance} suffix="%" />
                <Statistic title="Fear & Greed" value={overview.crypto.fear_greed_index} />
                <Statistic title="24h Volume" value={overview.crypto.total_volume_24h} prefix="$" />
              </Space>
            )}
          </Card>
        </Col>

        {/* Equity Indices */}
        <Col xs={24} lg={8}>
          <Card title="Equity Indices" size="small">
            {overview?.indices && Object.entries(overview.indices).map(([key, val]: any) => (
              <div key={key} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text>{key.toUpperCase()}</Text>
                <Text strong>{val?.toFixed(2) ?? '-'}</Text>
              </div>
            ))}
          </Card>
        </Col>

        {/* Macro */}
        <Col xs={24} lg={8}>
          <Card title="Macro" size="small">
            {overview?.macro && Object.entries(overview.macro).map(([key, val]: any) => (
              <div key={key} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text>{key.replace(/_/g, ' ').toUpperCase()}</Text>
                <Text strong>{val?.toFixed(2) ?? '-'}</Text>
              </div>
            ))}
          </Card>
        </Col>
      </Row>

      <Card style={{ marginTop: 16 }}>
        <Tabs defaultActiveKey="fundamentals">
          <TabPane tab="Fundamentals" key="fundamentals">
            <Text type="secondary">Select a symbol to view fundamentals</Text>
          </TabPane>
          <TabPane tab="Economic Calendar" key="calendar">
            <Text type="secondary">Upcoming economic events loading...</Text>
          </TabPane>
          <TabPane tab="Earnings" key="earnings">
            <Text type="secondary">Earnings calendar loading...</Text>
          </TabPane>
          <TabPane tab="Correlations" key="correlations">
            <Text type="secondary">Cross-asset correlation matrix loading...</Text>
          </TabPane>
        </Tabs>
      </Card>
    </div>
  )
}
