import type { MouseEvent, ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from '@pavy/i18n';
import { trackEvent } from '../../../lib/analytics';
import { getSignupUrl } from '../../../lib/signup';
import { useMagnetic } from './useMagnetic';
import './ui.css';

interface HomeButtonProps {
    children: ReactNode;
    /** Router path (already locale-prefixed, e.g. localePath('/pricing')): renders a <Link>. */
    to?: string;
    /** External or hash URL: renders an <a>. */
    href?: string;
    /** Without `to` or `href` it renders a <button type="button">. */
    onClick?: (event: MouseEvent<HTMLElement>) => void;
    size?: 'md' | 'lg';
    className?: string;
}

type Variant = 'pill' | 'ghost';

function HomeButton({ variant, children, to, href, onClick, size = 'lg', className }: HomeButtonProps & { variant: Variant }) {
    const magnetic = useMagnetic();
    const classes = `ui-btn ui-btn--${variant} ui-btn--${size}${className ? ` ${className}` : ''}`;
    if (to) return <Link ref={magnetic} to={to} onClick={onClick} className={classes}>{children}</Link>;
    if (href) return <a ref={magnetic} href={href} onClick={onClick} className={classes}>{children}</a>;
    return <button ref={magnetic} type="button" onClick={onClick} className={classes}>{children}</button>;
}

/** The white pill: the one primary action on a screen. Magnetic on fine pointers. */
export function PillButton(props: HomeButtonProps) {
    return <HomeButton variant="pill" {...props} />;
}

/** A secondary action: a text link with a chevron, no border or fill. Magnetic on fine pointers. */
export function GhostButton({ children, ...props }: HomeButtonProps) {
    return (
        <HomeButton variant="ghost" {...props}>
            {children}
            <ChevronRight size={17} strokeWidth={2} aria-hidden="true" />
        </HomeButton>
    );
}

interface StartButtonProps {
    /** Where on the page the button sits, for analytics (e.g. 'hero', 'final'). */
    placement: string;
    size?: 'md' | 'lg';
    className?: string;
}

/** `home.common.start` as a white pill to the signup URL, firing the existing `click_hero_cta` event. */
export function StartButton({ placement, size, className }: StartButtonProps) {
    const { t } = useTranslation('site');
    const { pathname } = useLocation();
    const label = t('home.common.start');
    const track = () => trackEvent('click_hero_cta', { cta_text: label, page: pathname, placement });
    return <PillButton href={getSignupUrl()} onClick={track} size={size} className={className}>{label}</PillButton>;
}
