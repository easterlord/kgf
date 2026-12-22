'use client'

// ============================================================================
// Investor Portal — ★ SPEC UPDATE: PUBLIC SIGN-UP LANDING SECTIONS (req. 1c).
// The four sections — About KGF, Contact KGF, Learn More and KGF Management
// Team — are arranged in a clean, balanced, RESPONSIVE bento grid:
//
//   ┌───────────────────────────┬───────────────┐
//   │ About KGF      (2 cols)   │ Contact (1)   │
//   ├───────────────────────────┼───────────────┤
//   │ Management Team (2 cols)  │ Learn More(1) │
//   └───────────────────────────┴───────────────┘
//
// EVERY piece of content is admin-managed and persisted in the shared fund
// state: contact number (settings.kgfContactNumber), prospectus PDF
// (settings.prospectusPdf) and the team showcase (teamMembers[]).
// ============================================================================

import { BookOpen, Info, Landmark, Link2, Mail, Phone, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useFundStore } from '@/lib/store'
import { useHydrated } from '@/components/kgf/shared'
import { ABOUT_KGF_TEXT, openDataUrlPdf } from '@/lib/onboarding'
import type { TeamMember } from '@/lib/types'

/** Shared panel chrome — icon + uppercase title, dark navy card. */
function LandingPanel({
  title,
  icon: Icon,
  children,
  className,
}: {
  title: string
  icon: React.ComponentType<{ className?: string }>
  children: React.ReactNode
  className?: string
}) {
  return (
    <section
      className={`flex w-full flex-col rounded-xl border border-white/10 bg-[#0F3054]/80 p-5 shadow-xl shadow-black/30 backdrop-blur sm:p-6 ${className ?? ''}`}
    >
      <div className="mb-3 flex items-center gap-2.5 border-b border-white/10 pb-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F97316]/15 text-[#FDBA74]">
          <Icon className="h-4 w-4" />
        </span>
        <h2 className="text-sm font-extrabold uppercase tracking-[0.16em] text-white sm:text-base">
          {title}
        </h2>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </section>
  )
}

/** The About KGF copy — fund introduction, shown prominently (wide cell). */
export function AboutKgfSection() {
  return (
    <LandingPanel title="About KGF" icon={Info}>
      <p className="text-sm leading-relaxed text-slate-300">{ABOUT_KGF_TEXT}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {['Nepal’s first Student-Managed Investment Fund', 'Real capital · real decisions', 'Research-driven & educational'].map(
          (chip) => (
            <span
              key={chip}
              className="rounded-full border border-[#F97316]/30 bg-[#F97316]/10 px-2.5 py-1 text-[11px] font-semibold text-[#FDBA74]"
            >
              {chip}
            </span>
          )
        )}
      </div>
    </LandingPanel>
  )
}

/** Contact KGF — the admin-managed contact number (tel: link when numeric). */
export function ContactKgfSection() {
  useHydrated()
  const contact = useFundStore((s) => s.settings.kgfContactNumber)
  const digits = contact.replace(/[^\d+]/g, '')
  return (
    <LandingPanel title="Contact KGF" icon={Phone} className="h-full">
      {contact ? (
        <div className="flex flex-1 flex-col gap-2">
          <a
            href={`tel:${digits}`}
            className="flex w-fit items-center gap-2.5 rounded-lg border border-[#F97316]/30 bg-[#F97316]/10 px-4 py-2.5 font-bold text-[#FDBA74] transition-colors hover:bg-[#F97316]/20"
          >
            <Phone className="h-4 w-4" />
            <span className="tabular-nums">{contact}</span>
          </a>
          <p className="text-xs text-slate-400">
            Tap to call or message the fund desk — the team answers questions about
            investing, the agreement and the onboarding steps.
          </p>
        </div>
      ) : (
        <p className="text-sm text-slate-400">
          The official KGF contact number will be published here by the administrators.
        </p>
      )}
    </LandingPanel>
  )
}

/** Learn More — opens/downloads the uploaded Prospectus PDF. */
export function LearnMoreSection() {
  useHydrated()
  const prospectus = useFundStore((s) => s.settings.prospectusPdf)
  return (
    <LandingPanel title="Learn More" icon={BookOpen} className="h-full">
      {prospectus ? (
        <div className="flex flex-1 flex-col justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#F97316]/15 text-[#FDBA74]">
              <BookOpen className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-100">{prospectus.name}</p>
              <p className="text-[11px] text-slate-400">Official KGF Prospectus</p>
            </div>
          </div>
          <Button
            type="button"
            onClick={() => openDataUrlPdf(prospectus.dataUrl, prospectus.name)}
            className="w-full bg-[#F97316] font-bold text-white hover:bg-[#FB8C00]"
          >
            <BookOpen className="mr-1.5 h-4 w-4" /> Open the Prospectus
          </Button>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-3">
          <p className="text-sm text-slate-400">
            The official KGF Prospectus (PDF) will be available here once the administrators publish it.
          </p>
          <Button
            type="button"
            disabled
            className="w-full cursor-not-allowed bg-white/5 font-bold text-slate-400"
          >
            <BookOpen className="mr-1.5 h-4 w-4" /> Coming soon
          </Button>
        </div>
      )}
    </LandingPanel>
  )
}

/** Social/contact chip for a team member — link when the handle is a URL/mail. */
function MemberSocial({ social }: { social: string }) {
  const href = /^(https?:\/\/|mailto:|tel:)/i.test(social.trim())
    ? social.trim()
    : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(social.trim())
      ? `mailto:${social.trim()}`
      : null
  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-sky-300 transition-colors hover:bg-white/10 hover:text-sky-200"
      >
        <Link2 className="h-3 w-3 shrink-0" />
        <span className="truncate">{social}</span>
      </a>
    )
  }
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300">
      <Mail className="h-3 w-3 shrink-0" />
      <span className="truncate">{social}</span>
    </span>
  )
}

function MemberCard({ member }: { member: TeamMember }) {
  const initials = member.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
  return (
    <article className="flex flex-col gap-3 rounded-lg border border-white/10 bg-white/5 p-4 transition-colors hover:border-[#F97316]/30 sm:flex-row sm:items-start">
      {member.photo ? (
        <img
          src={member.photo.dataUrl}
          alt={member.name}
          className="h-16 w-16 shrink-0 rounded-lg border border-white/15 object-cover sm:h-20 sm:w-20"
        />
      ) : (
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#F97316]/15 text-xl font-black text-[#FDBA74] sm:h-20 sm:w-20">
          {initials || <UserRound className="h-6 w-6" />}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-white">{member.name}</p>
        <p className="text-xs font-bold uppercase tracking-wider text-[#FDBA74]">{member.position}</p>
        {member.description ? (
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{member.description}</p>
        ) : null}
        {member.social ? <div className="mt-2"><MemberSocial social={member.social} /></div> : null}
      </div>
    </article>
  )
}

/** KGF Management Team — admin CRUD showcase (photo/name/position/desc/social). */
export function TeamSection() {
  useHydrated()
  const teamMembers = useFundStore((s) => s.teamMembers)
  return (
    <LandingPanel title="KGF Management Team" icon={Landmark}>
      {teamMembers.length === 0 ? (
        <p className="text-sm text-slate-400">
          The KGF Management Team roster will be published here by the administrators.
        </p>
      ) : (
        <div className="grid flex-1 content-start gap-3 md:grid-cols-2">
          {teamMembers.map((m) => (
            <MemberCard key={m.id} member={m} />
          ))}
        </div>
      )}
    </LandingPanel>
  )
}

/**
 * ★ THE BALANCED LAYOUT (requirement 1c) — one responsive bento grid that
 * arranges all four sections neatly on every screen size. Rendered beneath
 * the login card on the sign-up screen.
 */
export function SignUpLandingSections() {
  return (
    <div className="grid w-full grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Row 1 — About (wide) + Contact (narrow) */}
      <div className="lg:col-span-2">
        <AboutKgfSection />
      </div>
      <div className="lg:col-span-1">
        <ContactKgfSection />
      </div>
      {/* Row 2 — Management Team (wide) + Learn More (narrow) */}
      <div className="lg:col-span-2">
        <TeamSection />
      </div>
      <div className="lg:col-span-1">
        <LearnMoreSection />
      </div>
    </div>
  )
}
