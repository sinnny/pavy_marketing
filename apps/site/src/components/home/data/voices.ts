// Sample data for the home voice stage. Fictional store "오후 스튜디오", product "새벽 오 드 퍼퓸".
// Sentences are written for the sample (stage-7 fragrance brief); theme counts and means are the
// demo pack's figures, unchanged. Korean in every locale for this round.

export type ThemeKey = 'lasting' | 'soft' | 'opening' | 'delivery' | 'pump' | 'gift' | 'batch' | 'packaging';

export interface Voice {
    id: string;
    theme: ThemeKey | null;
    text: string;
    option?: string;
    rating?: number;
}

export interface Theme {
    key: ThemeKey;
    label: string;
    count: number;
    meanRating: number;
    evidence: readonly [string, string, string];
}

export const REVIEW_TOTAL = 1284;
/** Numeric placeholder rendered into the legend count template; the engine swaps it for the count-up value. */
export const COUNT_SLOT = 987654;
export const AUTOPLAY_THEME: ThemeKey = 'lasting';

export const VOICES: readonly Voice[] = [
    { id: '4810053', theme: 'lasting', text: '네 시간쯤 지나면 잔향만 남아요.', option: '50ml', rating: 3 },
    { id: '4810230', theme: 'lasting', text: '점심 지나면 향이 거의 안 나요.', option: '30ml', rating: 2 },
    { id: '4810407', theme: 'lasting', text: '지속력이 생각보다 짧아요.', option: '100ml', rating: 3 },
    { id: '4810584', theme: 'lasting', text: '향은 좋은데 오래 못 가서 아쉬워요.', option: '50ml', rating: 4 },
    { id: '4810761', theme: 'lasting', text: '저녁 약속 전에 한 번 더 뿌려야 해요.', option: '30ml', rating: 3 },
    { id: '4810938', theme: 'lasting', text: '아침에 뿌리면 오후엔 살짝만 느껴져요.', option: '50ml', rating: 3 },
    { id: '4811115', theme: 'soft', text: '과하지 않고 은은해서 매일 뿌려요.', option: '50ml', rating: 5 },
    { id: '4811292', theme: 'soft', text: '살냄새처럼 가볍게 남아요.', option: '30ml', rating: 5 },
    { id: '4811469', theme: 'soft', text: '사무실에서 써도 부담 없어요.', option: '50ml', rating: 4 },
    { id: '4811646', theme: 'soft', text: '가까이 가야 은은하게 나는 게 좋아요.', option: '100ml', rating: 5 },
    { id: '4811823', theme: 'soft', text: '머리 아픈 향 싫어하는데 이건 괜찮아요.', option: '50ml', rating: 5 },
    { id: '4812000', theme: 'soft', text: '포근하고 차분한 향이에요 🤍', option: '30ml', rating: 5 },
    { id: '4812177', theme: 'opening', text: '첫 향이 설명보다 톡 쏘아요.', option: '50ml', rating: 4 },
    { id: '4812354', theme: 'opening', text: '시트러스보다 후추 향이 먼저 와요.', option: '30ml', rating: 5 },
    { id: '4812531', theme: 'opening', text: '처음엔 낯설었는데 금방 부드러워져요.', option: '50ml', rating: 4 },
    { id: '4812708', theme: 'opening', text: '시향지랑 피부에 뿌린 첫 향이 달라요.', option: '100ml', rating: 5 },
    { id: '4812885', theme: 'opening', text: '첫 향은 생각보다 맵싸한 편이에요.', option: '30ml', rating: 4 },
    { id: '4813062', theme: 'opening', text: '베르가못보다 알싸한 향이 먼저 나요.', option: '50ml', rating: 5 },
    { id: '4813239', theme: 'delivery', text: '주문 다음 날 바로 왔어요.', option: '50ml', rating: 5 },
    { id: '4813416', theme: 'delivery', text: '배송이 정말 빨라요.', option: '30ml', rating: 5 },
    { id: '4813593', theme: 'delivery', text: '오전에 주문했더니 그날 출고됐어요.', option: '100ml', rating: 4 },
    { id: '4810870', theme: 'delivery', text: '주말이 끼었는데도 금방 도착했어요.', option: '50ml', rating: 5 },
    { id: '4811047', theme: 'delivery', text: '기념일 전에 넉넉히 받았어요.', option: '50ml', rating: 4 },
    { id: '4811224', theme: 'delivery', text: '출고 알림 오고 하루 만에 왔어요.', option: '30ml', rating: 5 },
    { id: '4811401', theme: 'pump', text: '분사구가 뻑뻑해서 세게 눌러야 해요.', option: '50ml', rating: 3 },
    { id: '4811578', theme: 'pump', text: '한 번에 고르게 안 나와요.', option: '30ml', rating: 4 },
    { id: '4811755', theme: 'pump', text: '처음 몇 번은 펌프가 잘 안 눌려요.', option: '100ml', rating: 3 },
    { id: '4811932', theme: 'pump', text: '분사가 한쪽으로 몰려서 나와요.', option: '50ml', rating: 4 },
    { id: '4812109', theme: 'pump', text: '향은 만족인데 노즐이 좀 뻑뻑해요.', option: '50ml', rating: 4 },
    { id: '4812286', theme: 'pump', text: '미스트가 아니라 물줄기처럼 나와요.', option: '30ml', rating: 3 },
    { id: '4812463', theme: 'gift', text: '선물했더니 상자부터 좋아했어요.', option: '50ml', rating: 5 },
    { id: '4812640', theme: 'gift', text: '선물용으로 다시 샀어요.', option: '100ml', rating: 5 },
    { id: '4812817', theme: 'gift', text: '부모님 선물로 드렸는데 반응 좋아요.', option: '50ml', rating: 4 },
    { id: '4812994', theme: 'gift', text: '취향 덜 타는 향이라 선물하기 무난해요.', option: '30ml', rating: 5 },
    { id: '4813171', theme: 'gift', text: '친구 생일에 줬더니 어디 거냐고 물어요.', option: '50ml', rating: 5 },
    { id: '4813348', theme: 'gift', text: '쇼핑백까지 챙겨 줘서 바로 건넸어요.', option: '30ml', rating: 5 },
    { id: '4813525', theme: 'batch', text: '예전에 산 것보다 향이 연해요.', option: '50ml', rating: 2 },
    { id: '4813702', theme: 'batch', text: '이번에 받은 건 금방 날아가요.', option: '100ml', rating: 3 },
    { id: '4813879', theme: 'batch', text: '재구매했는데 전보다 물 탄 느낌이에요.', option: '50ml', rating: 2 },
    { id: '4814056', theme: 'batch', text: '두 번째 병은 향이 훨씬 약해요.', option: '30ml', rating: 2 },
    { id: '4814233', theme: 'batch', text: '같은 제품인데 잔향이 달라졌어요.', option: '100ml', rating: 3 },
    { id: '4814410', theme: 'batch', text: '최근 주문분은 향이 옅게 느껴져요.', option: '50ml', rating: 2 },
    { id: '4811687', theme: 'packaging', text: '상자가 단단하고 고급스러워요.', option: '50ml', rating: 5 },
    { id: '4811864', theme: 'packaging', text: '리본까지 정갈하게 왔어요.', option: '30ml', rating: 4 },
    { id: '4812041', theme: 'packaging', text: '검은 상자가 묵직해서 열 때 설레요.', option: '100ml', rating: 5 },
    { id: '4812218', theme: 'packaging', text: '병이 흔들리지 않게 잘 고정돼 왔어요.', option: '50ml', rating: 5 },
    { id: '4812395', theme: 'packaging', text: '포장 뜯는 순간부터 기분이 좋아요.', option: '50ml', rating: 5 },
    { id: '4812572', theme: 'packaging', text: '완충재까지 꼼꼼하게 싸서 왔어요.', option: '30ml', rating: 4 },
];

export const THEMES: readonly Theme[] = [
    {
        key: 'lasting', label: '지속력이 짧아요', count: 214, meanRating: 2.91,
        evidence: ['4810053', '4810230', '4810407'],
    },
    {
        key: 'soft', label: '향이 은은해요', count: 320, meanRating: 4.72,
        evidence: ['4811115', '4811292', '4811469'],
    },
    {
        key: 'opening', label: '첫 향이 설명과 달라요', count: 121, meanRating: 4.41,
        evidence: ['4812177', '4812354', '4813062'],
    },
    {
        key: 'delivery', label: '배송이 빨라요', count: 228, meanRating: 4.6,
        evidence: ['4813239', '4813416', '4810870'],
    },
    {
        key: 'pump', label: '분사구가 뻑뻑해요', count: 110, meanRating: 3.55,
        evidence: ['4811401', '4811578', '4811755'],
    },
    {
        key: 'gift', label: '선물하기 좋아요', count: 183, meanRating: 4.69,
        evidence: ['4812463', '4812640', '4812817'],
    },
    {
        key: 'batch', label: '최근 향이 연해졌어요', count: 72, meanRating: 2.37,
        evidence: ['4813525', '4813702', '4813879'],
    },
    {
        key: 'packaging', label: '포장이 고급스러워요', count: 127, meanRating: 4.66,
        evidence: ['4811687', '4811864', '4812041'],
    },
];

const THEME_BY_KEY = new Map(THEMES.map((theme) => [theme.key, theme]));
const VOICE_BY_ID = new Map(VOICES.map((voice) => [voice.id, voice]));

export const themeByKey = (key: ThemeKey): Theme => THEME_BY_KEY.get(key) as Theme;
export const voiceById = (id: string): Voice | undefined => VOICE_BY_ID.get(id);

/** Themes sorted by review count, largest first (legend order). */
export const THEMES_BY_COUNT: readonly Theme[] = [...THEMES].sort((a, b) => b.count - a.count);


/** Reviews keep their emoji verbatim; the page renders them monochrome (achromatic UI rule). */
export const hasEmoji = (text: string): boolean => /\p{Extended_Pictographic}/u.test(text);

/** "50ml 구매자 · ★4" for the ring meta line. */
export function voiceMeta(voice: Voice): string {
    const parts = [voice.option ? `${voice.option} 구매자` : '구매자', voice.rating ? `★${voice.rating}` : null];
    return parts.filter(Boolean).join(' · ');
}

/** "50ml · ★3" for the map quote card. */
export function voiceDetail(voice: Voice): string {
    return [voice.option, voice.rating ? `★${voice.rating}` : null].filter(Boolean).join(' · ');
}
