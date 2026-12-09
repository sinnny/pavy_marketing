import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { i18next, useTranslation } from '@pavy/i18n';
import { SEOHead } from '../components/SEOHead';
import Footer from '../components/Footer';
import { getSoftwareApplicationSchema } from '../lib/structured-data';
import SiteNav from '../components/home/SiteNav';
import ActSlot from '../components/home/ActSlot';
import Act1Hero from '../components/home/act1/Act1Hero';
import '../components/home/home.css';

// Act 1 is the first screen, so it loads with the page; the others load lazily, each on its own.
const Act2Answer = lazy(() => import('../components/home/act2/Act2Answer'));
const Act3Operator = lazy(() => import('../components/home/act3/Act3Operator'));
const Act4Reviews = lazy(() => import('../components/home/act4/Act4Reviews'));
const Act5Improve = lazy(() => import('../components/home/act5/Act5Improve'));
const Act6Start = lazy(() => import('../components/home/act6/Act6Start'));

const ACTS: readonly { key: string; Act: ComponentType | LazyExoticComponent<ComponentType> }[] = [
    { key: 'act1', Act: Act1Hero },
    { key: 'act2', Act: Act2Answer },
    { key: 'act3', Act: Act3Operator },
    { key: 'act4', Act: Act4Reviews },
    { key: 'act5', Act: Act5Improve },
    { key: 'act6', Act: Act6Start },
];

export default function Home() {
    const { t } = useTranslation('site');
    const schema = getSoftwareApplicationSchema(
        t('seo.home.title'),
        t('seo.home.description'),
        `https://pavy.ai/${i18next.language}`,
    );

    return (
        <div className="home min-h-screen">
            <SEOHead
                title={t('seo.home.title')}
                description={t('seo.home.description')}
                path="/"
                ogImage="/og/og-chatbot.png"
                structuredData={schema}
            />
            <SiteNav />
            <main>
                <p className="sr-only">{t('home.a11ySummary')}</p>
                {ACTS.map(({ key, Act }) => (
                    <ActSlot key={key} name={key}>
                        <Act />
                    </ActSlot>
                ))}
            </main>
            <Footer tone="dark" />
        </div>
    );
}
