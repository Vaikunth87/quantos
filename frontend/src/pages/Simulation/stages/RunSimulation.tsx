import { useEffect, useState, useCallback } from 'react'
import { Steps, Typography, Alert, Progress } from 'antd'
import { CheckCircleOutlined, LoadingOutlined, CloseCircleOutlined } from '@ant-design/icons'
import SimTerminal from '../components/SimTerminal'
import {
  buildGraphFromText, buildGraphFromFile, pollGraphTask,
  createSimulation, prepareSimulation, getPrepareStatus,
  startSimulation, getRunStatus,
} from '../../../services/simulation'
import type { SimulationState } from '../../../types/simulation'

const { Title, Text } = Typography

type StepStatus = 'wait' | 'process' | 'finish' | 'error'

interface Props {
  seedText: string
  seedFiles: File[]
  goal: string
  onComplete: (state: Partial<SimulationState>) => void
  onError: (msg: string) => void
}

export default function RunSimulation({ seedText, seedFiles, goal, onComplete, onError }: Props) {
  const [steps, setSteps] = useState([
    { title: 'Graph Building', status: 'wait' as StepStatus },
    { title: 'Environment Setup', status: 'wait' as StepStatus },
    { title: 'Simulation', status: 'wait' as StepStatus },
    { title: 'Report Generation', status: 'wait' as StepStatus },
    { title: 'Deep Interaction Ready', status: 'wait' as StepStatus },
  ])
  const [logs, setLogs] = useState<string[]>(['Initializing MiroFish engine...'])
  const [error, setError] = useState<string | null>(null)

  const setStep = (i: number, status: StepStatus) =>
    setSteps(s => s.map((st, idx) => idx === i ? { ...st, status } : st))

  const log = useCallback((msg: string) => {
    const ts = new Date().toLocaleTimeString('en-US', { hour12: false })
    setLogs(l => [...l, `${ts}  ${msg}`])
  }, [])

  useEffect(() => {
    let cancelled = false

    const run = async () => {
      try {
        // Stage 0: Graph Building
        setStep(0, 'process')
        log('Building knowledge graph from seed material...')

        let task = seedFiles.length > 0
          ? await buildGraphFromFile(seedFiles[0])
          : await buildGraphFromText(seedText)

        log(`Graph task started: ${task.task_id}`)

        while (!cancelled && task.status !== 'completed' && task.status !== 'failed') {
          await new Promise(r => setTimeout(r, 2000))
          task = await pollGraphTask(task.task_id)
          if (task.message) log(task.message)
        }

        if (task.status === 'failed' || !task.graph_id) throw new Error('Graph build failed')
        setStep(0, 'finish')
        log(`✓ Graph built: ${task.graph_id}`)

        // Stage 1: Environment Setup
        setStep(1, 'process')
        log('Creating simulation and generating agent profiles...')
        const sim = await createSimulation(task.graph_id, goal)
        log(`Simulation created: ${sim.simulation_id}`)

        await prepareSimulation(sim.simulation_id)
        log('Preparing agent environment...')

        let prepStatus: any = { status: 'preparing' }
        while (!cancelled && prepStatus.status === 'preparing') {
          await new Promise(r => setTimeout(r, 3000))
          prepStatus = await getPrepareStatus(sim.simulation_id)
          if (prepStatus.message) log(prepStatus.message)
        }

        setStep(1, 'finish')
        log('✓ Environment ready')

        // Stage 2: Simulation
        setStep(2, 'process')
        log('Starting simulation run...')
        await startSimulation(sim.simulation_id)

        let runStatus = await getRunStatus(sim.simulation_id)
        while (!cancelled && runStatus.status === 'running') {
          await new Promise(r => setTimeout(r, 2000))
          runStatus = await getRunStatus(sim.simulation_id)
          if (runStatus.logs?.length) log(runStatus.logs[runStatus.logs.length - 1])
        }

        setStep(2, 'finish')
        log('✓ Simulation complete')
        setStep(3, 'finish')
        setStep(4, 'finish')
        log('✓ Ready for deep interaction')

        if (!cancelled) {
          onComplete({
            graphId: task.graph_id,
            graphTaskId: task.task_id,
            simulationId: sim.simulation_id,
            runStatus,
          })
        }
      } catch (e: any) {
        if (!cancelled) {
          const msg = e?.message || 'Simulation failed'
          setError(msg)
          log(`✗ Error: ${msg}`)
          onError(msg)
        }
      }
    }

    run()
    return () => { cancelled = true }
  }, [])  // eslint-disable-line react-hooks/exhaustive-deps

  const finishedCount = steps.filter(s => s.status === 'finish').length
  const progress = Math.round(finishedCount / steps.length * 100)
  const currentIdx = steps.findIndex(s => s.status === 'process')

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '32px 24px' }}>
      <Title level={3} style={{ color: '#1a1a1a', marginBottom: 4 }}>Running Simulation</Title>
      <Text type="secondary" style={{ fontSize: 14 }}>
        MiroFish is building your digital world. This takes 2–10 minutes.
      </Text>

      <Progress percent={progress} strokeColor="#7c3aed" style={{ marginTop: 20, marginBottom: 24 }} />

      <Steps
        direction="vertical"
        size="small"
        current={currentIdx}
        items={steps.map(s => ({
          title: s.title,
          status: s.status,
          icon: s.status === 'process' ? <LoadingOutlined style={{ color: '#7c3aed' }} />
            : s.status === 'finish' ? <CheckCircleOutlined style={{ color: '#22c55e' }} />
            : s.status === 'error' ? <CloseCircleOutlined style={{ color: '#ef4444' }} />
            : undefined,
        }))}
        style={{ marginBottom: 24 }}
      />

      {error && <Alert type="error" message={error} style={{ marginBottom: 16 }} />}

      <SimTerminal logs={logs} height={220} />
    </div>
  )
}
