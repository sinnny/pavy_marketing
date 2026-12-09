import type { CSSProperties, ReactNode } from 'react';
import { PRODUCT, type NoteLabel } from '../data/store';
import './likeness.css';
import './likeness-image.css';

/** idle: a plain image · scan: recognition boxes around each text run · read: clean text. */
export type OcrState = 'idle' | 'scan' | 'read';

interface OcrProps {
    children: ReactNode;
    index: number;
    className?: string;
}

/** A run of text inside a detail image; boxed while the panel is being recognised. */
function Ocr({ children, index, className }: OcrProps) {
    return (
        <span className={`lk-ocr${className ? ` ${className}` : ''}`} style={{ '--i': index } as CSSProperties}>
            {children}
        </span>
    );
}

export interface NotesPanelProps {
    ocr?: OcrState;
    /** Row drawn as highlighted (the evidence thumbnail marks 지속). */
    highlightRow?: NoteLabel;
    /** Thumbnail: rows only, no heading. */
    thumb?: boolean;
    className?: string;
}

const NOTES_HEAD = 3;

/** The scent-notes detail image: a typographic plate on black with fine rules, exported as a picture. */
export function NotesPanel({ ocr = 'idle', highlightRow, thumb = false, className }: NotesPanelProps) {
    return (
        <div
            className={`lk-img lk-notes${thumb ? ' lk-notes--thumb' : ''}${className ? ` ${className}` : ''}`}
            data-ocr={ocr}
            aria-label="향 노트 이미지"
        >
            {!thumb && (
                <div className="lk-notes__top">
                    <Ocr index={0} className="lk-img__kicker">FRAGRANCE NOTES</Ocr>
                    <Ocr index={1} className="lk-img__title">향 노트</Ocr>
                    <Ocr index={2} className="lk-img__note">{PRODUCT.description[1]}</Ocr>
                </div>
            )}
            <div className="lk-notes__table" role="table">
                {PRODUCT.notes.rows.map((row, r) => (
                    <div
                        key={row.label}
                        role="row"
                        className={`lk-notes__row${row.label === highlightRow ? ' is-hit' : ''}`}
                    >
                        <span role="rowheader">
                            <Ocr index={NOTES_HEAD + r * 2} className="lk-notes__label">{row.label}</Ocr>
                        </span>
                        <span role="cell">
                            <Ocr index={NOTES_HEAD + 1 + r * 2}>{row.value}</Ocr>
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

export interface StoragePanelProps {
    ocr?: OcrState;
    className?: string;
}

/** The storage-guide detail image: the atomizer macro darkened, three numbered lines set over it. */
export function StoragePanel({ ocr = 'idle', className }: StoragePanelProps) {
    return (
        <div className={`lk-img lk-store${className ? ` ${className}` : ''}`} data-ocr={ocr} aria-label="보관 안내 이미지">
            <Ocr index={0} className="lk-img__kicker">CARE</Ocr>
            <Ocr index={1} className="lk-img__title">보관 안내</Ocr>
            <ol className="lk-store__list">
                {PRODUCT.storage.map((line, i) => (
                    <li key={line}>
                        <span className="lk-store__num">{String(i + 1).padStart(2, '0')}</span>
                        <Ocr index={2 + i}>{line}</Ocr>
                    </li>
                ))}
            </ol>
        </div>
    );
}
