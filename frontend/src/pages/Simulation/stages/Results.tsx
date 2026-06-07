import { useEffect, useState } from 'react'
import { Row, Col, Tabs, Typography, Card, Spin, Tag, Statistic } from 'antd'
import ReactMarkdown from 'react-markdown'
import KnowledgeGraph from '../components/KnowledgeGraph'
import AgentCard from '../components/AgentCard'
import AgentChat from '../components/AgentChat'
import {
  getGraphData, getProfiles, getSimulationConfig,
  generateReport, getReportBySimulation, getReportStatus,
} from '../../../services/simulation'
import type { GraphData, AgentProfile, SimConfig, Report, GraphNode } from '../../../types/simulation'

const { Title, Text } = Typography

interface Props {
  graphId: string
  simulationId: string
}

export default function Results({ graphId, simulationId }: Props) {
  const [graphData, setGraphData] = useState<GraphData | null>(null)
  const [profiles, setProfiles] = useState<AgentProfile[]>([])
  const [config, setConfig] = useState<SimConfig | null>(null)
  const [report, setReport] = useState<Report | null>(null)
  const [selectedAgent, setSelectedAgent] = useState<AgentProfile | null>(null)
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [gd, pr, cfg] = await Promise.all([
          getGraphData(graphId),
          getProfiles(simulationId),
          getSimulationConfig(simulationId),
        ])
        setGraphData(gd)
        setProfiles(pr)
        setConfig(cfg)
        if (pr.length) setSelectedAgent(pr[0])

        const genRes = await generateReport(simulationId)
        let rep: any = { status: 'generating' }
        while (rep.status === 'generating' || rep.status === 'pending') {
          await new Promise(r => setTimeout(r, 3000))
          rep = await getReportStatus(genRes.task_id)
        }
        const reportData = await getReportBySimulation(simulationId)
        setReport(reportData)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [graphId, simulationId])

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
        <Spin size="large" tip="Loading simulation results..." />
      </div>
    )
  }

  const leftTabs = [
    {
      key: 'graph',
      label: 'Knowledge Graph',
      children: graphData ? (
        <div style={{ height: 460 }}>
          <KnowledgeGraph
            data={graphData}
            selectedNodeId={selectedNode?.id}
            onNodeClick={node => setSelectedNode(node)}
          />
          {selectedNode && (
            <Card size="small" style={{ marginTop: 8, border: '1px solid #e5e7eb' }}>
              <Text strong>{selectedNode.label}</Text>
              <Tag style={{ marginLeft: 8 }}>{selectedNode.type}</Tag>
            </Card>
          )}
        </div>
      ) : <Text type="secondary">Graph data unavailable</Text>,
    },
    {
      key: 'report',
      label: 'Prediction Report',
      children: report ? (
        <div style={{ maxHeight: 500, overflowY: 'auto', padding: '0 4px' }}>
          <ReactMarkdown>{report.content}</ReactMarkdown>
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <Spin tip="Generating prediction report..." />
        </div>
      ),
    },
  ]

  return (
    <div style={{ padding: '24px', background: '#fff', minHeight: '100%' }}>
      <Title level={3} style={{ color: '#1a1a1a', marginBottom: 4 }}>Simulation Results</Title>
      <Text type="secondary" style={{ fontSize: 13 }}>
        {profiles.length} agents simulated · {graphData?.nodes.length ?? 0} entities in knowledge graph
      </Text>

      {config && (
        <Row gutter={16} style={{ marginTop: 16, marginBottom: 20 }}>
          <Col span={6}><Statistic title="Simulation Hours" value={config.simulation_hours} /></Col>
          <Col span={6}><Statistic title="Total Rounds" value={config.total_rounds} /></Col>
          <Col span={6}><Statistic title="Agents" value={config.agent_count} /></Col>
          <Col span={6}><Statistic title="Round Duration" value={`${config.round_duration_minutes}min`} /></Col>
        </Row>
      )}

      <Row gutter={16}>
        <Col span={14}>
          <Tabs items={leftTabs} />
        </Col>
        <Col span={10}>
          <Card
            size="small"
            title={<Text strong style={{ fontSize: 13 }}>Generated Agents ({profiles.length})</Text>}
            style={{ marginBottom: 12, border: '1px solid #e5e7eb', maxHeight: 280, overflowY: 'auto' }}
          >
            {profiles.map(agent => (
              <AgentCard
                key={agent.uuid}
                agent={agent}
                selected={selectedAgent?.uuid === agent.uuid}
                onClick={() => setSelectedAgent(agent)}
              />
            ))}
          </Card>

          {selectedAgent && (
            <Card
              size="small"
              style={{ border: '1px solid #e5e7eb', height: 320 }}
              styles={{ body: { padding: 0, height: '100%' } }}
            >
              <AgentChat simulationId={simulationId} agent={selectedAgent} />
            </Card>
          )}
        </Col>
      </Row>
    </div>
  )
}
