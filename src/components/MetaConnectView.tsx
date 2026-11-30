import { useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  HeartHandshake,
  Info,
  Lock,
  MessageCircle,
  Pencil,
  PhoneCall,
  Plus,
  Share2,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { META_PLATFORMS } from '../data/metaPlatforms';
import type { AddTrustedContactInput, AddTrustedContactResult } from '../hooks/useTrustedCircle';
import type { LanguageMode, MetaPlatformInfo, TrustedContact } from '../types/sanjog';
import { toBengaliDigits } from '../utils/webvtt';

interface MetaConnectViewProps {
  language: LanguageMode;
  trustedContacts: TrustedContact[];
  onAddTrustedContact: (input: AddTrustedContactInput) => AddTrustedContactResult;
  onEditTrustedContact: (contactId: string, input: AddTrustedContactInput) => AddTrustedContactResult;
  onRemoveTrustedContact: (contactId: string) => void;
  onClearAllContacts: () => void;
  onPrepareWhatsAppMessage: (contact?: TrustedContact | null) => void;
  onPrepareScamGuideShare: () => void;
  onConfirmCallContact: (contact: TrustedContact) => void;
  onOpenLessonById: (lessonId: string) => void;
}

const RELATION_OPTIONS = [
  { bn: 'ছেলে / মেয়ে', en: 'Son / Daughter' },
  { bn: 'জীবনসঙ্গী', en: 'Spouse' },
  { bn: 'ভাই / বোন', en: 'Sibling' },
  { bn: 'নাতি / নাতনি', en: 'Grandchild' },
  { bn: 'বন্ধু / প্রতিবেশী', en: 'Friend / Neighbour' },
  { bn: 'কেয়ারগিভার / ডাক্তার', en: 'Caregiver / Doctor' },
];

function statusStyle(status: MetaPlatformInfo['status']) {
  switch (status) {
    case 'available_handoff':
      return 'bg-[#ECF8EF] text-[#154C26] border-[#B8D8C0]';
    case 'available_learning':
      return 'bg-[var(--sanjog-lavender-200)] text-[var(--sanjog-navy-900)] border-[var(--sanjog-lavender-500)]/50';
    case 'setup_required':
    case 'not_connected_optional':
    default:
      return 'bg-[#FFF8EB] text-[#7A4B08] border-[#E6C596]';
  }
}

export function MetaConnectView({
  language,
  trustedContacts,
  onAddTrustedContact,
  onEditTrustedContact,
  onRemoveTrustedContact,
  onClearAllContacts,
  onPrepareWhatsAppMessage,
  onPrepareScamGuideShare,
  onConfirmCallContact,
  onOpenLessonById,
}: MetaConnectViewProps) {
  const isBn = language === 'bn';

  const [editingContactId, setEditingContactId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [relationIdx, setRelationIdx] = useState(0);
  const [phoneInput, setPhoneInput] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const handleStartEdit = (contact: TrustedContact) => {
    setEditingContactId(contact.id);
    setName(contact.name);
    const idx = RELATION_OPTIONS.findIndex((r) => r.en === contact.relationEn || r.bn === contact.relationBn);
    setRelationIdx(idx >= 0 ? idx : 0);
    setPhoneInput(contact.rawInputPhone);
    setConsentAccepted(true);
    setFormError(null);
    setFormSuccess(null);
  };

  const handleCancelEdit = () => {
    setEditingContactId(null);
    setName('');
    setPhoneInput('');
    setConsentAccepted(false);
    setFormError(null);
  };

  const handleSubmitContact = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const rel = RELATION_OPTIONS[relationIdx] ?? RELATION_OPTIONS[0];
    const payload: AddTrustedContactInput = {
      name,
      relationBn: rel.bn,
      relationEn: rel.en,
      phoneInput,
      consentAccepted,
    };

    const result = editingContactId
      ? onEditTrustedContact(editingContactId, payload)
      : onAddTrustedContact(payload);

    if (!result.ok) {
      setFormError(isBn ? (result.errorBn ?? 'তথ্য যাচাই করুন।') : (result.errorEn ?? 'Please check your input.'));
      return;
    }

    const wasEditing = Boolean(editingContactId);
    setEditingContactId(null);
    setName('');
    setPhoneInput('');
    setConsentAccepted(false);
    setFormSuccess(
      wasEditing
        ? isBn
          ? `"${result.contact?.name}"-এর তথ্য হালনাগাদ করা হয়েছে।`
          : `Updated "${result.contact?.name}" in your Trusted Circle.`
        : isBn
          ? `"${result.contact?.name}" আপনার আপনজনের তালিকায় (শুধু এই সেশনের জন্য) যোগ হয়েছেন।`
          : `"${result.contact?.name}" added to your session-only Trusted Circle.`,
    );
  };

  return (
    <div className="space-y-10">
      {/* Header Banner */}
      <section className="sanjog-navy-panel rounded-3xl bg-gradient-to-br from-[#0B1326] via-[#131F3E] to-[#1D2D59] p-6 text-[#FAF7F0] shadow-xl sm:p-10">
        <p className="text-base font-semibold text-[#D6CCFA]">
          {isBn ? 'সামাজিক যোগাযোগ · Meta Connect Centre' : 'Meta Connect Centre · সামাজিক যোগাযোগ'}
        </p>
        <h1 className="sanjog-display mt-2 text-3xl font-bold leading-tight text-[#FAF7F0] sm:text-4xl">
          {isBn ? 'নিরাপদ যোগাযোগ, পরিবার ও ছোট ব্যবসার সঙ্গী' : 'Safe Communication, Family Connection & Digital Literacy'}
        </h1>
        <p className="mt-3 max-w-3xl text-lg leading-relaxed text-[#E6E0D3] sm:text-xl">
          {isBn
            ? 'হোয়াটসঅ্যাপে সহজে ভিডিও ও দরকারি পাঠ শেয়ার করুন, আপনজনকে সাহায্য বার্তা প্রস্তুত করুন এবং ফেসবুক, ইনস্টাগ্রাম ও হোয়াটসঅ্যাপ বিজনেস নিরাপদে শিখুন।'
            : 'Share videos and safety guides via WhatsApp handoffs, prepare editable messages for trusted family members, and learn WhatsApp Business, Facebook, Instagram, and Messenger safely.'}
        </p>

        {/* Honest Transparency Banner */}
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-white/20 bg-white/10 p-4 text-base text-[#FAF7F0]">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#D6CCFA]" aria-hidden="true" />
          <p>
            {isBn
              ? 'স্বচ্ছতার ঘোষণা: সংযোগ কখনো আপনার হোয়াটসঅ্যাপ, ফেসবুক বা ইনস্টাগ্রাম পাসওয়ার্ড বা OTP চায় না এবং কোনো অ্যাকাউন্ট না জুড়লে "সংযুক্ত" দেখায় না। প্রতিটি শেয়ার বা মেসেজ নিরাপদ বাহ্যিক হ্যান্ডঅফের (wa.me / অফিসিয়াল লিংক) মাধ্যমে আপনার অনুমোদনের পরই খোলে।'
              : 'Transparency notice: Sanjog never requests Meta passwords or OTPs, never scrapes accounts, and never shows an account as connected without genuine OAuth. Actions use supported external handoffs (wa.me / official links) only after your confirmation.'}
          </p>
        </div>

        {/* Top Priority WhatsApp Quick Actions */}
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onPrepareWhatsAppMessage(null)}
            className="inline-flex min-h-[52px] items-center gap-2.5 rounded-2xl bg-[#166534] px-6 py-3 text-lg font-bold text-white transition-colors hover:bg-[#14532D]"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            <span>{isBn ? 'হোয়াটসঅ্যাপ সাহায্যের বার্তা লিখুন' : 'Prepare WhatsApp Help Message'}</span>
          </button>

          <button
            type="button"
            onClick={onPrepareScamGuideShare}
            className="inline-flex min-h-[52px] items-center gap-2.5 rounded-2xl border border-[#D6CCFA]/50 bg-white/10 px-6 py-3 text-lg font-bold text-[#FAF7F0] transition-colors hover:bg-white/20"
          >
            <Share2 className="h-5 w-5" aria-hidden="true" />
            <span>{isBn ? 'প্রতারণা সচেতনতা গাইড শেয়ার করুন' : 'Share Scam Awareness Guide'}</span>
          </button>
        </div>
      </section>

      {/* Trusted Circle — আমার আপনজন */}
      <section
        aria-labelledby="trusted-circle-heading"
        className="sanjog-card rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--sanjog-lavender-200)] text-[var(--sanjog-navy-900)]">
              <HeartHandshake className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="trusted-circle-heading"
                className="sanjog-display text-2xl font-bold text-[var(--sanjog-ink-primary)] sm:text-3xl"
              >
                {isBn ? 'আমার আপনজন (Trusted Circle)' : 'My Trusted Circle (আমার আপনজন)'}
              </h2>
              <p className="sanjog-muted-text mt-1 text-base text-[var(--sanjog-ink-secondary)]">
                {isBn
                  ? 'পরিবারের নির্ভরযোগ্য মানুষ বা কেয়ারগিভারের নম্বর যোগ করুন যাতে এক চাপে সাহায্যের বার্তা বা কল প্রস্তুত করা যায়।'
                  : 'Add trusted family members or caregivers to quickly prepare a confirmed WhatsApp message or phone call.'}
              </p>
            </div>
          </div>

          {trustedContacts.length > 0 && (
            <button
              type="button"
              onClick={onClearAllContacts}
              className="sanjog-secondary-btn inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] px-4 py-2 text-sm font-semibold text-[#A6241C]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>{isBn ? 'সব নম্বর মুছুন' : 'Clear All'}</span>
            </button>
          )}
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-ivory-100)] p-4 text-sm text-[var(--sanjog-ink-secondary)]">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" aria-hidden="true" />
          <p>
            {isBn
              ? 'গোপনীয়তা সুরক্ষা: আপনজনের নম্বরগুলি শুধুমাত্র আপনার বর্তমান ব্রাউজার সেশনে থাকে—সার্ভারে পাঠানো হয় না এবং ট্যাব বন্ধ করলেই মুছে যায়। সংযোগ কখনো নিজে থেকে কোনো নম্বর বানায় না বা স্বয়ংক্রিয় মেসেজ পাঠায় না।'
              : 'Privacy protection: Trusted contacts stay strictly in temporary session memory—never uploaded to any server and automatically cleared when you close this tab. Sanjog never invents numbers or auto-sends messages.'}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Add Trusted Contact Form */}
          <form
            onSubmit={handleSubmitContact}
            noValidate
            className="space-y-4 rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xl font-bold text-[var(--sanjog-ink-primary)]">
                {editingContactId
                  ? isBn
                    ? 'আপনজনের তথ্য সম্পাদনা করুন'
                    : 'Edit Trusted Contact'
                  : isBn
                    ? 'নতুন আপনজন যোগ করুন'
                    : 'Add a Trusted Contact'}
              </h3>
              {editingContactId && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-3 py-1.5 text-sm font-bold text-[var(--sanjog-ink-primary)]"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
              )}
            </div>

            <div>
              <label
                htmlFor="trusted-name"
                className="block text-base font-semibold text-[var(--sanjog-ink-primary)]"
              >
                {isBn ? 'নাম' : 'Name'}
              </label>
              <input
                id="trusted-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isBn ? 'যেমন: অনির্বাণ বা রিমি' : 'e.g., Anirban or Rimi'}
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-4 py-2.5 text-lg text-[var(--sanjog-ink-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="trusted-relation"
                className="block text-base font-semibold text-[var(--sanjog-ink-primary)]"
              >
                {isBn ? 'সম্পর্ক' : 'Relationship'}
              </label>
              <select
                id="trusted-relation"
                value={relationIdx}
                onChange={(e) => setRelationIdx(Number(e.target.value))}
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-4 py-2.5 text-lg text-[var(--sanjog-ink-primary)]"
              >
                {RELATION_OPTIONS.map((rel, i) => (
                  <option key={rel.en} value={i}>
                    {isBn ? rel.bn : rel.en}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="trusted-phone"
                className="block text-base font-semibold text-[var(--sanjog-ink-primary)]"
              >
                {isBn ? 'মোবাইল নম্বর (ভারতীয় ১০ সংখ্যা বা +৯১ সহ)' : 'Mobile Number (10-digit Indian or +country code)'}
              </label>
              <input
                id="trusted-phone"
                type="tel"
                inputMode="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder={isBn ? 'যেমন: 9876543210 বা +91 98765 43210' : 'e.g., 9876543210 or +91 98765 43210'}
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-4 py-2.5 text-lg text-[var(--sanjog-ink-primary)]"
              />
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-3.5 text-sm text-[var(--sanjog-ink-primary)]">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 accent-[var(--sanjog-navy-900)]"
              />
              <span>
                {isBn
                  ? 'আমি সম্মত যে এই নম্বরটি শুধুমাত্র এই সেশনে হোয়াটসঅ্যাপ বা কল হ্যান্ডঅফ প্রস্তুত করার জন্য ব্যবহার করা হবে এবং প্রতিবার আমার নিশ্চিতকরণ ছাড়া কোনো কল বা মেসেজ হবে না।'
                  : 'I consent to keeping this number temporarily in this browser session to prepare WhatsApp or call handoffs only with my explicit confirmation.'}
              </span>
            </label>

            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-[#F2B8B5] bg-[#FEF3F2] px-4 py-3 text-base font-semibold text-[#7A271A]"
              >
                {formError}
              </div>
            )}

            {formSuccess && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-xl border border-[#B8D8C0] bg-[#ECF8EF] px-4 py-3 text-base font-semibold text-[#154C26]"
              >
                {formSuccess}
              </div>
            )}

            <button
              type="submit"
              className="sanjog-primary-btn inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--sanjog-navy-900)] px-5 py-3 text-lg font-bold text-[#FAF7F0]"
            >
              {editingContactId ? (
                <Pencil className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Plus className="h-5 w-5" aria-hidden="true" />
              )}
              <span>
                {editingContactId
                  ? isBn
                    ? 'পরিবর্তন সংরক্ষণ করুন'
                    : 'Save Changes'
                  : isBn
                    ? 'আপনজন যোগ করুন'
                    : 'Add to Trusted Circle'}
              </span>
            </button>
          </form>

          {/* Saved Session Contacts List */}
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-xl font-bold text-[var(--sanjog-ink-primary)]">
              <Users className="h-5 w-5 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
              <span>
                {isBn
                  ? `আপনার আপনজনের তালিকা (${toBengaliDigits(trustedContacts.length)})`
                  : `Your Trusted Contacts (${trustedContacts.length})`}
              </span>
            </h3>

            {trustedContacts.length === 0 ? (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface-soft)] p-6 text-center">
                <p className="text-lg font-bold text-[var(--sanjog-ink-primary)]">
                  {isBn ? 'এখনও কোনো আপনজন যোগ করা হয়নি' : 'No trusted contacts added yet'}
                </p>
                <p className="sanjog-muted-text mt-2 max-w-sm text-base text-[var(--sanjog-ink-secondary)]">
                  {isBn
                    ? 'বাম দিকের ফর্মে পরিবারের কারো নাম ও বৈধ মোবাইল নম্বর যোগ করলে এখান থেকেই এক চাপে হোয়াটসঅ্যাপ মেসেজ বা কল নিশ্চিত করতে পারবেন।'
                    : 'Add a family member or caregiver on the left to quickly prepare confirmed WhatsApp help messages or phone calls.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {trustedContacts.map((contact) => (
                  <div
                    key={contact.id}
                    className="rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xl font-bold text-[var(--sanjog-ink-primary)]">
                          {contact.name}
                        </p>
                        <p className="text-base text-[var(--sanjog-ink-secondary)]">
                          {isBn ? contact.relationBn : contact.relationEn} ·{' '}
                          <span className="font-semibold text-[var(--sanjog-ink-primary)]">
                            {contact.displayPhone}
                          </span>
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(contact)}
                          aria-label={
                            isBn ? `${contact.name}-এর তথ্য সম্পাদনা করুন` : `Edit ${contact.name}`
                          }
                          className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] text-[var(--sanjog-ink-primary)]"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingContactId === contact.id) handleCancelEdit();
                            onRemoveTrustedContact(contact.id);
                          }}
                          aria-label={
                            isBn ? `${contact.name}-কে তালিকা থেকে মুছুন` : `Remove ${contact.name}`
                          }
                          className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] text-[#A6241C]"
                        >
                          <Trash2 className="h-5 w-5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => onPrepareWhatsAppMessage(contact)}
                        className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#166534] px-4 py-2 text-base font-bold text-white hover:bg-[#14532D]"
                      >
                        <MessageCircle className="h-5 w-5" aria-hidden="true" />
                        <span>{isBn ? 'হোয়াটসঅ্যাপ বার্তা' : 'WhatsApp Message'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onConfirmCallContact(contact)}
                        className="sanjog-secondary-btn inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-4 py-2 text-base font-bold text-[var(--sanjog-ink-primary)]"
                      >
                        <PhoneCall className="h-5 w-5" aria-hidden="true" />
                        <span>{isBn ? 'কল নিশ্চিত করুন' : 'Confirm Call'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* All 7 Meta Ecosystem Platforms */}
      <section aria-labelledby="meta-platforms-heading">
        <div className="mb-6">
          <h2
            id="meta-platforms-heading"
            className="sanjog-display text-2xl font-bold text-[var(--sanjog-ink-primary)] sm:text-3xl"
          >
            {isBn ? 'মেটা প্ল্যাটফর্ম কেন্দ্র (৭টি পরিষেবা)' : 'Meta Ecosystem Directory (7 Platforms)'}
          </h2>
          <p className="sanjog-muted-text mt-1 text-base text-[var(--sanjog-ink-secondary)]">
            {isBn
              ? 'প্রতিটি প্ল্যাটফর্মের আসল ইন্টিগ্রেশন অবস্থা, সহজ বাংলা গাইড ও অফিসিয়াল রিসোর্স স্পষ্টভাবে দেখানো হয়েছে।'
              : 'Every platform clearly states whether it uses a live external handoff, Bengali learning resource, or optional official API setup.'}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {META_PLATFORMS.map((platform) => (
            <article
              key={platform.id}
              className="sanjog-card flex flex-col justify-between rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="sanjog-display text-2xl font-bold text-[var(--sanjog-ink-primary)]">
                      {isBn ? platform.nameBn : platform.nameEn}
                    </h3>
                    <p className="text-sm font-medium text-[var(--sanjog-ink-secondary)]">
                      {isBn ? platform.nameEn : platform.nameBn}
                    </p>
                  </div>
                  <span
                    className={`rounded-xl border px-3 py-1.5 text-sm font-bold ${statusStyle(platform.status)}`}
                  >
                    {isBn ? platform.statusLabelBn : platform.statusLabelEn}
                  </span>
                </div>

                <p className="mt-3 text-base leading-relaxed text-[var(--sanjog-ink-primary)]">
                  {isBn ? platform.descriptionBn : platform.descriptionEn}
                </p>

                <div className="mt-4 rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] p-4 text-sm text-[var(--sanjog-ink-secondary)]">
                  <p className="font-bold text-[var(--sanjog-ink-primary)]">
                    {isBn ? 'এখন যা কাজ করে:' : 'What works right now:'}
                  </p>
                  <p className="mt-1">
                    {isBn ? platform.whatWorksNowBn : platform.whatWorksNowEn}
                  </p>
                  {(platform.futureApiNoteBn || platform.futureApiNoteEn) && (
                    <p className="mt-2 flex items-start gap-1.5 text-xs text-[var(--sanjog-ink-secondary)]">
                      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{isBn ? platform.futureApiNoteBn : platform.futureApiNoteEn}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5 border-t border-[var(--sanjog-border)] pt-4">
                {platform.id === 'whatsapp' && (
                  <button
                    type="button"
                    onClick={() => onPrepareWhatsAppMessage(null)}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#166534] px-4 py-2 text-base font-bold text-white hover:bg-[#14532D]"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>{isBn ? 'বার্তা প্রস্তুত করুন' : 'Prepare Message'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onOpenLessonById(platform.relatedLessonId)}
                  className="sanjog-primary-btn inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[var(--sanjog-navy-900)] px-4 py-2 text-base font-bold text-[#FAF7F0]"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>{isBn ? 'বাংলা পাঠ পড়ুন' : 'Open Bengali Lesson'}</span>
                </button>

                <a
                  href={platform.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sanjog-secondary-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-4 py-2 text-base font-semibold text-[var(--sanjog-ink-primary)]"
                >
                  <span>{isBn ? platform.externalLabelBn : platform.externalLabelEn}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
