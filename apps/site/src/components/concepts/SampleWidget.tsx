import { useEffect, useRef } from 'react'
import { isSampleTopic } from './sample-topics'
import type { SampleTopic } from './sample-topics'

type Props = {
  topic: SampleTopic
  onClose: () => void
  quoteReview?: boolean
  onTopicChange?: (topic: SampleTopic) => void
}

export function SampleWidget({ topic, onClose, onTopicChange, quoteReview }: Props) {
  const frame = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return
      if (event.data?.type === 'pavy-sample/close') onClose()
      if (event.data?.type === 'pavy-sample/answered' && isSampleTopic(event.data.topic)) {
        onTopicChange?.(event.data.topic)
      }
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [onClose, onTopicChange])

  return <iframe ref={frame} title="오후 스튜디오 Pavy 챗봇 · 샘플 상담"
    src={`/sample-widget/index.html?topic=${topic}${quoteReview ? '&source=review' : ''}`}
    style={{ display: 'block', width: '100%', height: '100%', border: 0 }} />
}
