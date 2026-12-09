// Sample data for the fictional store '오후 스튜디오'. Korean in every locale; never real customers.

export type ReadKey = 'price' | 'options' | 'shipping' | 'description' | 'notes' | 'storage' | 'seller';
export type EvidenceKind = 'page' | 'seller' | 'review';
export type QuestionStatus = 'answered' | 'gap';
export type WidgetLang = 'ko' | 'en' | 'ja';

export interface Evidence {
    readonly kind: EvidenceKind;
    readonly excerpt: string;
    readonly source: string;
    /** Set when the excerpt was read out of a detail image. */
    readonly fromImage?: boolean;
    /** Scent-note row to highlight in the evidence thumbnail. */
    readonly noteRow?: NoteLabel;
}

export interface Turn {
    readonly question: string;
    readonly answer: string;
    readonly time: string;
    readonly evidence: readonly Evidence[];
    readonly followUps: readonly string[];
}

export const STORE = {
    name: '오후 스튜디오',
    domain: 'ohu-studio.kr',
    productPath: '/products/dawn-edp',
} as const;

export type NoteLabel = 'TOP' | 'MIDDLE' | 'BASE' | '지속';

export const PRODUCT = {
    name: '새벽 오 드 퍼퓸',
    latinName: 'DAWN — EAU DE PARFUM',
    price: 89000,
    priceLabel: '89,000원',
    volumes: ['30ml', '50ml', '100ml'],
    volume: '50ml',
    shipping: '오후 2시 이전 결제 시 당일 출고 · 5만 원 이상 무료배송',
    description: ['베르가못으로 열려 머스크로 가라앉는 향', '오 드 퍼퓸 · 부향률 15%'],
    notes: {
        columns: ['노트', '향료'],
        rows: [
            { label: 'TOP', value: '베르가못 · 핑크 페퍼' },
            { label: 'MIDDLE', value: '아이리스 · 화이트 티' },
            { label: 'BASE', value: '샌달우드 · 머스크' },
            { label: '지속', value: '6–8시간' },
        ],
    },
    storage: ['직사광선을 피해 서늘한 곳에 보관', '개봉 후 24개월 이내 사용', '옷감에서 20cm 떨어져 분사'],
    seller: [
        { label: '상호', value: '오후 스튜디오' },
        { label: '교환·반품', value: '수령 후 7일 이내 (미개봉)' },
        { label: '고객센터', value: '평일 10:00–17:00' },
    ],
    reviewCount: 1284,
    ratingMean: 4.28,
} as const;

/** What act 1 lifts out of each `data-read` block. `labelKey` is under `home.read.items`. */
export interface ReadFact {
    readonly key: ReadKey;
    readonly labelKey: string;
    readonly value: string;
    readonly fromImage: boolean;
}

export const READ_FACTS = [
    { key: 'price', labelKey: 'price', value: '89,000원 · 50ml', fromImage: false },
    { key: 'options', labelKey: 'options', value: '용량 30ml · 50ml · 100ml', fromImage: false },
    { key: 'shipping', labelKey: 'shipping', value: '오후 2시 이전 결제 시 당일 출고 · 5만 원 이상 무료배송', fromImage: false },
    { key: 'description', labelKey: 'description', value: '베르가못으로 열려 머스크로 가라앉는 향 · 부향률 15%', fromImage: false },
    { key: 'notes', labelKey: 'imageText', value: '지속 6–8시간 · 베르가못 · 아이리스 · 머스크', fromImage: true },
    { key: 'storage', labelKey: 'imageText', value: '서늘한 곳에 보관 · 개봉 후 24개월 이내 · 20cm 떨어져 분사', fromImage: true },
    { key: 'seller', labelKey: 'seller', value: '교환·반품 수령 후 7일 이내 (미개봉) · 고객센터 평일 10:00–17:00', fromImage: false },
] as const satisfies readonly ReadFact[];

const NOTES_EVIDENCE = {
    kind: 'page',
    excerpt: '향 노트 · 지속 6–8시간',
    source: '상세 이미지 · 향 노트',
    fromImage: true,
    noteRow: '지속',
} as const satisfies Evidence;

const REVIEW_EVIDENCE = {
    kind: 'review',
    excerpt: '네 시간쯤 지나면 잔향만 남아요.',
    source: '50ml · ★3',
} as const satisfies Evidence;

const SELLER_EVIDENCE = {
    kind: 'seller',
    excerpt: '교환·반품: 수령 후 7일 이내 (미개봉)',
    source: '판매자 정보 · 교환·반품',
} as const satisfies Evidence;

export const NOT_FOUND_ANSWER = '확인한 리뷰에서는 찾지 못했어요.';

export const CONVERSATION = [
    {
        question: '지속력은 얼마나 되나요?',
        answer: '오 드 퍼퓸이라 6–8시간 지속된다고 안내되어 있어요. 다만 네 시간쯤 지나면 잔향만 남는다는 후기도 있어요.',
        time: '20:41',
        evidence: [NOTES_EVIDENCE, REVIEW_EVIDENCE],
        followUps: ['어떤 향인가요?', '선물 포장이 되나요?'],
    },
    {
        question: '겨울용 후기도 있나요?',
        answer: NOT_FOUND_ANSWER,
        time: '20:42',
        evidence: [],
        followUps: [],
    },
    {
        question: '교환은 언제까지 되나요?',
        answer: '미개봉 상품은 수령 후 7일 이내에 교환·반품을 신청할 수 있어요.',
        time: '20:43',
        evidence: [SELLER_EVIDENCE],
        followUps: [],
    },
] as const satisfies readonly Turn[];

/** Opening chips set by the operator per widget language (act 2 beat 4 switches them). */
export const WIDGET_CHIPS = {
    ko: ['지속력은 얼마나 되나요?', '어떤 향인가요?', '교환은 언제까지 되나요?'],
    en: ['How long does it last?', 'What does it smell like?', 'How long do I have to exchange?'],
    ja: ['香りはどのくらい続きますか？', 'どんな香りですか？', '交換はいつまでできますか？'],
} as const satisfies Readonly<Record<WidgetLang, readonly string[]>>;

/** 위젯 헤더 제목 the operator set per language. */
export const WIDGET_TITLES = {
    ko: '오후 스튜디오 AI',
    en: 'Ohu Studio AI',
    ja: 'オフスタジオ AI',
} as const satisfies Readonly<Record<WidgetLang, string>>;

/** 위젯 설정 › 기본 색상 presets, in the product's order. */
export const WIDGET_COLORS = ['#4F46E5', '#2563EB', '#0D9488', '#16A34A', '#EA580C', '#E11D48'] as const;

export interface TopQuestion {
    readonly question: string;
    readonly count: number;
    readonly status: QuestionStatus;
}

export const TOP_QUESTIONS = [
    { question: '지속력은 얼마나 되나요?', count: 24, status: 'answered' },
    { question: '어떤 향인가요?', count: 19, status: 'answered' },
    { question: '선물 포장이 되나요?', count: 17, status: 'answered' },
    { question: '교환은 언제까지 되나요?', count: 12, status: 'answered' },
    { question: '리필이 되나요?', count: 9, status: 'gap' },
    { question: '남자가 써도 괜찮나요?', count: 8, status: 'answered' },
] as const satisfies readonly TopQuestion[];

export interface UnansweredQuestion {
    readonly question: string;
    readonly count: number;
}

export const UNANSWERED = [
    { question: '리필이 되나요?', count: 9 },
    { question: '샘플을 받아볼 수 있나요?', count: 6 },
    { question: '겨울용 후기도 있나요?', count: 4 },
] as const satisfies readonly UnansweredQuestion[];

/** 대화 로그 rows; the first one is the sample conversation above. */
export interface ConversationLogRow {
    readonly time: string;
    readonly path: string;
    readonly messages: number;
    readonly duration: string;
    readonly first: string;
}

export const CONVERSATION_LOG = [
    { time: '방금', path: STORE.productPath, messages: 6, duration: '2분 14초', first: '지속력은 얼마나 되나요?' },
    { time: '12분 전', path: STORE.productPath, messages: 4, duration: '1분 32초', first: '어떤 향인가요?' },
    { time: '38분 전', path: '/products/noon-edp', messages: 2, duration: '0분 48초', first: '선물 포장이 되나요?' },
    { time: '1시간 전', path: STORE.productPath, messages: 3, duration: '1분 05초', first: '교환은 언제까지 되나요?' },
] as const satisfies readonly ConversationLogRow[];

/** `stepKey` is under `home.operator.funnelSteps`. */
export interface FunnelStep {
    readonly stepKey: 'impression' | 'click' | 'open' | 'firstMessage';
    readonly count: number;
}

export const FUNNEL = [
    { stepKey: 'impression', count: 12480 },
    { stepKey: 'click', count: 1470 },
    { stepKey: 'open', count: 1105 },
    { stepKey: 'firstMessage', count: 890 },
] as const satisfies readonly FunnelStep[];

export const PEAK_DAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

/** 피크 사용 시간대: one string per day (일→토), one level 0–4 per hour 0→23. Busiest 20–23시. */
export const PEAK_HOURS = [
    '100000001122221111233444',
    '000000011223221112234443',
    '000000011222221112234444',
    '100000011223221112234443',
    '000000011222321112234444',
    '100000011223321122344444',
    '110000001123332222334443',
] as const;

export const INSTALL_SNIPPET = '<script src="…/sdk/v1.0.js" data-api-key="…" async></script>';
