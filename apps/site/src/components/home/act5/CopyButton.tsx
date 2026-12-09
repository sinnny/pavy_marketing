import { Check, Copy } from 'lucide-react';
import { useTranslation } from '@pavy/i18n';
import { useCopy } from '../ui/useCopy';

interface CopyButtonProps {
    text: string;
    /** Inactive (rolled away) sentences keep the button out of the tab order. */
    disabled?: boolean;
}

/** 문구 복사: really copies the sentence, then reads 복사했어요 for two seconds. */
export default function CopyButton({ text, disabled = false }: CopyButtonProps) {
    const { t } = useTranslation('site');
    const { isCopied, copy } = useCopy(text);
    const Icon = isCopied ? Check : Copy;
    return (
        <button type="button" className="a5-copy" data-copied={isCopied} onClick={copy} disabled={disabled}>
            <Icon size={15} strokeWidth={2} aria-hidden="true" />
            <span aria-live="polite">{isCopied ? t('home.use.copied') : t('home.use.copy')}</span>
        </button>
    );
}
