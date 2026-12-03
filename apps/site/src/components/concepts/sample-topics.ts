import signals from '../../concepts/linen-signals.json' with { type: 'json' }

export type SampleTopic = keyof typeof signals

export function isSampleTopic(value: unknown): value is SampleTopic {
  return typeof value === 'string' && Object.hasOwn(signals, value)
}

export function initialSignal(): SampleTopic | undefined {
  const key = new URLSearchParams(location.search).get('signal')
  return isSampleTopic(key) ? key : undefined
}
