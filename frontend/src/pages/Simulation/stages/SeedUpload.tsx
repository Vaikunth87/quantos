import { useState } from 'react'
import { Upload, Button, Input, Tabs, Typography, Alert } from 'antd'
import { UploadOutlined, ThunderboltOutlined, FileTextOutlined } from '@ant-design/icons'
import type { UploadFile } from 'antd'

const { TextArea } = Input
const { Title, Text } = Typography

interface Props {
  onNext: (seedText: string, seedFiles: File[]) => void
}

export default function SeedUpload({ onNext }: Props) {
  const [pasteText, setPasteText] = useState('')
  const [fileList, setFileList] = useState<UploadFile[]>([])
  const [activeTab, setActiveTab] = useState('paste')

  const handleNext = () => {
    const files = fileList.map(f => f.originFileObj as File).filter(Boolean)
    onNext(pasteText, files)
  }

  const canProceed = activeTab === 'paste' ? pasteText.trim().length > 50 : fileList.length > 0

  const items = [
    {
      key: 'paste',
      label: <span><FileTextOutlined /> Paste Text</span>,
      children: (
        <TextArea
          value={pasteText}
          onChange={e => setPasteText(e.target.value)}
          rows={10}
          placeholder="Paste news articles, research reports, financial data, or any text you want MiroFish to analyze..."
          style={{ resize: 'none', fontSize: 13 }}
        />
      ),
    },
    {
      key: 'upload',
      label: <span><UploadOutlined /> Upload File</span>,
      children: (
        <Upload.Dragger
          fileList={fileList}
          onChange={({ fileList }) => setFileList(fileList)}
          beforeUpload={() => false}
          accept=".txt,.md,.pdf"
          multiple
        >
          <p style={{ fontSize: 24 }}>📄</p>
          <p style={{ fontWeight: 600 }}>Click or drag files here</p>
          <p style={{ color: '#6b7280', fontSize: 12 }}>Supports .txt, .md, .pdf</p>
        </Upload.Dragger>
      ),
    },
  ]

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '32px 24px' }}>
      <Title level={3} style={{ color: '#1a1a1a', marginBottom: 4 }}>Upload Seed Material</Title>
      <Text type="secondary" style={{ fontSize: 14 }}>
        Provide the source material for MiroFish to build a knowledge graph and simulate agents.
      </Text>

      <div style={{ marginTop: 24 }}>
        <Alert
          type="info"
          showIcon
          icon={<ThunderboltOutlined />}
          message="Tip: More context = better simulation. Include news articles, market reports, or any domain-specific data."
          style={{ marginBottom: 16, fontSize: 12 }}
        />
        <Tabs items={items} activeKey={activeTab} onChange={setActiveTab} />
      </div>

      <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
        <Button
          type="primary"
          size="large"
          disabled={!canProceed}
          onClick={handleNext}
          style={{ background: '#7c3aed', borderColor: '#7c3aed', minWidth: 140 }}
        >
          Continue →
        </Button>
      </div>
    </div>
  )
}
