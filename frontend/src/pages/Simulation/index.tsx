import { useState } from 'react'
import { Steps, Alert } from 'antd'
import { UploadOutlined, AimOutlined, ThunderboltOutlined, BarChartOutlined } from '@ant-design/icons'
import SeedUpload from './stages/SeedUpload'
import GoalInput from './stages/GoalInput'
import RunSimulation from './stages/RunSimulation'
import Results from './stages/Results'
import type { SimulationState } from '../../types/simulation'

const STEP_ICONS = [<UploadOutlined />, <AimOutlined />, <ThunderboltOutlined />, <BarChartOutlined />]
const STEP_TITLES = ['Seed Upload', 'Define Goal', 'Run Simulation', 'Results']

const initialState: SimulationState = {
  stage: 1,
  seedText: '',
  seedFiles: [],
  goal: '',
  graphTaskId: null,
  graphId: null,
  graphData: null,
  simulationId: null,
  profiles: [],
  config: null,
  runStatus: null,
  report: null,
}

export default function SimulationPage() {
  const [state, setState] = useState<SimulationState>(initialState)
  const [error, setError] = useState<string | null>(null)

  const update = (partial: Partial<SimulationState>) =>
    setState(s => ({ ...s, ...partial }))

  return (
    <div style={{ background: '#fff', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '16px 32px', borderBottom: '1px solid #e5e7eb', background: '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontWeight: 700, fontSize: 18, color: '#7c3aed' }}>Simulation</span>
            <span style={{ color: '#6b7280', fontSize: 12, marginLeft: 12 }}>
              Powered by MiroFish Swarm Intelligence
            </span>
          </div>
          <Steps
            size="small"
            current={state.stage - 1}
            items={STEP_TITLES.map((t, i) => ({ title: t, icon: STEP_ICONS[i] }))}
            style={{ maxWidth: 600 }}
          />
        </div>
      </div>

      {error && (
        <Alert
          type="error"
          message={error}
          closable
          onClose={() => setError(null)}
          style={{ margin: '12px 32px 0' }}
        />
      )}

      <div style={{ flex: 1 }}>
        {state.stage === 1 && (
          <SeedUpload
            onNext={(seedText, seedFiles) => update({ seedText, seedFiles, stage: 2 })}
          />
        )}
        {state.stage === 2 && (
          <GoalInput
            onNext={goal => update({ goal, stage: 3 })}
            onBack={() => update({ stage: 1 })}
          />
        )}
        {state.stage === 3 && (
          <RunSimulation
            seedText={state.seedText}
            seedFiles={state.seedFiles}
            goal={state.goal}
            onComplete={partial => update({ ...partial, stage: 4 })}
            onError={msg => setError(msg)}
          />
        )}
        {state.stage === 4 && state.graphId && state.simulationId && (
          <Results
            graphId={state.graphId}
            simulationId={state.simulationId}
          />
        )}
      </div>
    </div>
  )
}
