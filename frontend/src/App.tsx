import { BrowserRouter, Routes, Route, Navigate, NavLink } from 'react-router-dom'
import { Layout, Menu, theme } from 'antd'
import {
  DashboardOutlined, LineChartOutlined, RobotOutlined,
  ExperimentOutlined, ShoppingCartOutlined, FundOutlined,
  AlertOutlined, BulbOutlined, GlobalOutlined, FileTextOutlined,
  ThunderboltOutlined, BankOutlined, TrophyOutlined, CodeOutlined,
  ApartmentOutlined, TeamOutlined,
} from '@ant-design/icons'
import SimulationPage from './pages/Simulation'
import AgentTeamPage from './pages/AgentTeam'
import TerminalPage from './pages/Terminal'
import HFTPage from './pages/HFT'
import { useLocation } from 'react-router-dom'

const { Sider, Content } = Layout

const pages = [
  { path: '/dashboard',           label: 'Dashboard',           icon: <DashboardOutlined /> },
  { path: '/portfolio',           label: 'Portfolio',           icon: <FundOutlined /> },
  { path: '/strategies',         label: 'Strategies',          icon: <RobotOutlined /> },
  { path: '/orders',             label: 'Orders',              icon: <ShoppingCartOutlined /> },
  { path: '/backtests',          label: 'Backtests',           icon: <ExperimentOutlined /> },
  { path: '/risk',               label: 'Risk',                icon: <AlertOutlined /> },
  { path: '/intelligence',       label: 'Intelligence',        icon: <BulbOutlined /> },
  { path: '/simulation',         label: 'Simulation',          icon: <ApartmentOutlined /> },
  { path: '/agent-team',         label: 'Agent Team',          icon: <TeamOutlined /> },
  { path: '/news',               label: 'News',                icon: <FileTextOutlined /> },
  { path: '/onchain',            label: 'On-Chain',            icon: <GlobalOutlined /> },
  { path: '/hft',                label: 'HFT',                 icon: <ThunderboltOutlined /> },
  { path: '/hedge-fund',         label: 'Hedge Fund',          icon: <BankOutlined /> },
  { path: '/prediction-markets', label: 'Prediction Markets',  icon: <TrophyOutlined /> },
  { path: '/terminal',           label: 'Terminal',            icon: <CodeOutlined /> },
  { path: '/market',             label: 'Market Data',         icon: <LineChartOutlined /> },
]

function Placeholder({ title }: { title: string }) {
  return (
    <div style={{ padding: 32, color: '#fff' }}>
      <h2 style={{ color: '#7c3aed', marginBottom: 8 }}>{title}</h2>
      <p style={{ color: '#6b7280' }}>This page is under construction.</p>
    </div>
  )
}

function Nav() {
  const { pathname } = useLocation()
  const selected = pages.find(p => pathname.startsWith(p.path))?.path ?? '/dashboard'
  return (
    <Menu
      theme="dark"
      mode="inline"
      selectedKeys={[selected]}
      style={{ background: '#111' }}
      items={pages.map(p => ({
        key: p.path,
        icon: p.icon,
        label: <NavLink to={p.path}>{p.label}</NavLink>,
      }))}
    />
  )
}

export default function App() {
  const { token } = theme.useToken()
  return (
    <BrowserRouter>
      <Layout style={{ minHeight: '100vh', background: '#0a0a0a' }}>
        <Sider
          width={220}
          style={{ background: '#111', borderRight: '1px solid #1f1f1f' }}
          collapsible
        >
          <div style={{
            padding: '16px 20px',
            fontWeight: 700,
            fontSize: 18,
            color: '#7c3aed',
            letterSpacing: 1,
            borderBottom: '1px solid #1f1f1f',
          }}>
            QuantOS
          </div>
          <Nav />
        </Sider>
        <Layout style={{ background: '#0a0a0a' }}>
          <Content>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/simulation/*" element={<SimulationPage />} />
              <Route path="/agent-team/*" element={<AgentTeamPage />} />
              <Route path="/terminal/*" element={<TerminalPage />} />
              <Route path="/hft/*" element={<HFTPage />} />
              {pages.filter(p => ![ '/simulation', '/agent-team', '/terminal', '/hft' ].includes(p.path)).map(p => (
                <Route
                  key={p.path}
                  path={`${p.path}/*`}
                  element={<Placeholder title={p.label} />}
                />
              ))}
            </Routes>
          </Content>
        </Layout>
      </Layout>
    </BrowserRouter>
  )
}
