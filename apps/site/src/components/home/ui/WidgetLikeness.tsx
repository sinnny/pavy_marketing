import type { CSSProperties } from 'react';
import { Send, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import { WIDGET_TITLES, type WidgetLang } from '../data/store';
import { WaveMark } from './likeness-icons';
import './likeness.css';
import './likeness-widget.css';

/** Chrome strings copied from the real widget (`apps/widget/src/shared/config/widget-text.ts`). */
const CHROME: Readonly<Record<WidgetLang, {
    online: string;
    placeholder: string;
    hint: string;
    send: string;
    close: string;
    open: string;
    up: string;
    down: string;
    suggested: string;
    typing: (bot: string) => string;
}>> = {
    ko: {
        online: '온라인',
        placeholder: '무엇이든 물어보세요...',
        hint: '무엇이든 물어보세요',
        send: '메시지 보내기',
        close: '채팅 닫기',
        open: '채팅 열기',
        up: '좋아요',
        down: '아쉬워요',
        suggested: '추천 질문',
        typing: (bot) => `${bot} 답변 작성 중...`,
    },
    en: {
        online: 'Online',
        placeholder: 'Ask anything...',
        hint: 'Ask anything',
        send: 'Send message',
        close: 'Close chat',
        open: 'Open chat',
        up: 'Thumbs up',
        down: 'Thumbs down',
        suggested: 'Suggested questions',
        typing: (bot) => `${bot} is typing...`,
    },
    ja: {
        online: 'オンライン',
        placeholder: '何でも聞いてください...',
        hint: '何でも聞いてください',
        send: 'メッセージを送信',
        close: 'チャットを閉じる',
        open: 'チャットを開く',
        up: '役に立った',
        down: '役に立たなかった',
        suggested: 'おすすめの質問',
        typing: (bot) => `${bot}が入力中...`,
    },
};

export interface WidgetMessage {
    readonly role: 'user' | 'bot';
    readonly text: string;
    /** Visible characters while streaming; omit for the full text. */
    readonly shown?: number;
}

export interface WidgetLikenessProps {
    /** 기본 색상: header and user bubbles. */
    color?: string;
    /** Chrome language (title default, 온라인, placeholder, labels). Message text is passed as is. */
    lang?: WidgetLang;
    /** 위젯 헤더 제목; defaults to the sample store's title in `lang`. */
    title?: string;
    messages?: readonly WidgetMessage[];
    /** Opening 추천 질문 chips, shown at the bottom of the conversation. */
    chips?: readonly string[];
    /** Index of the chip drawn as pressed (tap feedback). */
    activeChip?: number;
    /** Follow-up chips under the latest completed answer. */
    followUps?: readonly string[];
    /** Pending bubble with loading dots after the last message. */
    typing?: boolean;
    /** Only the floating launcher and its hint bubble, bottom-right of the container. */
    launcherOnly?: boolean;
    className?: string;
}

function isComplete(message: WidgetMessage): boolean {
    return message.shown === undefined || message.shown >= message.text.length;
}

function visibleText(message: WidgetMessage): string {
    return isComplete(message) ? message.text : message.text.slice(0, Math.max(0, message.shown ?? 0));
}

function Launcher({ lang, className }: { lang: WidgetLang; className?: string }) {
    const chrome = CHROME[lang];
    return (
        <div className={`lk-w-launch${className ? ` ${className}` : ''}`}>
            <div className="lk-w-hint">
                {chrome.hint}
                <span className="lk-w-hint__dots" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                </span>
            </div>
            <div className="lk-w-fab" role="img" aria-label={chrome.open}>
                <WaveMark className="lk-w-fab__mark" />
            </div>
        </div>
    );
}

interface BubbleProps {
    message: WidgetMessage;
    lang: WidgetLang;
}

function Bubble({ message, lang }: BubbleProps) {
    if (message.role === 'user') {
        return <div className="lk-w-msg lk-w-msg--user">{message.text}</div>;
    }
    const done = isComplete(message);
    return (
        <div className="lk-w-bot">
            <div className="lk-w-msg lk-w-msg--bot">{visibleText(message)}</div>
            {done && (
                <div className="lk-w-feedback">
                    <ThumbsUp aria-label={CHROME[lang].up} size={15} strokeWidth={1.7} />
                    <ThumbsDown aria-label={CHROME[lang].down} size={15} strokeWidth={1.7} />
                </div>
            )}
        </div>
    );
}

function ChipList({ items, active, kind }: { items: readonly string[]; active?: number; kind: 'chip' | 'follow' }) {
    return (
        <div className={`lk-w-chips lk-w-chips--${kind}`}>
            {items.map((item, index) => (
                <span key={item} className={`lk-w-chip${index === active ? ' is-active' : ''}`}>
                    {item}
                </span>
            ))}
        </div>
    );
}

/** The shopper widget, drawn from props alone. Fills its container (designed for 300–440 px wide). */
export function WidgetLikeness({
    color = '#4F46E5',
    lang = 'ko',
    title,
    messages = [],
    chips,
    activeChip,
    followUps,
    typing = false,
    launcherOnly = false,
    className,
}: WidgetLikenessProps) {
    const chrome = CHROME[lang];
    const style = { '--lk-w-primary': color } as CSSProperties;
    if (launcherOnly) {
        return (
            <div className={`lk-w-stage${className ? ` ${className}` : ''}`} style={style}>
                <Launcher lang={lang} />
            </div>
        );
    }
    const botName = title ?? WIDGET_TITLES[lang];
    const last = messages[messages.length - 1];
    const showFollowUps = !typing && followUps && followUps.length > 0 && last?.role === 'bot' && isComplete(last);
    return (
        <div className={`lk-w${className ? ` ${className}` : ''}`} style={style} lang={lang}>
            <div className="lk-w-head">
                <div className="lk-w-avatar">
                    <WaveMark className="lk-w-avatar__mark" />
                </div>
                <div className="lk-w-head__text">
                    <div className="lk-w-title">{botName}</div>
                    <div className="lk-w-status">
                        <span className="lk-w-status__dot" aria-hidden="true" />
                        {chrome.online}
                    </div>
                </div>
                <X className="lk-w-close" aria-label={chrome.close} size={20} strokeWidth={1.8} />
            </div>
            <div className="lk-w-body">
                <div className="lk-w-thread">
                    {messages.map((message, index) => (
                        <Bubble key={`${index}-${message.role}`} message={message} lang={lang} />
                    ))}
                    {typing && (
                        <div className="lk-w-msg lk-w-msg--bot lk-w-typing" aria-label={chrome.typing(botName)}>
                            <i />
                            <i />
                            <i />
                        </div>
                    )}
                    {showFollowUps && <ChipList items={followUps} kind="follow" />}
                    {chips && chips.length > 0 && (
                        <div className="lk-w-opening" aria-label={chrome.suggested}>
                            <ChipList items={chips} active={activeChip} kind="chip" />
                        </div>
                    )}
                </div>
            </div>
            <div className="lk-w-compose">
                <div className="lk-w-input">
                    <span className="lk-w-input__text">{chrome.placeholder}</span>
                    <span className="lk-w-send" aria-label={chrome.send}>
                        <Send size={16} strokeWidth={1.8} />
                    </span>
                </div>
                <div className="lk-w-powered">POWERED BY PAVY</div>
            </div>
        </div>
    );
}
