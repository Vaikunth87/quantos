import ForceGraph2D from 'react-force-graph/ForceGraph2D'
import type { GraphData, GraphNode } from '../../../types/simulation'

const NODE_COLORS: Record<string, string> = {
  MediaOutlet: '#ef4444',
  Entity: '#3b82f6',
  GovernmentAgency: '#8b5cf6',
  Company: '#22c55e',
  Person: '#ec4899',
  Organization: '#f97316',
  InvestorInstitution: '#06b6d4',
  PolicyMaker: '#a855f7',
  DeveloperCommunity: '#14b8a6',
  TechExecutive: '#f59e0b',
}

const DEFAULT_COLOR = '#94a3b8'

interface Props {
  data: GraphData
  onNodeClick?: (node: GraphNode) => void
  selectedNodeId?: string
}

export default function KnowledgeGraph({ data, onNodeClick, selectedNodeId }: Props) {
  const fgData = {
    nodes: data.nodes.map(n => ({
      ...n,
      id: n.id,
      name: n.label,
      color: NODE_COLORS[n.type] ?? DEFAULT_COLOR,
    })),
    links: data.edges.map(e => ({ source: e.source, target: e.target, label: e.relation })),
  }

  return (
    <div style={{ width: '100%', height: '100%', background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
      <ForceGraph2D
        graphData={fgData}
        nodeLabel="name"
        nodeColor={(n: any) => n.id === selectedNodeId ? '#7c3aed' : n.color}
        nodeRelSize={5}
        linkColor={() => '#cbd5e1'}
        linkWidth={0.5}
        backgroundColor="#ffffff"
        onNodeClick={(node: any) => onNodeClick?.({ id: node.id, label: node.name, type: node.type })}
      />
    </div>
  )
}
