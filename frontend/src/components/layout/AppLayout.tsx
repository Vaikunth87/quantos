import { useState } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Typography, Button, Badge, Avatar, Dropdown } from 'antd'
import {
  DashboardOutlined, BankOutlined, RobotOutlined, ExperimentOutlined,
  LineChartOutlined, OrderedListOutlined, BarChartOutlined,
  SafetyOutlined, GlobalOutlined, LinkOutlined, BulbOutlined,
  ThunderboltOutlined, FundOutlined, TrophyOutlined, LogoutOutlined,
  UserOutlined, BellOutlined, SettingOutlined,
} from '@ant-design/icons'
import { useAuthStore } from '../../store/authStore'

const { Header, Sider, Content } = Layout
const { Text } = Typography

const menuItems = [
  { key: '/',                   icon: <DashboardOutlined />,   label: 'Dashboard' },
  { type: 'divider' as const },
  { key: 'trading', label: 'TRADING', type: 'group' as const, children: [
    { key: '/strategies',         icon: <RobotOutlined />,       label: 'Strategies' },
    { key: '/orders',             icon: <OrderedListOutlined />, label: 'Order Log' },
    { key: '/hft',                icon: <ThunderboltOutlined />, label: 'HFT Engine' },
  ]},
  { key: 'analysis', label: 'ANALYSIS', type: 'group' as const, children: [
    { key: '/backtests',          icon: <ExperimentOutlined />,  label: 'Backtests' },
    { key: '/portfolio',          icon: <FundOutlined />,        label: 'Portfolio' },
    { key: '/risk',               icon: <SafetyOutlined />,      label: 'Risk' },
    { key: '/factors',            icon: <BarChartOutlined />,    label: 'Factor Lab' },
  ]},
  { key: 'intelligence', label: 'INTELLIGENCE', type: 'group' as const, children: [
    { key: '/terminal',           icon: <GlobalOutlined />,      label: 'Terminal' },
    { key: '/market',             icon: <LineChartOutlined />,   label: 'Market Data' },
    { key: '/news',               icon: <BulbOutlined />,        label: 'News & Events' },
    { key: '/onchain',            icon: <LinkOutlined />,        label: 'On-Chain' },
  ]},
  { key: 'fund', label: 'FUND OPS', type: 'group' as const, children: [
    { key: '/hedge-fund',         icon: <TrophyOutlined />,      label: 'Hedge Fund' },
    { key: '/prediction-markets', icon: <BankOutlined />,        label: 'Prediction Markets' },
  ]},
  { key: '/accounts',             icon: <SettingOutlined />,     label: 'Exchanges' },
]

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuthStore()

  const userMenu = {
    items: [
      { key: 'profile', label: 'Profile', icon: <UserOutlined /> },
      { key: 'settings', label: 'Settings', icon: <SettingOutlined /> },
      { type: 'divider' as const },
      {
        key: 'logout', label: 'Logout', icon: <LogoutOutlined />,
        onClick: () => { logout(); navigate('/login') }
      },
    ]
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        width={220}
        style={{ background: '#fff', borderRight: '1px solid #f0f0f0', overflow: 'auto', height: '100vh', position: 'fixed', left: 0, top: 0, bottom: 0 }}
        trigger={<div style={{ background: '#fff', borderTop: '1px solid #f0f0f0', color: '#666', fontSize: 12 }}>{collapsed ? '▶' : '◀'}</div>}
      >
        <div style={{ padding: '16px', borderBottom: '1px solid #f0f0f0', textAlign: 'center' }}>
          <Text strong style={{ color: '#1677ff', fontSize: collapsed ? 14 : 18 }}>
            {collapsed ? 'QO' : 'QuantOS'}
          </Text>
          {!collapsed && <div style={{ fontSize: 10, color: '#999' }}>Institutional Trading</div>}
        </div>
        <Menu
          mode="inline"
          theme="light"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{ borderRight: 0, fontSize: 13 }}
        />
      </Sider>

      <Layout style={{ marginLeft: collapsed ? 80 : 220, transition: 'all 0.2s' }}>
        <Header style={{
          padding: '0 24px', background: '#fff', borderBottom: '1px solid #f0f0f0',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          position: 'sticky', top: 0, zIndex: 100,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Badge color="green" text={<Text style={{ fontSize: 12, color: '#52c41a' }}>LIVE</Text>} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Badge count={0} size="small">
              <Button type="text" icon={<BellOutlined />} />
            </Badge>
            <Dropdown menu={userMenu} placement="bottomRight">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <Avatar size="small" icon={<UserOutlined />} style={{ background: '#1677ff' }} />
                <Text style={{ fontSize: 13 }}>{user?.display_name || user?.email}</Text>
              </div>
            </Dropdown>
          </div>
        </Header>

        <Content style={{ margin: 24, minHeight: 'calc(100vh - 112px)' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
