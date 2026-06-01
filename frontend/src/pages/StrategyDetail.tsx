import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Card,
  Descriptions,
  Tag,
  Typography,
  Spin,
  Empty,
  Button,
  Table,
  Space,
  message,
  Alert,
  Statistic,
  Row,
  Col,
  Modal,
  Input,
  Upload,
  Select,
  Tooltip,
} from 'antd'
import {
  PlayCircleOutlined,
  PauseCircleOutlined,
  ArrowLeftOutlined,
  EditOutlined,
  DeleteOutlined,
  UploadOutlined,
  DownloadOutlined,
} from '@ant-design/icons'
import api from '../services/api'

const { Title, Text } = Typography

interface TradeRecord {
  side: string
  price: number
  quantity: number
  order_type: string
  executed_at: string
  is_paper: boolean
}

interface LiveEvent {
  type: string
  strategy_id: string
  data: any
  timestamp: string
}

export default function StrategyDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [wsEvents, setWsEvents] = useState<LiveEvent[]>([])
  const wsRef = useRef<WebSocket | null>(null)
  const [editConfigOpen, setEditConfigOpen] = useState(false)
  const [configText, setConfigText] = useState('')
  const [engine, setEngine] = useState<'custom' | 'hummingbot'>('custom')

  const { data: strategy, isLoading } = useQuery({
    queryKey: ['strategy', id],
    queryFn: () => api.get(`/strategies/${id}`).then((r) => r.data),
    enabled: !!id,
    refetchInterval: 5000,
  })

  const { data: liveStatus } = useQuery({
    queryKey: ['strategy-live', id],
    queryFn: () => api.get(`/strategies/${id}/live`).then((r) => r.data),
    enabled: !!id && strategy?.status === 'running',
    refetchInterval: 3000,
  })

  const startMutation = useMutation({
    mutationFn: () => api.post(`/strategies/${id}/start?engine=${engine}`),
    onSuccess: () => {
      message.success('Strategy started')
      queryClient.invalidateQueries({ queryKey: ['strategy', id] })
    },
    onError: (err: any) => message.error(err.response?.data?.detail || 'Failed to start'),
  })

  const stopMutation = useMutation({
    mutationFn: () => api.post(`/strategies/${id}/stop`),
    onSuccess: () => {
      message.success('Strategy stopped')
      queryClient.invalidateQueries({ queryKey: ['strategy', id] })
    },
    onError: (err: any) => message.error(err.response?.data?.detail || 'Failed to stop'),
  })

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/strategies/${id}`),
    onSuccess: () => {
      message.success('Strategy deleted')
      navigate('/strategies')
    },
    onError: (err: any) => message.error(err.response?.data?.detail || 'Failed to delete'),
  })

  const updateMutation = useMutation({
    mutationFn: (config: any) => api.put(`/strategies/${id}`, { config }),
    onSuccess: () => {
      message.success('Configuration updated')
      queryClient.invalidateQueries({ queryKey: ['strategy', id] })
      setEditConfigOpen(false)
    },
    onError: (err: any) => message.error(err.response?.data?.detail || 'Failed to update'),
  })

  const uploadMutation = useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData()
      formData.append('file', file)
      return api.post(`/strategies/${id}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    },
    onSuccess: () => {
      message.success('Script uploaded successfully')
      queryClient.invalidateQueries({ queryKey: ['strategy', id] })
    },
    onError: (err: any) => message.error(err.response?.data?.detail || 'Upload failed'),
  })

  // WebSocket for live events
  useEffect(() => {
    if (strategy?.status !== 'running') return

    const token = localStorage.getItem('access_token')
    if (!token) return

    const wsUrl = `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.hostname}:8000/ws/v1/live?token=${token}`
    const ws = new WebSocket(wsUrl)

    ws.onmessage = (event) => {
      try {
        const data: LiveEvent = JSON.parse(event.data)
        if (data.strategy_id === id) {
          setWsEvents((prev) => [data, ...prev].slice(0, 50))
        }
      } catch {}
    }

    ws.onerror = () => {} // Silently ignore WS errors
    wsRef.current = ws

    return () => {
      ws.close()
      wsRef.current = null
    }
  }, [strategy?.status, id])

  if (isLoading) return <Spin size="large" />
  if (!strategy) return <Empty description="Strategy not found" />

  const statusColors: Record<string, string> = {
    running: 'green',
    stopped: 'default',
    error: 'red',
    starting: 'blue',
  }

  const isRunning = strategy.status === 'running' || strategy.status === 'starting'
  const trades: TradeRecord[] = liveStatus?.recent_trades || []

  const tradeColumns = [
    {
      title: 'Time',
      dataIndex: 'executed_at',
      key: 'time',
      render: (t: string) => new Date(t).toLocaleTimeString(),
    },
    {
      title: 'Side',
      dataIndex: 'side',
      key: 'side',
      render: (s: string) => (
        <Tag color={s === 'buy' ? 'green' : 'red'}>{s.toUpperCase()}</Tag>
      ),
    },
    { title: 'Price', dataIndex: 'price', key: 'price' },
    { title: 'Size', dataIndex: 'quantity', key: 'quantity' },
    { title: 'Type', dataIndex: 'order_type', key: 'order_type' },
  ]

  const handleStart = () => {
    if (!strategy.is_paper) {
      Modal.confirm({
        title: 'Start LIVE Trading',
        content: (
          <div>
            <p>You are about to start this strategy with <strong>LIVE trading</strong> on a real exchange.</p>
            <p>This will place <strong>real orders</strong> using <strong>real funds</strong>. Make sure you understand the risks.</p>
            <p>Consider testing with Paper Trading first if you haven't already.</p>
          </div>
        ),
        okText: 'Start Live Trading',
        okType: 'danger',
        onOk: () => startMutation.mutate(),
      })
    } else {
      startMutation.mutate()
    }
  }

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/strategies')}>
          Back
        </Button>
        <Title level={3} style={{ margin: 0 }}>
          {strategy.name}
        </Title>
      </Space>

      {/* Status + Controls */}
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={16}>
            <Descriptions column={2} size="small">
              <Descriptions.Item label="Type">{strategy.strategy_type}</Descriptions.Item>
              <Descriptions.Item label="Pair">{strategy.trading_pair}</Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag color={statusColors[strategy.status]}>{strategy.status}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Mode">
                <Tag color={strategy.is_paper ? 'orange' : 'green'}>
                  {strategy.is_paper ? 'Paper (Testnet)' : 'Live'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Created">
                {new Date(strategy.created_at).toLocaleString()}
              </Descriptions.Item>
              {liveStatus?.bot_status?.engine && (
                <Descriptions.Item label="Engine">
                  <Tag color={liveStatus.bot_status.engine === 'hummingbot' ? 'purple' : 'cyan'}>
                    {liveStatus.bot_status.engine === 'hummingbot' ? 'Hummingbot' : 'Custom Engine'}
                  </Tag>
                </Descriptions.Item>
              )}
            </Descriptions>
          </Col>
          <Col xs={24} sm={8} style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
            {isRunning ? (
              <Button
                size="large"
                danger
                icon={<PauseCircleOutlined />}
                onClick={() => stopMutation.mutate()}
                loading={stopMutation.isPending}
              >
                Stop Strategy
              </Button>
            ) : (
              <>
                <Tooltip title="Custom: lightweight async engine. Hummingbot: full connector with WebSocket feeds, order tracking, and reconnection.">
                  <Select
                    value={engine}
                    onChange={setEngine}
                    size="large"
                    style={{ width: 150 }}
                    options={[
                      { value: 'custom', label: 'Custom Engine' },
                      { value: 'hummingbot', label: 'Hummingbot' },
                    ]}
                  />
                </Tooltip>
                <Button
                  size="large"
                  type="primary"
                  icon={<PlayCircleOutlined />}
                  onClick={handleStart}
                  loading={startMutation.isPending}
                >
                  Start Strategy
                </Button>
                <Button
                  size="large"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => {
                    Modal.confirm({
                      title: 'Delete Strategy',
                      content: 'Are you sure you want to delete this strategy? This cannot be undone.',
                      okText: 'Delete',
                      okType: 'danger',
                      onOk: () => deleteMutation.mutate(),
                    })
                  }}
                >
                  Delete
                </Button>
              </>
            )}
          </Col>
        </Row>
      </Card>

      {/* Live Trading Warning */}
      {!strategy.is_paper && isRunning && (
        <Alert
          message="LIVE TRADING ACTIVE"
          description="This strategy is executing real trades with real funds on the exchange."
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
        />
      )}
      {!strategy.is_paper && !isRunning && (
        <Alert
          message="Live Trading Mode"
          description="This strategy is configured for live trading. It will use real funds when started."
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
        />
      )}

      {/* Live Stats */}
      {liveStatus?.bot_status && (
        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col xs={12} sm={6}>
            <Card>
              <Statistic title="Ticks" value={liveStatus.bot_status.tick_count} />
            </Card>
          </Col>
          <Col xs={12} sm={6}>
            <Card>
              <Statistic title="Trades" value={liveStatus.total_trades} />
            </Card>
          </Col>
          <Col xs={12} sm={6}>
            <Card>
              <Statistic title="Errors" value={liveStatus.bot_status.error_count} />
            </Card>
          </Col>
          <Col xs={12} sm={6}>
            <Card>
              <Statistic
                title="Running Since"
                value={new Date(liveStatus.bot_status.started_at).toLocaleTimeString()}
              />
            </Card>
          </Col>
        </Row>
      )}

      {/* Configuration */}
      <Card
        title="Configuration"
        style={{ marginBottom: 16 }}
        extra={
          !isRunning && (
            <Button
              size="small"
              icon={<EditOutlined />}
              onClick={() => {
                setConfigText(JSON.stringify(strategy.config, null, 2))
                setEditConfigOpen(true)
              }}
            >
              Edit
            </Button>
          )
        }
      >
        <pre style={{ margin: 0, fontSize: 13 }}>{JSON.stringify(strategy.config, null, 2)}</pre>
      </Card>

      <Modal
        title="Edit Configuration"
        open={editConfigOpen}
        onCancel={() => setEditConfigOpen(false)}
        onOk={() => {
          try {
            const parsed = JSON.parse(configText)
            updateMutation.mutate(parsed)
          } catch {
            message.error('Invalid JSON')
          }
        }}
        confirmLoading={updateMutation.isPending}
      >
        <Input.TextArea
          rows={12}
          value={configText}
          onChange={(e) => setConfigText(e.target.value)}
          style={{ fontFamily: 'monospace', fontSize: 13 }}
        />
      </Modal>

      {/* Custom Script Upload */}
      {strategy.strategy_type === 'custom_script' && (
        <Card title="Custom Script" style={{ marginBottom: 16 }}>
          <Space direction="vertical" style={{ width: '100%' }}>
            {strategy.script_path ? (
              <Alert
                message="Script uploaded"
                description={`File: ${strategy.script_path.split('/').pop()}`}
                type="success"
                showIcon
              />
            ) : (
              <Alert
                message="No script uploaded"
                description="Upload a .py script file to run this strategy."
                type="warning"
                showIcon
              />
            )}
            <Space>
              <Upload
                accept=".py"
                showUploadList={false}
                beforeUpload={(file) => {
                  uploadMutation.mutate(file)
                  return false
                }}
              >
                <Button icon={<UploadOutlined />} loading={uploadMutation.isPending} disabled={isRunning}>
                  {strategy.script_path ? 'Replace Script' : 'Upload Script'}
                </Button>
              </Upload>
              <Button
                icon={<DownloadOutlined />}
                onClick={() => {
                  window.open('/api/v1/strategies/script-template', '_blank')
                }}
              >
                Download Template
              </Button>
            </Space>
          </Space>
        </Card>
      )}

      {/* Trades */}
      <Card title={`Trades (${trades.length})`} style={{ marginBottom: 16 }}>
        {trades.length > 0 ? (
          <Table
            dataSource={trades}
            columns={tradeColumns}
            rowKey={(r, i) => `${r.executed_at}-${i}`}
            pagination={false}
            size="small"
          />
        ) : (
          <Empty description={isRunning ? 'No trades yet' : 'Start the strategy to see trades'} />
        )}
      </Card>

      {/* Live Events */}
      {wsEvents.length > 0 && (
        <Card title="Live Events" style={{ marginBottom: 16 }}>
          <div style={{ maxHeight: 300, overflow: 'auto' }}>
            {wsEvents.map((evt, i) => (
              <div key={i} style={{ marginBottom: 4, fontFamily: 'monospace', fontSize: 12 }}>
                <Tag color={evt.type === 'trade' ? 'green' : evt.type === 'error' ? 'red' : 'blue'}>
                  {evt.type}
                </Tag>
                <Text type="secondary">{new Date(evt.timestamp).toLocaleTimeString()}</Text>{' '}
                <Text>{JSON.stringify(evt.data)}</Text>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
