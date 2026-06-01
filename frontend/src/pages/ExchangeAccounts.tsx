import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Card,
  Button,
  Table,
  Modal,
  Form,
  Input,
  Select,
  Switch,
  Tag,
  Typography,
  message,
  Popconfirm,
  Space,
} from 'antd'
import { PlusOutlined, DeleteOutlined, CheckCircleOutlined } from '@ant-design/icons'
import api from '../services/api'

const { Title, Text } = Typography

export default function ExchangeAccounts() {
  const [modalOpen, setModalOpen] = useState(false)
  const [form] = Form.useForm()
  const queryClient = useQueryClient()

  const { data: accounts, isLoading } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => api.get('/accounts').then((r) => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (values: any) => api.post('/accounts', values),
    onSuccess: () => {
      message.success('Exchange account connected')
      queryClient.invalidateQueries({ queryKey: ['accounts'] })
      setModalOpen(false)
      form.resetFields()
    },
    onError: (err: any) => message.error(err.response?.data?.detail || 'Failed to connect'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/accounts/${id}`),
    onSuccess: () => {
      message.success('Account disconnected')
      queryClient.invalidateQueries({ queryKey: ['accounts'] })
    },
  })

  const verifyMutation = useMutation({
    mutationFn: (id: string) => api.post(`/accounts/${id}/verify`),
    onSuccess: (res) => {
      if (res.data.is_valid) {
        message.success('Connection verified successfully')
      } else {
        message.error(`Verification failed: ${res.data.error}`)
      }
      queryClient.invalidateQueries({ queryKey: ['accounts'] })
    },
  })

  const columns = [
    { title: 'Exchange', dataIndex: 'exchange', key: 'exchange' },
    { title: 'Label', dataIndex: 'label', key: 'label' },
    {
      title: 'Network',
      dataIndex: 'is_testnet',
      key: 'is_testnet',
      render: (testnet: boolean) => (
        <Tag color={testnet ? 'orange' : 'blue'}>{testnet ? 'Testnet' : 'Mainnet'}</Tag>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'is_valid',
      key: 'is_valid',
      render: (valid: boolean) => (
        <Tag color={valid ? 'green' : 'red'}>{valid ? 'Connected' : 'Invalid'}</Tag>
      ),
    },
    {
      title: 'Created',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date: string) => new Date(date).toLocaleDateString(),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button
            size="small"
            icon={<CheckCircleOutlined />}
            onClick={() => verifyMutation.mutate(record.id)}
            loading={verifyMutation.isPending}
          >
            Verify
          </Button>
          <Popconfirm
            title="Disconnect this exchange account?"
            onConfirm={() => deleteMutation.mutate(record.id)}
          >
            <Button size="small" danger icon={<DeleteOutlined />}>
              Remove
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={3}>Exchange Accounts</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>
          Connect Exchange
        </Button>
      </div>

      <Card>
        <Table
          dataSource={accounts}
          columns={columns}
          rowKey="id"
          loading={isLoading}
          pagination={false}
        />
      </Card>

      <Modal
        title="Connect Exchange"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={createMutation.isPending}
      >
        <Form form={form} layout="vertical" onFinish={(v) => createMutation.mutate(v)}>
          <Form.Item name="exchange" label="Exchange" rules={[{ required: true }]} initialValue="delta_exchange">
            <Select>
              <Select.Option value="delta_exchange">Delta Exchange</Select.Option>
              <Select.Option value="coindcx">CoinDCX</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="label" label="Label (optional)">
            <Input placeholder="e.g., My Trading Account" />
          </Form.Item>
          <Form.Item name="api_key" label="API Key" rules={[{ required: true }]}>
            <Input.Password placeholder="Enter your API key" />
          </Form.Item>
          <Form.Item name="api_secret" label="API Secret" rules={[{ required: true }]}>
            <Input.Password placeholder="Enter your API secret" />
          </Form.Item>
          <Form.Item name="is_testnet" label="Testnet" valuePropName="checked" initialValue={true}>
            <Switch checkedChildren="Testnet" unCheckedChildren="Mainnet" />
          </Form.Item>
          <Text type="secondary">
            Use Testnet for paper trading with fake funds. Create API keys with trade-only permissions (no withdrawal).
          </Text>
        </Form>
      </Modal>
    </div>
  )
}
