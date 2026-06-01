import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Card,
  Table,
  Typography,
  Tag,
  Select,
  Space,
  Button,
  Tooltip,
  Badge,
  Input,
} from 'antd'
import { ReloadOutlined, CopyOutlined, SearchOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import dayjs from 'dayjs'

const { Title, Text } = Typography

export default function Orders() {
  const navigate = useNavigate()
  const [sideFilter, setSideFilter] = useState<string | undefined>(undefined)
  const [paperFilter, setPaperFilter] = useState<boolean | undefined>(undefined)
  const [orderIdSearch, setOrderIdSearch] = useState('')

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['orders', sideFilter, paperFilter, orderIdSearch],
    queryFn: () => {
      const params: Record<string, string> = { limit: '200' }
      if (sideFilter) params.side = sideFilter
      if (paperFilter !== undefined) params.is_paper = String(paperFilter)
      if (orderIdSearch) params.order_id = orderIdSearch
      return api.get('/orders', { params }).then((r) => r.data)
    },
    refetchInterval: 5000,
  })

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const columns = [
    {
      title: 'Order ID',
      dataIndex: 'order_id',
      key: 'order_id',
      render: (id: string) => (
        <Space>
          <Text code style={{ fontSize: 12 }}>{id}</Text>
          <Tooltip title="Copy">
            <Button
              type="text"
              size="small"
              icon={<CopyOutlined />}
              onClick={() => copyToClipboard(id)}
            />
          </Tooltip>
        </Space>
      ),
    },
    {
      title: 'Strategy',
      dataIndex: 'strategy_name',
      key: 'strategy_name',
      render: (name: string, record: any) => (
        <a onClick={() => navigate(`/strategies/${record.strategy_id}`)}>{name || record.strategy_id.slice(0, 8)}</a>
      ),
    },
    {
      title: 'Type',
      dataIndex: 'strategy_type',
      key: 'strategy_type',
      render: (t: string) => <Tag>{t}</Tag>,
    },
    {
      title: 'Pair',
      dataIndex: 'trading_pair',
      key: 'trading_pair',
    },
    {
      title: 'Side',
      dataIndex: 'side',
      key: 'side',
      render: (side: string) => (
        <Tag color={side === 'buy' ? 'green' : 'red'}>{side.toUpperCase()}</Tag>
      ),
    },
    {
      title: 'Price',
      dataIndex: 'price',
      key: 'price',
      render: (p: number) => p.toLocaleString('en-US', { minimumFractionDigits: 2 }),
    },
    {
      title: 'Quantity',
      dataIndex: 'quantity',
      key: 'quantity',
    },
    {
      title: 'Notional',
      dataIndex: 'notional',
      key: 'notional',
      render: (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
    },
    {
      title: 'Mode',
      dataIndex: 'is_paper',
      key: 'is_paper',
      render: (p: boolean) => (
        <Tag color={p ? 'orange' : 'green'}>{p ? 'Paper' : 'Live'}</Tag>
      ),
    },
    {
      title: 'Executed At',
      dataIndex: 'executed_at',
      key: 'executed_at',
      render: (ts: string) => dayjs(ts).format('YYYY-MM-DD HH:mm:ss'),
    },
  ]

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <Title level={3} style={{ marginBottom: 4 }}>Order Log</Title>
          <Text type="secondary">Every order placed by your strategies, each with a unique traceable ID</Text>
        </div>
        <Button icon={<ReloadOutlined />} onClick={() => refetch()}>Refresh</Button>
      </div>

      {/* Filters */}
      <Card style={{ marginBottom: 16 }}>
        <Space wrap>
          <Input
            placeholder="Search Order ID"
            prefix={<SearchOutlined />}
            allowClear
            style={{ width: 220 }}
            value={orderIdSearch}
            onChange={(e) => setOrderIdSearch(e.target.value)}
          />
          <Select
            placeholder="Side"
            allowClear
            style={{ width: 120 }}
            value={sideFilter}
            onChange={setSideFilter}
            options={[
              { label: 'Buy', value: 'buy' },
              { label: 'Sell', value: 'sell' },
            ]}
          />
          <Select
            placeholder="Mode"
            allowClear
            style={{ width: 140 }}
            value={paperFilter}
            onChange={setPaperFilter}
            options={[
              { label: 'Paper Trading', value: true },
              { label: 'Live Trading', value: false },
            ]}
          />
          {data && (
            <Badge count={data.count} showZero overflowCount={999}>
              <Tag style={{ marginLeft: 8 }}>Total Orders</Tag>
            </Badge>
          )}
        </Space>
      </Card>

      <Card>
        <Table
          dataSource={data?.orders}
          columns={columns}
          rowKey="id"
          loading={isLoading}
          pagination={{ pageSize: 50, showSizeChanger: true }}
          size="small"
          scroll={{ x: 'max-content' }}
        />
      </Card>
    </div>
  )
}
