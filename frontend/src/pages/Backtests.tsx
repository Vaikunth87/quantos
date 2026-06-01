import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Card,
  Table,
  Tag,
  Typography,
  Empty,
  Button,
  Modal,
  Form,
  Select,
  InputNumber,
  DatePicker,
  Space,
  message,
  Row,
  Col,
  Statistic,
  Descriptions,
  Spin,
} from 'antd'
import { PlusOutlined, LineChartOutlined } from '@ant-design/icons'
import { createChart, IChartApi, ISeriesApi } from 'lightweight-charts'
import dayjs from 'dayjs'
import api from '../services/api'

const { Title, Text } = Typography
const { RangePicker } = DatePicker

interface BacktestResult {
  id: string
  strategy_id: string
  status: string
  config: {
    start_date: string
    end_date: string
    initial_capital: number
    commission: number
    timeframe: string
  }
  results: {
    initial_capital: number
    final_value: number
    total_return_pct: number
    sharpe_ratio: number | null
    max_drawdown_pct: number
    total_trades: number
    winning_trades: number
    losing_trades: number
    win_rate_pct: number
  } | null
  equity_curve: { timestamp: string; equity: number }[] | null
  trade_log: any[] | null
  error_message: string | null
  created_at: string
}

function EquityChart({ data }: { data: { timestamp: string; equity: number }[] }) {
  const chartRef = useRef<HTMLDivElement>(null)
  const chartInstance = useRef<IChartApi | null>(null)

  useEffect(() => {
    if (!chartRef.current || !data || data.length === 0) return

    const chart = createChart(chartRef.current, {
      width: chartRef.current.clientWidth,
      height: 300,
      layout: { background: { color: '#141414' }, textColor: '#d1d4dc' },
      grid: {
        vertLines: { color: '#2B2B43' },
        horzLines: { color: '#2B2B43' },
      },
      timeScale: { timeVisible: true },
    })

    const series = chart.addLineSeries({
      color: '#2962FF',
      lineWidth: 2,
    }) as ISeriesApi<'Line'>

    const chartData = data
      .map((d) => ({
        time: (new Date(d.timestamp).getTime() / 1000) as any,
        value: d.equity,
      }))
      .sort((a, b) => a.time - b.time)

    series.setData(chartData)
    chart.timeScale().fitContent()
    chartInstance.current = chart

    const handleResize = () => {
      if (chartRef.current) {
        chart.applyOptions({ width: chartRef.current.clientWidth })
      }
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      chart.remove()
    }
  }, [data])

  return <div ref={chartRef} />
}

export default function Backtests() {
  const [modalOpen, setModalOpen] = useState(false)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [form] = Form.useForm()
  const queryClient = useQueryClient()

  const { data: backtests, isLoading } = useQuery({
    queryKey: ['backtests'],
    queryFn: () => api.get('/backtests').then((r) => r.data),
    refetchInterval: 5000,
  })

  const { data: strategies } = useQuery({
    queryKey: ['strategies'],
    queryFn: () => api.get('/strategies').then((r) => r.data),
  })

  const { data: backtestDetail } = useQuery({
    queryKey: ['backtest', detailId],
    queryFn: () => api.get(`/backtests/${detailId}`).then((r) => r.data),
    enabled: !!detailId,
    refetchInterval: (query) => {
      const bt = query.state.data as BacktestResult | undefined
      return bt && (bt.status === 'pending' || bt.status === 'running') ? 3000 : false
    },
  })

  const createMutation = useMutation({
    mutationFn: (values: any) => api.post('/backtests', values),
    onSuccess: (res) => {
      message.success('Backtest submitted')
      queryClient.invalidateQueries({ queryKey: ['backtests'] })
      setModalOpen(false)
      setDetailId(res.data.id)
      form.resetFields()
    },
    onError: (err: any) => message.error(err.response?.data?.detail || 'Failed to create backtest'),
  })

  const handleCreate = () => {
    form.validateFields().then((values) => {
      const [start, end] = values.date_range
      createMutation.mutate({
        strategy_id: values.strategy_id,
        config: {
          start_date: start.toISOString(),
          end_date: end.toISOString(),
          initial_capital: values.initial_capital || 10000,
          commission: (values.commission || 0.1) / 100,
          timeframe: values.timeframe || '1h',
        },
      })
    })
  }

  const columns = [
    {
      title: 'Strategy',
      dataIndex: 'strategy_id',
      key: 'strategy_id',
      render: (id: string) => {
        const s = strategies?.find((st: any) => st.id === id)
        return s ? `${s.name} (${s.strategy_type})` : id.slice(0, 8)
      },
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const colors: Record<string, string> = {
          completed: 'green', pending: 'blue', running: 'processing', failed: 'red',
        }
        return <Tag color={colors[status]}>{status}</Tag>
      },
    },
    {
      title: 'Return',
      key: 'return',
      render: (_: any, record: BacktestResult) => {
        if (!record.results) return '-'
        const ret = record.results.total_return_pct
        return (
          <Text style={{ color: ret >= 0 ? '#52c41a' : '#ff4d4f' }}>
            {ret >= 0 ? '+' : ''}{ret}%
          </Text>
        )
      },
    },
    {
      title: 'Trades',
      key: 'trades',
      render: (_: any, record: BacktestResult) => record.results?.total_trades ?? '-',
    },
    {
      title: 'Created',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date: string) => new Date(date).toLocaleString(),
    },
    {
      title: '',
      key: 'actions',
      render: (_: any, record: BacktestResult) => (
        <Button
          size="small"
          icon={<LineChartOutlined />}
          onClick={() => setDetailId(record.id)}
          disabled={record.status === 'pending' || record.status === 'running'}
        >
          View
        </Button>
      ),
    },
  ]

  const tradeLogColumns = [
    {
      title: 'Time',
      dataIndex: 'datetime',
      key: 'datetime',
      render: (t: string) => t ? new Date(t).toLocaleString() : '-',
    },
    {
      title: 'Side',
      dataIndex: 'side',
      key: 'side',
      render: (s: string) => (
        <Tag color={s === 'buy' ? 'green' : 'red'}>{s?.toUpperCase()}</Tag>
      ),
    },
    {
      title: 'Price',
      dataIndex: 'price',
      key: 'price',
      render: (p: number) => p?.toFixed(2),
    },
    {
      title: 'Size',
      dataIndex: 'size',
      key: 'size',
      render: (s: number) => s?.toFixed(6),
    },
    {
      title: 'Commission',
      dataIndex: 'commission',
      key: 'commission',
      render: (c: number) => c?.toFixed(4),
    },
  ]

  const detail: BacktestResult | null = backtestDetail || null

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={3}>Backtests</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>
          New Backtest
        </Button>
      </div>

      <Card style={{ marginBottom: 16 }}>
        {backtests?.length ? (
          <Table
            dataSource={backtests}
            columns={columns}
            rowKey="id"
            loading={isLoading}
            pagination={false}
            size="small"
          />
        ) : (
          <Empty description="No backtests yet. Click 'New Backtest' to get started." />
        )}
      </Card>

      {/* Backtest Detail View */}
      {detail && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Title level={4} style={{ margin: 0 }}>
              Backtest Results
            </Title>
            <Button size="small" onClick={() => setDetailId(null)}>Close</Button>
          </div>

          {(detail.status === 'pending' || detail.status === 'running') && (
            <Card style={{ marginBottom: 16, textAlign: 'center' }}>
              <Spin size="large" />
              <div style={{ marginTop: 12 }}>
                <Text>Backtest is {detail.status}...</Text>
              </div>
            </Card>
          )}

          {detail.status === 'failed' && (
            <Card style={{ marginBottom: 16 }}>
              <Tag color="red">Failed</Tag>
              <Text type="danger">{detail.error_message}</Text>
            </Card>
          )}

          {detail.status === 'completed' && detail.results && (
            <>
              {/* Metrics Cards */}
              <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                <Col xs={12} sm={6}>
                  <Card>
                    <Statistic
                      title="Total Return"
                      value={detail.results.total_return_pct}
                      suffix="%"
                      precision={2}
                      valueStyle={{ color: detail.results.total_return_pct >= 0 ? '#52c41a' : '#ff4d4f' }}
                    />
                  </Card>
                </Col>
                <Col xs={12} sm={6}>
                  <Card>
                    <Statistic
                      title="Final Value"
                      value={detail.results.final_value}
                      prefix="$"
                      precision={2}
                    />
                  </Card>
                </Col>
                <Col xs={12} sm={6}>
                  <Card>
                    <Statistic
                      title="Sharpe Ratio"
                      value={detail.results.sharpe_ratio ?? 'N/A'}
                      precision={detail.results.sharpe_ratio ? 4 : 0}
                    />
                  </Card>
                </Col>
                <Col xs={12} sm={6}>
                  <Card>
                    <Statistic
                      title="Max Drawdown"
                      value={detail.results.max_drawdown_pct}
                      suffix="%"
                      precision={2}
                      valueStyle={{ color: '#ff4d4f' }}
                    />
                  </Card>
                </Col>
                <Col xs={12} sm={6}>
                  <Card>
                    <Statistic title="Total Trades" value={detail.results.total_trades} />
                  </Card>
                </Col>
                <Col xs={12} sm={6}>
                  <Card>
                    <Statistic
                      title="Win Rate"
                      value={detail.results.win_rate_pct}
                      suffix="%"
                      precision={2}
                    />
                  </Card>
                </Col>
                <Col xs={12} sm={6}>
                  <Card>
                    <Statistic
                      title="Won / Lost"
                      value={`${detail.results.winning_trades} / ${detail.results.losing_trades}`}
                    />
                  </Card>
                </Col>
                <Col xs={12} sm={6}>
                  <Card>
                    <Descriptions column={1} size="small">
                      <Descriptions.Item label="Capital">${detail.results.initial_capital}</Descriptions.Item>
                      <Descriptions.Item label="Commission">{(detail.results.commission || 0) * 100}%</Descriptions.Item>
                    </Descriptions>
                  </Card>
                </Col>
              </Row>

              {/* Equity Curve */}
              {detail.equity_curve && detail.equity_curve.length > 0 && (
                <Card title="Equity Curve" style={{ marginBottom: 16 }}>
                  <EquityChart data={detail.equity_curve} />
                </Card>
              )}

              {/* Trade Log */}
              {detail.trade_log && detail.trade_log.length > 0 && (
                <Card title={`Trade Log (${detail.trade_log.length})`} style={{ marginBottom: 16 }}>
                  <Table
                    dataSource={detail.trade_log}
                    columns={tradeLogColumns}
                    rowKey={(_, i) => `trade-${i}`}
                    pagination={{ pageSize: 20 }}
                    size="small"
                  />
                </Card>
              )}
            </>
          )}
        </>
      )}

      {/* Create Backtest Modal */}
      <Modal
        title="New Backtest"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleCreate}
        confirmLoading={createMutation.isPending}
        okText="Run Backtest"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="strategy_id" label="Strategy" rules={[{ required: true }]}>
            <Select placeholder="Select strategy to backtest">
              {strategies
                ?.filter((s: any) => s.strategy_type !== 'custom_script')
                .map((s: any) => (
                  <Select.Option key={s.id} value={s.id}>
                    {s.name} ({s.strategy_type} - {s.trading_pair})
                  </Select.Option>
                ))}
            </Select>
          </Form.Item>

          <Form.Item name="date_range" label="Date Range" rules={[{ required: true }]}>
            <RangePicker
              style={{ width: '100%' }}
              presets={[
                { label: 'Last 7 Days', value: [dayjs().subtract(7, 'd'), dayjs()] },
                { label: 'Last 30 Days', value: [dayjs().subtract(30, 'd'), dayjs()] },
                { label: 'Last 90 Days', value: [dayjs().subtract(90, 'd'), dayjs()] },
              ]}
            />
          </Form.Item>

          <Form.Item name="timeframe" label="Timeframe" initialValue="1h">
            <Select>
              <Select.Option value="1m">1 Minute</Select.Option>
              <Select.Option value="5m">5 Minutes</Select.Option>
              <Select.Option value="1h">1 Hour</Select.Option>
              <Select.Option value="1d">1 Day</Select.Option>
            </Select>
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="initial_capital" label="Initial Capital ($)" initialValue={10000}>
                <InputNumber min={100} step={1000} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="commission" label="Commission (%)" initialValue={0.1}>
                <InputNumber min={0} max={5} step={0.01} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  )
}
