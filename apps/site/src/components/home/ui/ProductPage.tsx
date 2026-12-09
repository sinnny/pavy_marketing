import type { ReactNode } from 'react';
import { Menu, Search, ShoppingBag } from 'lucide-react';
import heroPhoto from '../../../assets/home/perfume-hero.jpg';
import stonePhoto from '../../../assets/home/perfume-stone.jpg';
import boxPhoto from '../../../assets/home/perfume-box.jpg';
import { PRODUCT, STORE, type ReadKey } from '../data/store';
import { NotesPanel, StoragePanel, type OcrState } from './likeness-panels';
import './likeness.css';
import './likeness-page.css';

export interface ProductPageProps {
    /** The `data-read` block outlined as being read (act 1). */
    active?: ReadKey | null;
    /** Recognition state of the two detail images. */
    ocr?: Partial<Record<'notes' | 'storage', OcrState>>;
    className?: string;
}

interface BlockProps {
    read: ReadKey;
    active?: ReadKey | null;
    className?: string;
    children: ReactNode;
}

function Block({ read, active, className, children }: BlockProps) {
    return (
        <div className={`lk-p-block${className ? ` ${className}` : ''}`} data-read={read} data-active={active === read}>
            {children}
        </div>
    );
}

const GALLERY_COUNT = 4;
const ICON = { size: 17, strokeWidth: 1.25, 'aria-hidden': true } as const;

function StoreBar() {
    return (
        <div className="lk-p-bar">
            <Menu {...ICON} />
            <span className="lk-p-bar__name">{STORE.name}</span>
            <span className="lk-p-bar__icons">
                <Search {...ICON} />
                <ShoppingBag {...ICON} />
            </span>
        </div>
    );
}

interface PhotoProps {
    src: string;
    alt: string;
    className?: string;
    children?: ReactNode;
}

/** A photograph in a fixed-ratio box, so the page's measured layout never shifts while it loads. */
function Photo({ src, alt, className, children }: PhotoProps) {
    return (
        <figure className={`lk-p-photo${className ? ` ${className}` : ''}`}>
            <img src={src} alt={alt} width={1200} height={1500} decoding="async" draggable={false} />
            {children}
        </figure>
    );
}

/** 용량 as three quiet text choices; the selected one carries a hairline under it. */
function Options() {
    return (
        <div className="lk-p-opt">
            <span className="lk-p-label">용량</span>
            <div className="lk-p-vols">
                {PRODUCT.volumes.map((v) => (
                    <span key={v} className={`lk-p-vol${v === PRODUCT.volume ? ' is-on' : ''}`}>
                        {v}
                    </span>
                ))}
            </div>
        </div>
    );
}

function Info({ active }: { active: ReadKey | null }) {
    return (
        <div className="lk-p-info">
            <div className="lk-p-brand">{STORE.name}</div>
            <div className="lk-p-name">{PRODUCT.name}</div>
            <div className="lk-p-latin">{PRODUCT.latinName}</div>
            <Block read="price" active={active} className="lk-p-price">
                {PRODUCT.priceLabel}
            </Block>
            <div className="lk-p-rating">
                {PRODUCT.ratingMean.toFixed(2)} · 리뷰 {PRODUCT.reviewCount.toLocaleString('ko-KR')}
            </div>
            <Block read="options" active={active} className="lk-p-options">
                <Options />
            </Block>
            <div className="lk-p-buy" aria-hidden="true">
                <span>장바구니</span>
                <span className="is-primary">구매하기</span>
            </div>
            <hr className="lk-p-rule" />
            <Block read="shipping" active={active} className="lk-p-ship">
                <span className="lk-p-label">배송</span>
                <span>{PRODUCT.shipping}</span>
            </Block>
        </div>
    );
}

function Detail({ active, ocr }: Pick<ProductPageProps, 'ocr'> & { active: ReadKey | null }) {
    return (
        <div className="lk-p-detail">
            <div className="lk-p-story">
                <div className="lk-p-kicker">THE SCENT</div>
                <div className="lk-p-story__title">새벽빛이 살갗에 머무는 향</div>
                <Block read="description" active={active} className="lk-p-desc">
                    <p>
                        <b>향</b>
                        {PRODUCT.description[0]}
                    </p>
                    <p>
                        <b>농도</b>
                        {PRODUCT.description[1]}
                    </p>
                </Block>
            </div>
            <Photo src={stonePhoto} alt="안개 속 돌 위의 향수병" className="lk-p-photo--melt" />
            <Block read="notes" active={active} className="lk-p-imgblock">
                <NotesPanel ocr={ocr?.notes} />
            </Block>
            <div>
                <Photo src={boxPhoto} alt="검은 선물 상자" className="lk-p-photo--band lk-p-photo--melt" />
                <div className="lk-p-caption">
                    <span className="lk-p-kicker">GIFT BOX</span>
                    검은 선물 상자에 리본을 둘러 보내 드려요
                </div>
            </div>
            <Block read="storage" active={active} className="lk-p-imgblock">
                <StoragePanel ocr={ocr?.storage} />
            </Block>
            <Block read="seller" active={active} className="lk-p-seller">
                <div className="lk-p-seller__title">판매자 정보</div>
                <dl>
                    {PRODUCT.seller.map((row) => (
                        <div key={row.label}>
                            <dt>{row.label}</dt>
                            <dd>{row.value}</dd>
                        </div>
                    ))}
                </dl>
            </Block>
        </div>
    );
}

/**
 * The sample product page of '오후 스튜디오': a dark fragrance store led by its photographs. Single column,
 * sized by its container (two columns from 720px); tall, so a frame shows the top and act 1 scrolls it.
 */
export function ProductPage({ active = null, ocr = {}, className }: ProductPageProps) {
    return (
        <div className={`lk-page${className ? ` ${className}` : ''}`}>
            <StoreBar />
            <div className="lk-p-hero">
                <Photo src={heroPhoto} alt={PRODUCT.name} className="lk-p-photo--hero lk-p-photo--melt">
                    <figcaption className="lk-p-count">1 / {GALLERY_COUNT}</figcaption>
                </Photo>
                <Info active={active} />
            </div>
            <div className="lk-p-tabs" aria-hidden="true">
                <span className="is-on">상세정보</span>
                <span>리뷰 {PRODUCT.reviewCount.toLocaleString('ko-KR')}</span>
                <span>문의</span>
            </div>
            <Detail active={active} ocr={ocr} />
        </div>
    );
}
