import { Fragment, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { LanguagePicker } from '../components/LanguagePicker'
import { TopBarColor } from '../components/TopBarColor'
import { LegalLinks } from '../components/LegalLinks'
import { en } from '../i18n/locales/en'
import { useFullDate } from '../hooks/useFullDate'
import { BackIcon } from '../icons'
import { LEGAL_UPDATED, legalBlocks, type LegalDoc } from '../legal'
import { SUPPORT_EMAIL } from '../support'

/** Text in which the contact address is a link. */
const WithEmail = ({ text }: { text: string }) =>
  text.split(SUPPORT_EMAIL).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <a href={`mailto:${SUPPORT_EMAIL}`} dir="ltr">{SUPPORT_EMAIL}</a>}
      {part}
    </Fragment>
  ))

/** The privacy policy or the terms of use. Everyone can read them, signed in or not. */
export const LegalScreen = ({ doc, onBack }: { doc: LegalDoc; onBack: () => void }) => {
  const { t } = useTranslation()
  const fullDate = useFullDate()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [doc])

  // The sections differ per document, so their keys are built here. English defines which exist and their order.
  const text = (id: string, part: 'title' | 'body') =>
    t(`legal.${doc}.sections.${id}.${part}` as 'legal.privacy.sections.who.body', { email: SUPPORT_EMAIL })

  return (
    <main className="legal standalone">
      <TopBarColor color="bg" />
      <header className="topbar">
        <button type="button" className="btn-icon" onClick={onBack} aria-label={t('settings.back')}>
          <BackIcon />
        </button>
        <h1>{t(`legal.${doc}.title`)}</h1>
      </header>
      <p className="muted small">{t('legal.updated', { date: fullDate(LEGAL_UPDATED) })}</p>
      <p>{t(`legal.${doc}.intro`)}</p>

      {Object.keys(en.legal[doc].sections).map((id) => (
        <section key={id}>
          <h2>{text(id, 'title')}</h2>
          {legalBlocks(text(id, 'body')).map((block, i) =>
            block.type === 'text' ? (
              <p key={i}>
                <WithEmail text={block.text} />
              </p>
            ) : (
              <ul key={i}>
                {block.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ),
          )}
        </section>
      ))}

      <LegalLinks />
      <LanguagePicker />
    </main>
  )
}
