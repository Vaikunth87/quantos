import { useEffect, useRef, useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import {
  Card,
  Select,
  Row,
  Col,
  Typography,
  Button,
  InputNumber,
  Space,
  message,
  Spin,
  Tag,
  Descriptions,
  DatePicker,
} from 'antd'
import { DownloadOutlined, ReloadOutlined } from '@ant-design/icons'
import { createChart, IChartApi, ISeriesApi, CandlestickData, HistogramData } from 'lightweight-charts'
import api from '../services/api'
import dayjs, { Dayjs } from 'dayjs'

const { RangePicker } = DatePicker

const { Title, Text } = Typography

const TIMEFRAMES = [
  { label: '1 min', value: '1m' },
  { label: '5 min', value: '5m' },
  { label: '15 min', value: '15m' },
  { label: '1 hour', value: '1h' },
  { label: '4 hour', value: '4h' },
  { label: '1 day', value: '1d' },
]

const DATE_RANGES = [
  { label: '1 Day', days: 1 },
  { label: '7 Days', days: 7 },
  { label: '30 Days', days: 30 },
  { label: '90 Days', days: 90 },
  { label: '1 Year', days: 365 },
]

export default function MarketData() {
  const chartContainerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null)

  const [selectedExchange, setSelectedExchange] = useState('delta_exchange')
  const [selectedPair, setSelectedPair] = useState('BTCUSD')
  const [selectedTimeframe, setSelectedTimeframe] = useState('1h')
  const [daysBack, setDaysBack] = useState(30)
  const [backfillRange, setBackfillRange] = useState<[Dayjs, Dayjs] | null>(null)

  // Fetch available pairs
  const { data: pairsData } = useQuery({
    queryKey: ['pairs', selectedExchange],
    queryFn: () => api.get(`/market/pairs?exchange=${selectedExchange}`).then((r) => r.data),
  })

  // Calculate from/to dates
  const toDate = dayjs().toISOString()
  const fromDate = dayjs().subtract(daysBack, 'day').toISOString()

  // Fetch OHLCV data
  const {
    data: ohlcvData,
    isLoading: ohlcvLoading,
    refetch: refetchOhlcv,
  } = useQuery({
    queryKey: ['ohlcv', selectedPair, selectedTimeframe, daysBack],
    queryFn: () =>
      api
        .get('/market/ohlcv', {
          params: {
            exchange: selectedExchange,
            pair: selectedPair,
            timeframe: selectedTimeframe,
            from: fromDate,
            to: toDate,
          },
        })
        .then((r) => r.data),
    enabled: !!selectedPair,
  })

  // Fetch data status
  const { data: statusData, refetch: refetchStatus } = useQuery({
    queryKey: ['ohlcv-status', selectedPair],
    queryFn: () =>
      api
        .get('/market/ohlcv/status', {
          params: { exchange: selectedExchange, pair: selectedPair },
        })
        .then((r) => r.data),
    enabled: !!selectedPair,
  })

  // Backfill mutation
  const backfillMutation = useMutation({
    mutationFn: (params: { pair: string; days_back?: number; timeframes: string; start_date?: string; end_date?: string }) => {
      const qs = new URLSearchParams({ pair: params.pair, timeframes: params.timeframes })
      if (params.start_date && params.end_date) {
        qs.set('start_date', params.start_date)
        qs.set('end_date', params.end_date)
      } else {
        qs.set('days_back', String(params.days_back ?? 30))
      }
      return api.post(`/market/backfill?${qs.toString()}`)
    },
    onSuccess: (res) => {
      message.success(`Backfill started! Task ID: ${res.data.task_id}`)
      // Poll for completion
      const taskId = res.data.task_id
      const interval = setInterval(async () => {
        try {
          const { data } = await api.get(`/market/backfill/status/${taskId}`)
          if (data.status === 'SUCCESS') {
            message.success(`Backfill complete: ${JSON.stringify(data.result)}`)
            clearInterval(interval)
            refetchOhlcv()
            refetchStatus()
          } else if (data.status === 'FAILURE') {
            message.error(`Backfill failed: ${data.error}`)
            clearInterval(interval)
          }
        } catch {
          clearInterval(interval)
        }
      }, 3000)
    },
    onError: (err: any) => message.error(err.response?.data?.detail || 'Backfill failed'),
  })

  // Initialize chart
  useEffect(() => {
    if (!chartContainerRef.current) return

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { color: '#1a1a2e' },
        textColor: '#d1d4dc',
      },
      grid: {
        vertLines: { color: '#2B2B43' },
        horzLines: { color: '#2B2B43' },
      },
      width: chartContainerRef.current.clientWidth,
      height: 500,
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
      },
    })

    const candleSeries = chart.addCandlestickSeries({
      upColor: '#26a69a',
      downColor: '#ef5350',
      borderVisible: false,
      wickUpColor: '#26a69a',
      wickDownColor: '#ef5350',
    })

    const volumeSeries = chart.addHistogramSeries({
      color: '#26a69a',
      priceFormat: { type: 'volume' },
      priceScaleId: '',
    })

    volumeSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    })

    chartRef.current = chart
    candleSeriesRef.current = candleSeries
    volumeSeriesRef.current = volumeSeries

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({ width: chartContainerRef.current.clientWidth })
      }
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      chart.remove()
    }
  }, [])

  // Update chart data
  useEffect(() => {
    if (!ohlcvData?.data || !candleSeriesRef.current || !volumeSeriesRef.current) return

    const candles: CandlestickData[] = ohlcvData.data.map((d: any) => ({
      time: d.time,
      open: d.open,
      high: d.high,
      low: d.low,
      close: d.close,
    }))

    const volumes: HistogramData[] = ohlcvData.data.map((d: any) => ({
      time: d.time,
      value: d.volume,
      color: d.close >= d.open ? '#26a69a80' : '#ef535080',
    }))

    candleSeriesRef.current.setData(candles)
    volumeSeriesRef.current.setData(volumes)
    chartRef.current?.timeScale().fitContent()
  }, [ohlcvData])

  const handleBackfill = () => {
    backfillMutation.mutate({
      pair: selectedPair,
      days_back: daysBack,
      timeframes: `${selectedTimeframe},1h,1d`,
    })
  }

  const handleRangeBackfill = () => {
    if (!backfillRange) {
      message.warning('Please select a date range first')
      return
    }
    backfillMutation.mutate({
      pair: selectedPair,
      timeframes: `${selectedTimeframe},1h,1d`,
      start_date: backfillRange[0].format('YYYY-MM-DD'),
      end_date: backfillRange[1].format('YYYY-MM-DD'),
    })
  }

  return (
    <div>
      <Title level={3}>Market Data</Title>

      {/* Controls */}
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={4}>
            <Text strong>Exchange</Text>
            <Select
              style={{ width: '100%', marginTop: 4 }}
              value={selectedExchange}
              onChange={(v) => {
                setSelectedExchange(v)
                setSelectedPair(v === 'coindcx' ? 'BTCUSDT' : 'BTCUSD')
              }}
              options={[
                { label: 'Delta Exchange', value: 'delta_exchange' },
                { label: 'CoinDCX', value: 'coindcx' },
              ]}
            />
          </Col>
          <Col xs={24} sm={5}>
            <Text strong>Pair</Text>
            <Select
              style={{ width: '100%', marginTop: 4 }}
              value={selectedPair}
              onChange={setSelectedPair}
              showSearch
              filterOption={(input, option) =>
                (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
              }
              options={
                pairsData?.pairs?.map((p: string) => ({ label: p, value: p })) || [
                  { label: 'BTCUSD', value: 'BTCUSD' },
                  { label: 'ETHUSD', value: 'ETHUSD' },
                ]
              }
            />
          </Col>
          <Col xs={24} sm={6}>
            <Text strong>Timeframe</Text>
            <Select
              style={{ width: '100%', marginTop: 4 }}
              value={selectedTimeframe}
              onChange={setSelectedTimeframe}
              options={TIMEFRAMES}
            />
          </Col>
          <Col xs={24} sm={4}>
            <Text strong>Days Back</Text>
            <InputNumber
              style={{ width: '100%', marginTop: 4 }}
              min={1}
              max={365}
              value={daysBack}
              onChange={(v) => setDaysBack(v || 30)}
            />
          </Col>
          <Col xs={24} sm={8}>
            <div style={{ marginTop: 20 }}>
              <Space>
                {DATE_RANGES.map((r) => (
                  <Button
                    key={r.days}
                    size="small"
                    type={daysBack === r.days ? 'primary' : 'default'}
                    onClick={() => setDaysBack(r.days)}
                  >
                    {r.label}
                  </Button>
                ))}
              </Space>
            </div>
          </Col>
        </Row>
        <Row style={{ marginTop: 12 }} gutter={[0, 8]}>
          <Col span={24}>
            <Space wrap>
              <Button
                icon={<DownloadOutlined />}
                onClick={handleBackfill}
                loading={backfillMutation.isPending}
                type="primary"
              >
                Backfill Data
              </Button>
              <Button icon={<ReloadOutlined />} onClick={() => refetchOhlcv()}>
                Refresh
              </Button>
            </Space>
          </Col>
          <Col span={24}>
            <Space wrap align="center">
              <RangePicker
                value={backfillRange}
                onChange={(dates) => setBackfillRange(dates as [Dayjs, Dayjs] | null)}
                disabledDate={(d) => d.isAfter(dayjs())}
                presets={[
                  { label: 'Year 2024', value: [dayjs('2024-01-01'), dayjs('2024-12-31')] },
                  { label: 'Year 2023', value: [dayjs('2023-01-01'), dayjs('2023-12-31')] },
                  { label: 'Last 6 Months', value: [dayjs().subtract(6, 'month'), dayjs()] },
                  { label: 'Last 1 Year', value: [dayjs().subtract(1, 'year'), dayjs()] },
                ]}
              />
              <Button
                icon={<DownloadOutlined />}
                onClick={handleRangeBackfill}
                loading={backfillMutation.isPending}
                disabled={!backfillRange}
              >
                Backfill Range
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* Chart */}
      <Card
        title={
          <Space>
            <span>{selectedPair}</span>
            <Tag>{selectedTimeframe}</Tag>
            {ohlcvData && <Tag color="blue">{ohlcvData.count} candles</Tag>}
            {ohlcvLoading && <Spin size="small" />}
          </Space>
        }
      >
        <div ref={chartContainerRef} />
        {ohlcvData?.count === 0 && !ohlcvLoading && (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <Text type="secondary">
              No data available for this pair/timeframe. Click "Backfill Data" to fetch historical data from Delta Exchange.
            </Text>
          </div>
        )}
      </Card>

      {/* Data Status */}
      {statusData?.timeframes?.length > 0 && (
        <Card title="Available Data" style={{ marginTop: 16 }}>
          <Descriptions column={1} size="small" bordered>
            {statusData.timeframes.map((tf: any) => (
              <Descriptions.Item key={tf.timeframe} label={tf.timeframe}>
                {tf.count} candles | {tf.earliest?.slice(0, 10)} to {tf.latest?.slice(0, 10)}
              </Descriptions.Item>
            ))}
          </Descriptions>
        </Card>
      )}
    </div>
  )
}
