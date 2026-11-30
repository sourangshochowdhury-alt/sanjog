import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  PhoneCall,
  Share2,
  ShieldAlert,
  UserCheck,
  X,
} from 'lucide-react';
import type { LanguageMode, SharePayload, TrustedContact } from '../types/sanjog';
import { buildTelHref, buildWhatsAppUrl } from '../utils/externalHandoffs';

interface ShareHandoffModalProps {
  payload: SharePayload | null;
  language: LanguageMode;
  trustedContacts: TrustedContact[];
  onClose: () => void;
  onStatusAnnouncement?: (message: string) => void;
}

export function ShareHandoffModal({
  payload,
  language,
  trustedContacts,
  onClose,
  onStatusAnnouncement,
}: ShareHandoffModalProps) {
  const isBn = language === 'bn';
  const [messageText, setMessageText] = useState('');
  const [selectedContactId, setSelectedContactId] = useState<string>('');
  const [copiedState, setCopiedState] = useState<'none' | 'message' | 'link'>('none');
  const [shareNote, setShareNote] = useState<string | null>(null);

  useEffect(() => {
    if (!payload) return;
    setMessageText(isBn ? payload.defaultMessageBn : payload.defaultMessageEn);
    setSelectedContactId(payload.recipientContact?.id ?? '');
    setCopiedState('none');
    setShareNote(null);
  }, [payload, isBn]);

  useEffect(() => {
    if (!payload) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [payload, onClose]);

  const selectedContact = useMemo(
    () => trustedContacts.find((c) => c.id === selectedContactId) ?? null,
    [trustedContacts, selectedContactId],
  );

  if (!payload) return null;

  const isCallMode = payload.kind === 'call_handoff';
  const telHref = isCallMode && payload.callNumber ? buildTelHref(payload.callNumber) : null;
  const whatsappUrl = buildWhatsAppUrl(messageText, selectedContact?.e164Digits);
  const canUseNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async (text: string, type: 'message' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedState(type);
      const notice =
        type === 'link'
          ? isBn
            ? 'লিংক কপি হয়েছে। এখন যেকোনো অ্যাপে পেস্ট করতে পারেন।'
            : 'Link copied. You can paste it into any app.'
          : isBn
            ? 'বার্তা কপি হয়েছে। এখন যেকোনো অ্যাপে পেস্ট করতে পারেন।'
            : 'Message copied. You can paste it into any app.';
      setShareNote(notice);
      onStatusAnnouncement?.(notice);
    } catch {
      setShareNote(
        isBn
          ? 'কপি করা সম্ভব হয়নি। অনুগ্রহ করে লেখাটি সিলেক্ট করে কপি করুন।'
          : 'Could not copy automatically. Please select and copy the text manually.',
      );
    }
  };

  const handleNativeShare = async () => {
    if (!canUseNativeShare) return;
    try {
      await navigator.share({
        title: isBn ? payload.titleBn : payload.titleEn,
        text: messageText,
        ...(payload.shareUrl ? { url: payload.shareUrl } : {}),
      });
      setShareNote(
        isBn
          ? 'ডিভাইসের শেয়ার অপশন খোলা হয়েছে। প্রাপক বেছে পাঠানোর কাজটি আপনি নিজে সম্পন্ন করুন।'
          : 'Device share sheet opened. Please pick your recipient and confirm sending on your device.',
      );
    } catch {
      // User cancelled native share sheet — stay calm and keep modal open
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="handoff-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="sanjog-card max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6 text-[var(--sanjog-ink-primary)] shadow-2xl sm:rounded-3xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                isCallMode && payload.isEmergency
                  ? 'bg-[#FCE8E6] text-[#A6241C]'
                  : 'bg-[var(--sanjog-lavender-200)] text-[var(--sanjog-navy-900)]'
              }`}
            >
              {isCallMode ? (
                <PhoneCall className="h-6 w-6" aria-hidden="true" />
              ) : (
                <MessageCircle className="h-6 w-6" aria-hidden="true" />
              )}
            </div>
            <div>
              <p className="text-sm font-bold uppercase tracking-wide text-[var(--sanjog-lavender-600)]">
                {isCallMode
                  ? isBn
                    ? 'কল নিশ্চিতকরণ · ডিভাইস হ্যান্ডঅফ'
                    : 'Call Confirmation · Device Handoff'
                  : isBn
                    ? 'বাহ্যিক হ্যান্ডঅফ · পাঠানোর আগে যাচাই করুন'
                    : 'External Handoff · Review Before Sending'}
              </p>
              <h2 id="handoff-modal-title" className="mt-0.5 text-2xl font-bold">
                {isBn ? payload.titleBn : payload.titleEn}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isBn ? 'বন্ধ করুন' : 'Close dialog'}
            className="sanjog-secondary-btn inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {isCallMode ? (
          <div className="mt-6 space-y-5">
            <div className="rounded-2xl border-2 border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface-soft)] p-5 text-center">
              <p className="text-base font-medium text-[var(--sanjog-ink-secondary)]">
                {isBn ? 'ফোন নম্বর' : 'Phone Number'}
              </p>
              <p className="mt-1 text-4xl font-extrabold tracking-wider text-[var(--sanjog-ink-primary)]">
                {payload.callNumber}
              </p>
              <p className="mt-2 text-lg font-medium text-[var(--sanjog-ink-secondary)]">
                {isBn ? payload.callPurposeBn : payload.callPurposeEn}
              </p>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-[#E6C596] bg-[#FFF8EB] p-4 text-base text-[#4A2E05]">
              <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-[#B45309]" aria-hidden="true" />
              <p>
                {isBn
                  ? 'গুরুত্বপূর্ণ তথ্য: সংযোগ সরাসরি জরুরি পরিষেবা পাঠায় না বা নিজে থেকে কল করে না। নিচের বোতামে চাপলে আপনার ফোনের ডায়ালার খুলবে—সেখান থেকে আপনি নিজে কল নিশ্চিত করবেন।'
                  : 'Important: Sanjog does not dispatch emergency help or place calls automatically. Pressing Confirm opens your device dialer so you can place the call yourself.'}
              </p>
            </div>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="sanjog-secondary-btn min-h-[52px] rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-6 py-3 text-lg font-semibold text-[var(--sanjog-ink-primary)]"
              >
                {isBn ? 'বাতিল করুন' : 'Cancel'}
              </button>
              {telHref ? (
                <a
                  href={telHref}
                  onClick={() => {
                    onStatusAnnouncement?.(
                      isBn
                        ? `${payload.callNumber} নম্বরের জন্য ডায়ালার খোলা হয়েছে।`
                        : `Opened device dialer for ${payload.callNumber}.`,
                    );
                  }}
                  className="sanjog-primary-btn inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl bg-[#A6241C] px-6 py-3 text-lg font-bold text-white transition-colors hover:bg-[#8B1D16]"
                >
                  <PhoneCall className="h-5 w-5" aria-hidden="true" />
                  <span>
                    {isBn
                      ? `নিশ্চিত করুন — ${payload.callNumber}-এ কল খুলুন`
                      : `Confirm & Open Dialer (${payload.callNumber})`}
                  </span>
                </a>
              ) : (
                <p className="text-base font-semibold text-[#A6241C]">
                  {isBn ? 'ফোন নম্বরটি বৈধ নয়।' : 'Invalid phone number.'}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            {/* Recipient selection from Session-Only Trusted Circle */}
            <div>
              <label
                htmlFor="whatsapp-recipient-select"
                className="block text-base font-bold text-[var(--sanjog-ink-primary)]"
              >
                {isBn ? 'প্রাপক বেছে নিন (ঐচ্ছিক)' : 'Choose Recipient (Optional)'}
              </label>
              <select
                id="whatsapp-recipient-select"
                value={selectedContactId}
                onChange={(e) => setSelectedContactId(e.target.value)}
                className="mt-2 min-h-[52px] w-full rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface-soft)] px-4 py-3 text-lg text-[var(--sanjog-ink-primary)]"
              >
                <option value="">
                  {isBn
                    ? 'হোয়াটসঅ্যাপ খোলার পর আমি নিজে প্রাপক বেছে নেব'
                    : 'I will choose the recipient inside WhatsApp'}
                </option>
                {trustedContacts.map((contact) => (
                  <option key={contact.id} value={contact.id}>
                    {contact.name} ({isBn ? contact.relationBn : contact.relationEn}) — {contact.displayPhone}
                  </option>
                ))}
              </select>
              {selectedContact && (
                <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-[var(--sanjog-ink-secondary)]">
                  <UserCheck className="h-4 w-4 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
                  <span>
                    {isBn
                      ? `নির্বাচিত আপনজন: ${selectedContact.name} (${selectedContact.displayPhone})`
                      : `Selected Trusted Contact: ${selectedContact.name} (${selectedContact.displayPhone})`}
                  </span>
                </p>
              )}
            </div>

            {/* Editable Message Preview */}
            <div>
              <label
                htmlFor="whatsapp-message-editor"
                className="block text-base font-bold text-[var(--sanjog-ink-primary)]"
              >
                {isBn ? 'পাঠানোর বার্তা (আপনি চাইলে বদলাতে পারেন)' : 'Message to Send (Editable)'}
              </label>
              <textarea
                id="whatsapp-message-editor"
                rows={4}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface-soft)] p-4 text-lg leading-relaxed text-[var(--sanjog-ink-primary)]"
              />
            </div>

            {/* Honest Handoff Notice */}
            <div className="flex items-start gap-3 rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-ivory-100)] p-4 text-base text-[var(--sanjog-ink-secondary)]">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
              <p>
                {isBn
                  ? 'সংযোগ আপনার হয়ে নিজে থেকে মেসেজ পাঠায় না। নিচের বোতামে চাপলে হোয়াটসঅ্যাপ খুলবে—সেখানে প্রাপক যাচাই করে আপনি নিজে Send চাপবেন।'
                  : 'Sanjog never sends messages automatically. Pressing Open WhatsApp launches WhatsApp with this draft so you can verify the recipient and tap Send yourself.'}
              </p>
            </div>

            {shareNote && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-xl border border-[#B8D8C0] bg-[#ECF8EF] px-4 py-3 text-base font-semibold text-[#154C26]"
              >
                {shareNote}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  const note = isBn
                    ? 'হোয়াটসঅ্যাপ খোলা হয়েছে। সেখানে প্রাপক দেখে আপনি নিজে Send চাপুন।'
                    : 'WhatsApp link opened. Please verify the recipient and tap Send in WhatsApp.';
                  setShareNote(note);
                  onStatusAnnouncement?.(note);
                }}
                className="sanjog-primary-btn inline-flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#166534] px-6 py-3 text-lg font-bold text-white transition-colors hover:bg-[#14532D]"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                <span>
                  {selectedContact
                    ? isBn
                      ? `${selectedContact.name}-এর জন্য হোয়াটসঅ্যাপ খুলুন`
                      : `Open WhatsApp for ${selectedContact.name}`
                    : isBn
                      ? 'হোয়াটসঅ্যাপ খুলুন (বাহ্যিক হ্যান্ডঅফ)'
                      : 'Open WhatsApp (External Handoff)'}
                </span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {canUseNativeShare && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="sanjog-secondary-btn inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-4 py-2.5 text-base font-semibold text-[var(--sanjog-ink-primary)]"
                  >
                    <Share2 className="h-5 w-5" aria-hidden="true" />
                    <span>{isBn ? 'ফোনের শেয়ার অপশন' : 'Device Share Sheet'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleCopy(messageText, 'message')}
                  className="sanjog-secondary-btn inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-4 py-2.5 text-base font-semibold text-[var(--sanjog-ink-primary)]"
                >
                  {copiedState === 'message' ? (
                    <Check className="h-5 w-5 text-[#166534]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-5 w-5" aria-hidden="true" />
                  )}
                  <span>
                    {copiedState === 'message'
                      ? isBn
                        ? 'বার্তা কপি হয়েছে'
                        : 'Message Copied'
                      : isBn
                        ? 'বার্তা কপি করুন'
                        : 'Copy Message'}
                  </span>
                </button>

                {payload.shareUrl && (
                  <button
                    type="button"
                    onClick={() => handleCopy(payload.shareUrl ?? '', 'link')}
                    className="sanjog-secondary-btn inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-4 py-2.5 text-base font-semibold text-[var(--sanjog-ink-primary)]"
                  >
                    {copiedState === 'link' ? (
                      <Check className="h-5 w-5 text-[#166534]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-5 w-5" aria-hidden="true" />
                    )}
                    <span>
                      {copiedState === 'link'
                        ? isBn
                          ? 'লিংক কপি হয়েছে'
                          : 'Link Copied'
                        : isBn
                          ? 'লিংক কপি করুন'
                          : 'Copy Link'}
                    </span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="sanjog-secondary-btn mt-1 min-h-[48px] w-full rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] px-5 py-2.5 text-base font-semibold text-[var(--sanjog-ink-secondary)]"
              >
                {isBn ? 'বাতিল করুন' : 'Cancel'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
