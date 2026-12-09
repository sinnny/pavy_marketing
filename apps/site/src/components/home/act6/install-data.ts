// Sample data for the 시작하다 scene: the fictional store's product pages and the snippet as the console shows it.
import { PRODUCT, STORE } from '../data/store';

export interface ProductPageRow {
    readonly title: string;
    readonly path: string;
}

/** The first four of the 48 pages Pavy finds on ohu-studio.kr (sample). */
export const FOUND_PAGES = [
    { title: PRODUCT.name, path: STORE.productPath },
    { title: '정오 오 드 퍼퓸', path: '/products/noon-edp' },
    { title: '핸드 크림', path: '/products/hand-cream' },
    { title: '룸 스프레이', path: '/products/room-spray' },
] as const satisfies readonly ProductPageRow[];

export type SnippetKind = 'punct' | 'attr' | 'string' | 'plain';

export interface SnippetToken {
    readonly text: string;
    readonly kind: SnippetKind;
}

/** INSTALL_SNIPPET laid out the way the console's 위젯 설치 card shows it, one attribute per line. */
export const SNIPPET_TOKENS = [
    { text: '<script', kind: 'punct' },
    { text: '\n  ', kind: 'plain' },
    { text: 'src=', kind: 'attr' },
    { text: '"…/sdk/v1.0.js"', kind: 'string' },
    { text: '\n  ', kind: 'plain' },
    { text: 'data-api-key=', kind: 'attr' },
    { text: '"…"', kind: 'string' },
    { text: '\n  ', kind: 'plain' },
    { text: 'async', kind: 'attr' },
    { text: '\n', kind: 'plain' },
    { text: '></script>', kind: 'punct' },
] as const satisfies readonly SnippetToken[];

export const SNIPPET_LENGTH = SNIPPET_TOKENS.reduce((sum, token) => sum + token.text.length, 0);

/** Console names of the card each step shows (the real admin screens, Korean in every locale like the likenesses). */
export const STEP_CARDS = [
    { page: '연동 및 SDK', nav: 'integration', title: '허용 도메인', description: '허용 도메인에서만 위젯이 표시됩니다.' },
    { page: '제품 페이지', nav: 'productPages', title: '등록된 제품 URL', description: '챗봇이 학습할 제품 페이지를 등록하고 상태를 관리합니다.' },
    { page: '연동 및 SDK', nav: 'integration', title: '위젯 설치', description: '챗봇을 표시할 모든 페이지의 <head>에 이 스니펫을 추가하세요.' },
    { page: '연동 및 SDK', nav: 'integration', title: '설치 확인', description: '등록한 쇼핑몰마다 위젯이 실제로 떴는지 확인합니다.' },
] as const;
