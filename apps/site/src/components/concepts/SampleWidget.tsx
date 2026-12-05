import { useEffect, useRef } from 'react'
import { isSampleTopic } from './sample-topics'
import type { SampleTopic } from './sample-topics'

type Props = {
  appearance?: { name: string; color: string }
  topic: SampleTopic
  onClose: () => void
  quoteReview?: boolean
  onTopicChange?: (topic: SampleTopic) => void
}

export function SampleWidget({ topic, onClose, onTopicChange, quoteReview, appearance }: Props) {
  const frame = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    function syncAppearance() {
      if (appearance) frame.current?.contentWindow?.postMessage({
        type: 'pavy-sample/appearance', name: appearance.name, color: appearance.color,
      }, window.location.origin)
    }
    syncAppearance()
    function receive(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return
      if (event.data?.type === 'pavy-sample/ready') syncAppearance()
      if (event.data?.type === 'pavy-sample/close') onClose()
      if (event.data?.type === 'pavy-sample/answered' && isSampleTopic(event.data.topic)) {
        onTopicChange?.(event.data.topic)
      }
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [onClose, onTopicChange, appearance])

  return <iframe ref={frame} title={appearance ? '스토어 테마 미리보기 · 샘플 상담' : '오후 스튜디오 Pavy 챗봇 · 샘플 상담'}
    loading={appearance ? 'lazy' : 'eager'}
    src={`/sample-widget/index.html?topic=${topic}${quoteReview ? '&source=review' : ''}`}
    style={{ display: 'block', width: '100%', height: '100%', border: 0 }} />
}
