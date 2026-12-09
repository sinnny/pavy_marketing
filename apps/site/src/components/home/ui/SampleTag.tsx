import { useTranslation } from '@pavy/i18n';
import './likeness.css';

interface SampleTagProps {
    /** 'light' sits on white product panels, 'dark' on the night background. */
    tone?: 'light' | 'dark';
    className?: string;
}

/** The "예시 데이터" tag. Show it once per panel that carries sample numbers. */
export function SampleTag({ tone = 'light', className }: SampleTagProps) {
    const { t } = useTranslation('site');
    return (
        <span className={`lk-sample lk-sample--${tone}${className ? ` ${className}` : ''}`}>
            {t('home.common.sampleTag')}
        </span>
    );
}
