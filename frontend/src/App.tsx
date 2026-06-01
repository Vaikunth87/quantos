import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Spin } from 'antd'
import { useAuthStore } from './store/authStore'
import AppLayout from './components/layout/AppLayout'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Terminal from './pages/Terminal'
import ExchangeAccounts from './pages/ExchangeAccounts'
import Strategies from './pages/Strategies'
import StrategyDetail from './pages/StrategyDetail'
import Backtests from './pages/Backtests'
import MarketData from './pages/MarketData'
import Orders from './pages/Orders'
import Portfolio from './pages/Portfolio'
import Risk from './pages/Risk'
import Intelligence from './pages/Intelligence'
import OnChain from './pages/OnChain'
import News from './pages/News'
import Factors from './pages/Factors'
import PredictionMarkets from './pages/PredictionMarkets'
import HFT from './pages/HFT'
import HedgeFund from './pages/HedgeFund'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuthStore()
  if (isLoading) return <div style={{ display: 'flex', justifyContent: 'center', marginTop: 200 }}><Spin size="large" /></div>
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  const { checkAuth } = useAuthStore()
  useEffect(() => { checkAuth() }, [])

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="terminal" element={<Terminal />} />
        <Route path="accounts" element={<ExchangeAccounts />} />
        <Route path="strategies" element={<Strategies />} />
        <Route path="strategies/:id" element={<StrategyDetail />} />
        <Route path="backtests" element={<Backtests />} />
        <Route path="market" element={<MarketData />} />
        <Route path="orders" element={<Orders />} />
        <Route path="portfolio" element={<Portfolio />} />
        <Route path="risk" element={<Risk />} />
        <Route path="intelligence" element={<Intelligence />} />
        <Route path="onchain" element={<OnChain />} />
        <Route path="news" element={<News />} />
        <Route path="factors" element={<Factors />} />
        <Route path="prediction-markets" element={<PredictionMarkets />} />
        <Route path="hft" element={<HFT />} />
        <Route path="hedge-fund" element={<HedgeFund />} />
      </Route>
    </Routes>
  )
}
