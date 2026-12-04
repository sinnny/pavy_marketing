import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ConfigProvider, ThemeProvider } from '@/app/providers/index.js'
import { useSendMessage } from '@/features/send-message/index.js'
import type { SdkConfig } from '@/sdk/types.js'
import { ChatWindow } from '@/widgets/chat-window/index.js'
import '@/app/styles/index.css'
import signals from '../../src/concepts/linen-signals.json'
import { isSampleTopic } from '../../src/components/concepts/sample-topics.ts'
import { sampleAnswer } from './answers.ts'

const query = new URLSearchParams(window.location.search)
const topic = query.get('topic')
const quoteReview = query.get('source') === 'review'
if (quoteReview) {
  document.documentElement.dataset.theme = 'dark'
  document.documentElement.style.colorScheme = 'dark'
}
const firstQuestion = signals[isSampleTopic(topic) ? topic : 'fit'].question
const config: SdkConfig = {
  chatbotId: 'sample-linen-shirt', workspaceId: 0, apiKey: 'sample', userId: null,
  previewMode: true, analytics: false,
  branding: { botName: '오후 스튜디오 · 샘플 상담', poweredBy: true, iconType: 'custom', iconCustomUrl: '/pavy.ai-icon.svg' },
  theme: { primaryColor: '#4b40a7', darkMode: quoteReview ? 'dark' : 'light' },
  behavior: { greeting: '', placeholder: '린넨 셔츠에 대해 물어보세요' },
  preview: {
    language: 'ko',
    async ask(message) {
      const reply = sampleAnswer(message, quoteReview)
      if (reply.topic) window.parent.postMessage({ type: 'pavy-sample/answered', topic: reply.topic }, location.origin)
      return reply
    },
  },
}

function close() {
  window.parent.postMessage({ type: 'pavy-sample/close' }, location.origin)
}

const size = () => ({ width: window.innerWidth, height: window.innerHeight })
const fixedFrame = () => {}

export function SampleConsultation() {
  const { send } = useSendMessage()
  const started = useRef(false)
  const [bounds, setBounds] = useState(size)
  useEffect(() => {
    if (started.current) return
    started.current = true
    void send(firstQuestion).then(() => {
      // Open the recorded conversation at the first question. The widget keeps
      // its normal scrolling for every subsequent message.
      if (quoteReview) requestAnimationFrame(() => requestAnimationFrame(() =>
        document.querySelector('[data-scroll-container]')?.scrollTo({ top: 0, behavior: 'instant' })
      ))
    })
  }, [send])

  useEffect(() => {
    const resize = () => setBounds(size())
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('resize', resize)
    window.addEventListener('keydown', handleKey)
    return () => {
      window.removeEventListener('resize', resize)
      window.removeEventListener('keydown', handleKey)
    }
  }, [])

  return <ChatWindow {...bounds}
    mode="desktop"
    onClose={close} onDragStart={fixedFrame} onResizeTop={fixedFrame}
    onResizeTopLeft={fixedFrame} onResizeBottomRight={fixedFrame} />
}

function SampleApp() {
  const [settings, setSettings] = useState(config)
  useEffect(() => {
    function update(event: MessageEvent) {
      if (event.origin !== location.origin || event.source !== parent) return
      const message = event.data
      if (message?.type !== 'pavy-sample/appearance' || typeof message.name !== 'string' ||
        typeof message.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(message.color)) return
      const name = message.name.trim().slice(0, 32) || '오후 스튜디오'
      setSettings({ ...config,
        branding: { ...config.branding, botName: name + ' · 샘플 상담' },
        theme: { ...config.theme, primaryColor: message.color },
      })
    }
    window.addEventListener('message', update)
    parent.postMessage({ type: 'pavy-sample/ready' }, location.origin)
    return () => window.removeEventListener('message', update)
  }, [])
  return <ConfigProvider config={settings}><ThemeProvider theme={settings.theme}>
    <SampleConsultation />
  </ThemeProvider></ConfigProvider>
}

createRoot(document.getElementById('widget')!).render(<SampleApp />)
