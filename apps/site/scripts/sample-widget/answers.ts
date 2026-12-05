import signals from '../../src/concepts/linen-signals.json' with { type: 'json' }
import type { SampleTopic } from '../../src/components/concepts/sample-topics.ts'

// The sample answers mirror the linen-shirt corpus in the product's review intelligence fixtures.
const responses: Record<SampleTopic, { matches: RegExp; answer: string }> = {
  fit: { matches: /사이즈|치수|어깨|기장|품|소매|오버핏/, answer: '블랙 L을 산 구매자는 평소 사이즈가 박시하게 느껴졌다고 해요. 몸에 맞게 입고 싶다면 평소 입는 셔츠와 가슴 단면을 비교해 보세요.' },
  color: { matches: /베이지|색감|색상|화면|실물/, answer: '베이지 L 구매자는 실물이 화면보다 노랗게 보였다고 해요. 노란 기가 있는 톤을 떠올리시면 색을 고르는 데 도움이 될 거예요.' },
  fabric: { matches: /한여름|여름|시원|소재|통기|원단|촉감/, answer: '화이트 XL을 산 구매자는 린넨이라 한여름에도 시원했다고 해요.' },
  shrink: { matches: /세탁|줄어|줄었|수축|건조/, answer: '베이지 M 구매자는 찬물에 손세탁한 뒤에도 줄었다고 해요. 구매 전 세탁 표시를 확인해 주세요.' },
  wrinkle: { matches: /구김|주름|다림/, answer: '네이비 M 구매자는 린넨이라 구김이 금방 간다고 해요.' },
  delivery: { matches: /배송|도착|출고/, answer: '주문 다음 날 받았다는 후기가 있어요. 실제 도착일은 주문 시점과 지역에 따라 달라져요.' },
  packaging: { matches: /포장|선물/, answer: '네이비 L 구매자는 개별 포장 덕분에 구김 없이 받았다고 해요. 별도 선물 포장 제공 여부는 샘플 리뷰에서 확인하기 어려워요.' },
  value: { matches: /가격|가성비|마감|퀄리티/, answer: '블랙 S 구매자는 가격에 비해 품질이 만족스럽다고 해요. 구체적인 봉제 마감은 이 후기에 나오지 않아요.' },
}

export function sampleAnswer(question: string, quoteReview = false) {
  const topics = Object.keys(signals) as SampleTopic[]
  const topic = topics.find((key) => signals[key].question === question)
    ?? topics.find((key) => responses[key].matches.test(question))
  const citation = topic && quoteReview ? `> ${signals[topic].quote}\n\n` : ''
  const answer = topic
    ? citation + responses[topic].answer
    : '이 샘플에서는 린넨 오버핏 셔츠의 구매 후기를 바탕으로 답해요. 아래 질문을 골라 주세요.'
  return {
    topic,
    answer,
    followUpSuggestions: (['fit', 'color', 'fabric'] as const)
      .filter((key) => key !== topic).slice(0, 2).map((key) => signals[key].question),
  }
}
