import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ExternalLink,
  Globe,
  HeartHandshake,
  Languages,
  MapPin,
  MessageCircle,
  Navigation,
  PhoneCall,
  Search,
  Share2,
  ShieldAlert,
  ShieldOff,
  Youtube,
} from 'lucide-react';
import type { LanguageMode, TrustedContact } from '../types/sanjog';
import {
  buildGoogleMapsUrl,
  buildGoogleSearchUrl,
  buildGoogleTranslateUrl,
  buildYouTubeSearchUrl,
} from '../utils/externalHandoffs';

interface HelpSafetyViewProps {
  language: LanguageMode;
  trustedContacts: TrustedContact[];
  onConfirmHelplineCall: (helpline: '1930' | '112') => void;
  onConfirmTrustedCall: (contact: TrustedContact) => void;
  onPrepareTrustedHelpMessage: (contact?: TrustedContact | null) => void;
  onShareScamGuide: () => void;
  onOpenScamLessons: () => void;
  onOpenMetaConnect: () => void;
}

const NEVER_SHARE_ITEMS = [
  { bn: 'OTP (ওয়ান টাইম পাসওয়ার্ড)', en: 'OTP (One-Time Password)' },
  { bn: 'UPI PIN বা ATM PIN', en: 'UPI PIN or ATM PIN' },
  { bn: 'কার্ডের CVV ও সম্পূর্ণ কার্ড নম্বর', en: 'Card CVV & full card details' },
  { bn: 'নেট-ব্যাংকিং বা অ্যাপের পাসওয়ার্ড', en: 'Banking or app passwords' },
  { bn: 'স্ক্রিন-শেয়ারিং / রিমোট অ্যাক্সেস কোড', en: 'Screen-sharing / remote-access codes' },
];

export function HelpSafetyView({
  language,
  trustedContacts,
  onConfirmHelplineCall,
  onConfirmTrustedCall,
  onPrepareTrustedHelpMessage,
  onShareScamGuide,
  onOpenScamLessons,
  onOpenMetaConnect,
}: HelpSafetyViewProps) {
  const isBn = language === 'bn';

  const [mapsPlace, setMapsPlace] = useState<'Hospital' | 'Pharmacy' | 'Bank' | 'Police Station'>(
    'Hospital',
  );
  const [mapsCity, setMapsCity] = useState('');
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [translateText, setTranslateText] = useState('');

  const handleRequestDeviceLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationNotice(
        isBn
          ? 'এই ব্রাউজারে লোকেশন পাওয়া যাচ্ছে না। অনুগ্রহ করে নিচে শহরের বা এলাকার নাম লিখুন।'
          : 'Device location is unavailable in this browser. Please type your city or area manually.',
      );
      return;
    }
    setLocationNotice(
      isBn
        ? 'আপনার অনুমতি পেলে বর্তমান স্থানাঙ্ক ব্যবহার করা হবে...'
        : 'Waiting for your browser location permission...',
    );
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(4);
        const lng = pos.coords.longitude.toFixed(4);
        setMapsCity(`${lat}, ${lng}`);
        setLocationNotice(
          isBn
            ? 'বর্তমান অবস্থান যোগ হয়েছে। এখন Google Maps খুলতে নিচের বোতামে চাপুন।'
            : 'Current coordinates added. Tap Open Google Maps below.',
        );
      },
      () => {
        setLocationNotice(
          isBn
            ? 'লোকেশন অনুমতি দেওয়া হয়নি—কোনো সমস্যা নেই, নিচে নিজের শহরের নাম (যেমন: Kolkata, Agartala, Silchar) লিখুন।'
            : 'Location permission declined—no problem, simply type your city or neighbourhood below.',
        );
      },
      { timeout: 8000 },
    );
  };

  return (
    <div className="space-y-10">
      {/* Urgent Calm Scam & Emergency Banner */}
      <section
        aria-labelledby="safety-hero-heading"
        className="rounded-3xl border-2 border-[#B42318]/40 bg-gradient-to-br from-[#2B1014] via-[#1B1224] to-[#0B1326] p-6 text-[#FAF7F0] shadow-xl sm:p-10"
      >
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-1 h-8 w-8 shrink-0 text-[#FCA5A5]" aria-hidden="true" />
          <div>
            <p className="text-base font-bold text-[#FCA5A5]">
              {isBn ? 'সাহায্য ও নিরাপত্তা হাব · Help & Safety' : 'Help & Safety Hub · সাহায্য ও নিরাপত্তা'}
            </p>
            <h1
              id="safety-hero-heading"
              className="sanjog-display mt-1 text-3xl font-bold leading-tight text-[#FAF7F0] sm:text-4xl"
            >
              {isBn
                ? 'আমি মনে করছি অনলাইন প্রতারণা হয়েছে — এখন কী করব?'
                : 'I Think I Have Been Scammed — What Should I Do Now?'}
            </h1>
            <p className="mt-3 max-w-3xl text-lg leading-relaxed text-[#F1EAE1]">
              {isBn
                ? 'শান্ত থাকুন। কোনো নতুন OTP, PIN বা টাকা পাঠাবেন না। ভারতে আর্থিক সাইবার প্রতারণা হলে যত দ্রুত সম্ভব সরকারি হেল্পলাইন ১৯৩০-এ ফোন করুন এবং cybercrime.gov.in-এ অভিযোগ জানান।'
                : 'Stay calm. Do not send any more money, OTPs, or PINs. For suspected financial cyber fraud in India, call 1930 as quickly as possible and report on cybercrime.gov.in.'}
            </p>
          </div>
        </div>

        {/* Verified Official Helplines */}
        <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-white/20 bg-white/10 p-5">
            <p className="text-sm font-bold text-[#FCA5A5]">
              {isBn ? 'ভারতীয় সাইবার আর্থিক প্রতারণা হেল্পলাইন' : 'India Cyber Financial Fraud Helpline'}
            </p>
            <p className="mt-1 text-4xl font-extrabold tracking-wider text-white">1930</p>
            <p className="mt-2 text-sm text-[#E6E0D3]">
              {isBn
                ? 'টাকা কেটে গেলে বা UPI/ব্যাংক প্রতারণা হলে দ্রুত জানান (গোল্ডেন আওয়ার)।'
                : 'Report quickly if money was debited via UPI, bank, or card fraud.'}
            </p>
            <button
              type="button"
              onClick={() => onConfirmHelplineCall('1930')}
              className="mt-4 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#D92D20] px-4 py-2.5 text-base font-bold text-white hover:bg-[#B42318]"
            >
              <PhoneCall className="h-5 w-5" aria-hidden="true" />
              <span>{isBn ? '১৯৩০ কল নিশ্চিত করুন' : 'Confirm Call to 1930'}</span>
            </button>
          </div>

          <div className="rounded-2xl border border-white/20 bg-white/10 p-5">
            <p className="text-sm font-bold text-[#FDE68A]">
              {isBn ? 'জাতীয় জরুরি সহায়তা (পুলিশ / অ্যাম্বুলেন্স)' : 'National Emergency Response (India)'}
            </p>
            <p className="mt-1 text-4xl font-extrabold tracking-wider text-white">112</p>
            <p className="mt-2 text-sm text-[#E6E0D3]">
              {isBn
                ? 'শারীরিক বিপদ, পুলিশ, আগুন বা জরুরি চিকিৎসার জন্য ভারতের অফিসিয়াল নম্বর।'
                : 'Official all-in-one emergency helpline for police, fire, or medical help in India.'}
            </p>
            <button
              type="button"
              onClick={() => onConfirmHelplineCall('112')}
              className="mt-4 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#B45309] px-4 py-2.5 text-base font-bold text-white hover:bg-[#92400E]"
            >
              <PhoneCall className="h-5 w-5" aria-hidden="true" />
              <span>{isBn ? '১১২ কল নিশ্চিত করুন' : 'Confirm Call to 112'}</span>
            </button>
          </div>

          <div className="rounded-2xl border border-white/20 bg-white/10 p-5">
            <p className="text-sm font-bold text-[#D6CCFA]">
              {isBn ? 'সরকারি সাইবার অপরাধ পোর্টাল' : 'Official Cyber Crime Portal'}
            </p>
            <p className="mt-1 text-2xl font-extrabold text-white">cybercrime.gov.in</p>
            <p className="mt-2 text-sm text-[#E6E0D3]">
              {isBn
                ? 'স্বরাষ্ট্র মন্ত্রক (MHA / I4C) পরিচালিত সরকারি অনলাইন অভিযোগ কেন্দ্র।'
                : 'Official portal by the Ministry of Home Affairs (MHA / I4C), Government of India.'}
            </p>
            <a
              href="https://cybercrime.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#FAF7F0] px-4 py-2.5 text-base font-bold text-[#0B1326] hover:bg-[#E6E0D3]"
            >
              <span>{isBn ? 'সরকারি পোর্টাল খুলুন' : 'Open Official Portal'}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Honest Safety Disclaimer */}
        <p className="mt-5 text-sm text-[#E6E0D3]">
          {isBn
            ? 'গুরুত্বপূর্ণ: সংযোগ সরাসরি কোনো কল করে না, জরুরি পরিষেবা পাঠায় না, পুলিশের অভিযোগ দায়ের করে না বা টাকা ফেরতের নিশ্চয়তা দেয় না। প্রতিটি কল কেবল আপনার স্পষ্ট নিশ্চিতকরণের পর আপনার ফোনের ডায়ালারে খোলে।'
            : 'Important: Sanjog does not dispatch emergency help, file cybercrime complaints on your behalf, or guarantee money recovery. Calls only open your device dialer after explicit confirmation.'}
        </p>
      </section>

      {/* 4 Calm Steps + Never Share Card */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="sanjog-card rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-6 w-6 text-[#B42318]" aria-hidden="true" />
            <h2 className="sanjog-display text-2xl font-bold text-[var(--sanjog-ink-primary)]">
              {isBn ? 'প্রতারণা হলে ৪টি জরুরি ধাপ' : '4 Immediate Steps If Scammed'}
            </h2>
          </div>
          <ol className="mt-4 space-y-3 text-lg text-[var(--sanjog-ink-primary)]">
            <li>
              <strong>{isBn ? '১. যোগাযোগ কাটুন:' : '1. Disconnect:'}</strong>{' '}
              {isBn
                ? 'সন্দেহজনক ফোন বা ভিডিও কল কেটে দিন; রিমোট অ্যাক্সেস অ্যাপ থাকলে আনইনস্টল করুন।'
                : 'Hang up immediately and uninstall any remote screen-sharing app.'}
            </li>
            <li>
              <strong>{isBn ? '২. ১৯৩০-এ জানান:' : '2. Call 1930 Quickly:'}</strong>{' '}
              {isBn
                ? 'টাকা কেটে গেলে দেরি না করে ১৯৩০ নম্বরে ফোন করুন এবং cybercrime.gov.in-এ অভিযোগ লিখুন।'
                : 'Report financial fraud swiftly on 1930 and file details at cybercrime.gov.in.'}
            </li>
            <li>
              <strong>{isBn ? '৩. ব্যাংক কার্ড/UPI বন্ধ করুন:' : '3. Freeze Bank Card / UPI:'}</strong>{' '}
              {isBn
                ? 'আপনার ব্যাংকের অফিসিয়াল অ্যাপ বা শাখায় যোগাযোগ করে কার্ড ও UPI সাময়িকভাবে ব্লক করুন।'
                : 'Use your official bank app or branch to freeze compromised cards or UPI.'}
            </li>
            <li>
              <strong>{isBn ? '৪. প্রমাণ রাখুন ও পরিবারকে জানান:' : '4. Keep Proof & Tell Family:'}</strong>{' '}
              {isBn
                ? 'লেনদেনের আইডি (UTR), স্ক্রিনশট ও ফোন নম্বর সংরক্ষণ করুন এবং পরিবারের আপনজনকে জানান।'
                : 'Save transaction IDs (UTR), screenshots, and phone numbers, and inform a trusted family member.'}
            </li>
          </ol>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onOpenScamLessons}
              className="sanjog-primary-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[var(--sanjog-navy-900)] px-5 py-2.5 text-base font-bold text-[#FAF7F0]"
            >
              <BookOpen className="h-5 w-5" aria-hidden="true" />
              <span>{isBn ? 'প্রতারণা সচেতনতা পাঠ পড়ুন' : 'Read Scam Awareness Lessons'}</span>
            </button>
            <button
              type="button"
              onClick={onShareScamGuide}
              className="sanjog-secondary-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#166534]/40 bg-[#ECF8EF] px-5 py-2.5 text-base font-bold text-[#154C26]"
            >
              <Share2 className="h-5 w-5" aria-hidden="true" />
              <span>{isBn ? 'পরিবারকে সতর্কতা গাইড পাঠান' : 'Share Safety Guide via WhatsApp'}</span>
            </button>
          </div>
        </section>

        <section className="sanjog-card rounded-3xl border border-[#F2B8B5] bg-[#FEF3F2]/60 p-6">
          <div className="flex items-center gap-2.5">
            <ShieldOff className="h-6 w-6 text-[#B42318]" aria-hidden="true" />
            <h2 className="sanjog-display text-2xl font-bold text-[#7A271A]">
              {isBn ? 'কখনো কাউকে দেবেন না' : 'Never Share With Anyone'}
            </h2>
          </div>
          <p className="mt-2 text-base text-[#7A271A]">
            {isBn
              ? 'সংযোগ বা কোনো আসল ব্যাংক, পুলিশ বা সরকারি দপ্তর কখনো ফোনে বা চ্যাটে এগুলি চায় না:'
              : 'Neither Sanjog nor any real bank, police, or government office will ever ask you for:'}
          </p>
          <ul className="mt-4 space-y-2.5 text-lg font-semibold text-[#7A271A]">
            {NEVER_SHARE_ITEMS.map((item) => (
              <li
                key={item.en}
                className="rounded-xl border border-[#F2B8B5] bg-white/80 px-4 py-2.5"
              >
                ✕ {isBn ? item.bn : item.en}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Trusted Circle Quick Handoff */}
      <section className="sanjog-card rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <HeartHandshake className="h-7 w-7 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
            <div>
              <h2 className="sanjog-display text-2xl font-bold text-[var(--sanjog-ink-primary)]">
                {isBn ? 'পরিবার বা আপনজনের সাহায্য নিন' : 'Reach Your Trusted Circle'}
              </h2>
              <p className="sanjog-muted-text text-base text-[var(--sanjog-ink-secondary)]">
                {isBn
                  ? 'সন্দেহজনক কল বা মেসেজ এলে আগে পরিবারের নির্ভরযোগ্য কাউকে জিজ্ঞাসা করুন।'
                  : 'Whenever a call or link feels suspicious, check with a trusted family member first.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenMetaConnect}
            className="sanjog-secondary-btn min-h-[46px] rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface-soft)] px-4 py-2 text-base font-bold text-[var(--sanjog-ink-primary)]"
          >
            {isBn ? 'আপনজন পরিচালনা করুন' : 'Manage Trusted Circle'}
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          {trustedContacts.length > 0 ? (
            trustedContacts.map((contact) => (
              <div
                key={contact.id}
                className="flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] px-4 py-3"
              >
                <div>
                  <p className="font-bold text-[var(--sanjog-ink-primary)]">{contact.name}</p>
                  <p className="text-sm text-[var(--sanjog-ink-secondary)]">{contact.displayPhone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onPrepareTrustedHelpMessage(contact)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#166534] px-3.5 py-2 text-sm font-bold text-white"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{isBn ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onConfirmTrustedCall(contact)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--sanjog-navy-900)] px-3.5 py-2 text-sm font-bold text-white"
                >
                  <PhoneCall className="h-4 w-4" aria-hidden="true" />
                  <span>{isBn ? 'কল' : 'Call'}</span>
                </button>
              </div>
            ))
          ) : (
            <button
              type="button"
              onClick={() => onPrepareTrustedHelpMessage(null)}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#166534] px-5 py-2.5 text-base font-bold text-white hover:bg-[#14532D]"
            >
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              <span>{isBn ? 'পরিবারের জন্য সাহায্যের মেসেজ তৈরি করুন' : 'Prepare Help Message for Family'}</span>
            </button>
          )}
        </div>
      </section>

      {/* Google Services & YouTube Practical Handoffs */}
      <section
        aria-labelledby="google-handoffs-heading"
        className="sanjog-card rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6 sm:p-8"
      >
        <div className="mb-6">
          <h2
            id="google-handoffs-heading"
            className="sanjog-display text-2xl font-bold text-[var(--sanjog-ink-primary)] sm:text-3xl"
          >
            {isBn
              ? 'প্রয়োজনীয় বাহ্যিক পরিষেবা হ্যান্ডঅফ (Google ও YouTube)'
              : 'Practical External Service Handoffs (Google & YouTube)'}
          </h2>
          <p className="sanjog-muted-text mt-1 text-base text-[var(--sanjog-ink-secondary)]">
            {isBn
              ? 'এগুলি স্পষ্টভাবে চিহ্নিত বাহ্যিক লিংক—সংযোগ আপনার Google অ্যাকাউন্টে ঢোকে না এবং খোলার সময় বা দূরত্ব নিজে যাচাই করার দাবি করে না।'
              : 'Clearly labelled external handoffs—Sanjog never asks for Google account access or claims verified opening hours or distances.'}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Google Maps Nearby Services */}
          <div className="rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] p-5">
            <div className="flex items-center gap-2">
              <MapPin className="h-6 w-6 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
              <h3 className="text-xl font-bold text-[var(--sanjog-ink-primary)]">
                {isBn ? 'কাছাকাছি পরিষেবা (Google Maps)' : 'Nearby Services (Google Maps)'}
              </h3>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(
                [
                  { id: 'Hospital', bn: 'হাসপাতাল', en: 'Hospital' },
                  { id: 'Pharmacy', bn: 'ওষুধের দোকান', en: 'Pharmacy' },
                  { id: 'Bank', bn: 'ব্যাংক', en: 'Bank' },
                  { id: 'Police Station', bn: 'থানা', en: 'Police' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={mapsPlace === item.id}
                  onClick={() => setMapsPlace(item.id)}
                  className={`min-h-[40px] rounded-lg px-3 py-1.5 text-sm font-bold ${
                    mapsPlace === item.id
                      ? 'bg-[var(--sanjog-navy-900)] text-white'
                      : 'border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] text-[var(--sanjog-ink-primary)]'
                  }`}
                >
                  {isBn ? item.bn : item.en}
                </button>
              ))}
            </div>

            <label htmlFor="maps-city-input" className="mt-3 block text-sm font-semibold">
              {isBn ? 'এলাকা বা শহরের নাম লিখুন (ঐচ্ছিক)' : 'Type city or area (optional)'}
            </label>
            <input
              id="maps-city-input"
              type="text"
              value={mapsCity}
              onChange={(e) => setMapsCity(e.target.value)}
              placeholder={isBn ? 'যেমন: Kolkata, Howrah, Agartala' : 'e.g., Kolkata, Howrah, Agartala'}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-3 py-2 text-base"
            />

            <button
              type="button"
              onClick={handleRequestDeviceLocation}
              className="mt-2 inline-flex min-h-[40px] items-center gap-1.5 text-sm font-bold text-[var(--sanjog-lavender-600)] hover:underline"
            >
              <Navigation className="h-4 w-4" aria-hidden="true" />
              <span>{isBn ? 'অনুমতি দিয়ে বর্তমান লোকেশন নিন' : 'Ask permission for my location'}</span>
            </button>
            {locationNotice && (
              <p className="mt-1 text-xs text-[var(--sanjog-ink-secondary)]">{locationNotice}</p>
            )}

            <a
              href={buildGoogleMapsUrl(mapsPlace, mapsCity)}
              target="_blank"
              rel="noopener noreferrer"
              className="sanjog-primary-btn mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--sanjog-navy-900)] px-4 py-2 text-base font-bold text-[#FAF7F0]"
            >
              <span>{isBn ? 'Google Maps খুলুন' : 'Open Google Maps'}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          {/* Google Search & YouTube Handoff */}
          <div className="rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] p-5">
            <div className="flex items-center gap-2">
              <Globe className="h-6 w-6 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
              <h3 className="text-xl font-bold text-[var(--sanjog-ink-primary)]">
                {isBn ? 'Google ও YouTube অনুসন্ধান' : 'Google & YouTube Search'}
              </h3>
            </div>
            <label htmlFor="ext-search-input" className="mt-3 block text-sm font-semibold">
              {isBn ? 'কী খুঁজতে চান লিখুন' : 'What would you like to search?'}
            </label>
            <input
              id="ext-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isBn ? 'যেমন: রবীন্দ্রসঙ্গীত বা RBI safety' : 'e.g., Rabindra Sangeet or RBI safety'}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-3 py-2 text-base"
            />
            <div className="mt-4 flex flex-col gap-2.5">
              <a
                href={buildGoogleSearchUrl(searchQuery)}
                target="_blank"
                rel="noopener noreferrer"
                className="sanjog-secondary-btn inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-4 py-2 text-base font-bold text-[var(--sanjog-ink-primary)]"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>{isBn ? 'Google-এ খুঁজুন (বাহ্যিক)' : 'Search Google (External)'}</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={buildYouTubeSearchUrl(searchQuery)}
                target="_blank"
                rel="noopener noreferrer"
                className="sanjog-secondary-btn inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-4 py-2 text-base font-bold text-[var(--sanjog-ink-primary)]"
              >
                <Youtube className="h-4 w-4 text-[#B42318]" aria-hidden="true" />
                <span>{isBn ? 'YouTube-এ খুঁজুন (বাহ্যিক)' : 'Search YouTube (External)'}</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Google Translate Handoff */}
          <div className="rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] p-5">
            <div className="flex items-center gap-2">
              <Languages className="h-6 w-6 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
              <h3 className="text-xl font-bold text-[var(--sanjog-ink-primary)]">
                {isBn ? 'সহজ অনুবাদ (Google Translate)' : 'Easy Translation (Google Translate)'}
              </h3>
            </div>
            <label htmlFor="translate-input" className="mt-3 block text-sm font-semibold">
              {isBn ? 'অজানা ইংরেজি বা বাংলা লেখা পেস্ট করুন' : 'Paste English or Bengali text to translate'}
            </label>
            <textarea
              id="translate-input"
              rows={3}
              value={translateText}
              onChange={(e) => setTranslateText(e.target.value)}
              placeholder={
                isBn
                  ? 'সতর্কতা: OTP, পাসওয়ার্ড বা ব্যক্তিগত তথ্য লিখবেন না।'
                  : 'Note: Never paste OTPs, passwords, or private banking info.'
              }
              className="mt-1 w-full rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] p-3 text-base"
            />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <a
                href={buildGoogleTranslateUrl(translateText, 'bn')}
                target="_blank"
                rel="noopener noreferrer"
                className="sanjog-primary-btn inline-flex min-h-[46px] items-center justify-center gap-1 rounded-xl bg-[var(--sanjog-navy-900)] px-3 py-2 text-sm font-bold text-[#FAF7F0]"
              >
                <span>{isBn ? 'বাংলায় অনুবাদ' : 'To Bengali'}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href={buildGoogleTranslateUrl(translateText, 'en')}
                target="_blank"
                rel="noopener noreferrer"
                className="sanjog-secondary-btn inline-flex min-h-[46px] items-center justify-center gap-1 rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-3 py-2 text-sm font-bold text-[var(--sanjog-ink-primary)]"
              >
                <span>{isBn ? 'ইংরেজিতে অনুবাদ' : 'To English'}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
