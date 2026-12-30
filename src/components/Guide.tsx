import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { WaterScene } from './WaterScene'

/** The steps, each with a fuller water level than the one before. */
const STEPS = [
  { id: 'project', level: 30 },
  { id: 'tasks', level: 55 },
  { id: 'together', level: 75 },
] as const

/** Short introduction to Tick. Opens once for people who just created or joined a space, and from the menu. */
export const Guide = ({ onClose }: { onClose: () => void }) => {
  const { t } = useTranslation()
  const [index, setIndex] = useState(0)
  const next = useRef<HTMLButtonElement>(null)
  const step = STEPS[index]
  const last = index === STEPS.length - 1

  useEffect(() => {
    next.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="overlay">
      <div className="dialog guide" role="dialog" aria-modal="true" aria-label={t('guide.title')}>
        <WaterScene level={step.level} />
        <div className="guide-text" aria-live="polite">
          <span className="visually-hidden">{t('guide.step', { step: index + 1, total: STEPS.length })}</span>
          <h2>{t(`guide.${step.id}.title`)}</h2>
          <p>{t(`guide.${step.id}.text`)}</p>
        </div>
        <div className="guide-dots" aria-hidden="true">
          {STEPS.map((s, i) => (
            <span key={s.id} className={i === index ? 'is-current' : undefined} />
          ))}
        </div>
        <div className="dialog-actions">
          <button ref={next} type="button" className="btn btn-primary" onClick={() => (last ? onClose() : setIndex(index + 1))}>
            {t(last ? 'guide.start' : 'guide.next')}
          </button>
          {!last && (
            <button type="button" className="btn" onClick={onClose}>
              {t('guide.skip')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
