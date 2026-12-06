import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { useI18n } from '../i18n/i18n'
import type { Faq } from '../interface'

export function FaqAccordion({ faqs }: { faqs: Faq[] }) {
  const { locale } = useI18n()
  const [openId, setOpenId] = useState<number | null>(faqs[0]?.id ?? null)

  return (
    <div className="divide-y divide-border-line border border-border-line rounded-md bg-surface overflow-hidden">
      {faqs.map((faq) => {
        const expanded = openId === faq.id
        const question = locale === 'id' ? faq.questionId : faq.questionEn
        const answer = locale === 'id' ? faq.answerId : faq.answerEn

        return (
          <div key={faq.id} className="transition-colors duration-200 hover:bg-stone-bg/50">
            <button
              type="button"
              onClick={() => setOpenId(expanded ? null : faq.id)}
              className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-4"
            >
              <span className="font-semibold text-sm text-ink">{question}</span>
              <ChevronDown
                className={`w-4 h-4 text-ink-muted shrink-0 transition-transform duration-300 ease-out ${
                  expanded ? 'rotate-180 text-pine' : ''
                }`}
              />
            </button>
            <div
              className={`grid transition-all duration-300 ease-out ${
                expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <div className="px-4 pb-4 text-sm text-ink-muted leading-relaxed">{answer}</div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
