import { Link } from 'react-router-dom';
import { useTranslation } from '@pavy/i18n';
import { useLocale } from '../../hooks/useLocale';
import { CONTACT_EMAIL } from '../../lib/contact';

export default function LegalContactLine() {
  const { t } = useTranslation('site');
  const { localePath } = useLocale();

  return (
    <p>
      <Link to={localePath('/contact')}>{t('pages.legal.common.contactLink')}</Link>
      {CONTACT_EMAIL ? (
        <>
          {' · '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </>
      ) : null}
    </p>
  );
}
