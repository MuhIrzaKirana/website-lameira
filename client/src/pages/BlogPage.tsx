import { useState } from 'react'
import { BookOpen, Clock, Play } from 'lucide-react'
import { ScrollReveal } from '../components/ScrollReveal'
import { blogArticles, videoGuides } from '../content/fieldContent'
import { useI18n } from '../i18n/i18n'
import { formatDateShort } from '../lib/format'
import type { BlogArticle } from '../interface'

export function BlogPage() {
  const { locale } = useI18n()
  const [selected, setSelected] = useState<BlogArticle>(blogArticles[0])

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <div>
        <span className="inline-block font-mono text-xs font-bold text-pine bg-pine-soft border border-pine/20 px-2.5 py-0.5 rounded mb-2">
          EDUKASI PENDAKI • ARTIKEL & VIDEO LAPANGAN
        </span>
        <h1 className="text-2xl font-extrabold text-ink">
          {locale === 'id' ? 'Blog Panduan Gunung & Dokumentasi Video' : 'Field Craft Articles & Safety Videos'}
        </h1>
        <p className="text-sm text-ink-muted mt-0.5">
          {locale === 'id'
            ? 'Referensi ringkas pemilihan lokasi camp, sistem layering pakaian anti-hipotermia, dan manajemen logistik.'
            : 'Practical field notes on safe tent placement, cold-wet clothing systems, and expedition pack balance.'}
        </p>
      </div>

      <ScrollReveal className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-3">
          {blogArticles.map((art) => {
            const active = art.slug === selected.slug
            return (
              <button
                key={art.slug}
                type="button"
                onClick={() => setSelected(art)}
                className={`w-full text-left p-4 rounded-md border transition-colors space-y-1.5 ${
                  active
                    ? 'bg-surface border-pine ring-1 ring-pine'
                    : 'bg-surface border-border-line hover:border-pine/60'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="px-2 py-0.5 rounded bg-pine-soft text-pine font-bold">
                    {locale === 'id' ? art.categoryId : art.categoryEn}
                  </span>
                  <span className="font-mono text-ink-muted inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {art.readMinutes} min
                  </span>
                </div>
                <h2 className="font-bold text-sm sm:text-base text-ink">
                  {locale === 'id' ? art.titleId : art.titleEn}
                </h2>
                <p className="text-xs text-ink-muted line-clamp-2">
                  {locale === 'id' ? art.summaryId : art.summaryEn}
                </p>
              </button>
            )
          })}
        </div>

        <article className="lg:col-span-7 bg-surface border border-border-line rounded-md p-5 sm:p-6 space-y-5">
          <div className="space-y-2 pb-4 border-b border-border-line">
            <div className="flex items-center gap-2 text-xs font-mono text-ink-muted">
              <BookOpen className="w-4 h-4 text-pine" />
              <span>{formatDateShort(selected.publishedAt, locale)}</span>
              <span>•</span>
              <span>{selected.readMinutes} min read</span>
            </div>
            <h2 className="text-xl font-extrabold text-ink">
              {locale === 'id' ? selected.titleId : selected.titleEn}
            </h2>
            <p className="text-sm text-ink-muted leading-relaxed">
              {locale === 'id' ? selected.summaryId : selected.summaryEn}
            </p>
          </div>

          <div className="space-y-4">
            {(locale === 'id' ? selected.sectionsId : selected.sectionsEn).map((sec) => (
              <div key={sec.heading} className="space-y-2">
                <h3 className="font-bold text-sm sm:text-base text-pine">{sec.heading}</h3>
                <ul className="space-y-1.5 pl-4 list-disc text-sm text-ink leading-relaxed">
                  {sec.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </article>
      </ScrollReveal>

      <ScrollReveal delayMs={80} className="space-y-4 pt-4 border-t border-border-line">
        <h2 className="text-xl font-extrabold text-ink">
          {locale === 'id' ? 'Galeri Video Edukasi Pendakian' : 'Mountain Safety & Gear Video Gallery'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {videoGuides.map((vid) => (
            <div key={vid.id} className="bg-surface border border-border-line rounded-md overflow-hidden flex flex-col justify-between">
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-pine-soft text-pine text-xs font-bold">
                    {locale === 'id' ? vid.tagId : vid.tagEn}
                  </span>
                  <span className="font-mono text-xs text-ink-muted">{vid.durationLabel}</span>
                </div>
                <h3 className="font-bold text-sm text-ink">
                  {locale === 'id' ? vid.titleId : vid.titleEn}
                </h3>
                <p className="text-xs text-ink-muted">
                  {locale === 'id' ? vid.descId : vid.descEn}
                </p>
              </div>

              <div className="px-4 pb-4">
                <a
                  href={vid.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2 rounded-md bg-pine hover:bg-pine-dark text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5 text-amber-cta" />
                  <span>{locale === 'id' ? 'Buka di YouTube' : 'Open on YouTube'}</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </ScrollReveal>
    </div>
  )
}
