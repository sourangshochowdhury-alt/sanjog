import type { MetaPlatformInfo } from '../types/sanjog';

export const META_PLATFORMS: MetaPlatformInfo[] = [
  {
    id: 'whatsapp',
    nameEn: 'WhatsApp',
    nameBn: 'হোয়াটসঅ্যাপ',
    status: 'available_handoff',
    statusLabelBn: 'উপলব্ধ — বাহ্যিক হ্যান্ডঅফ',
    statusLabelEn: 'Available — external handoff',
    descriptionBn:
      'সংযোগের ভিডিও, ডিজিটাল শিক্ষার পাঠ, প্রতারণা-সতর্কতা নির্দেশিকা এবং পরিবারের জন্য সাহায্যের বার্তা নিরাপদে প্রস্তুত করে হোয়াটসঅ্যাপে পাঠান।',
    descriptionEn:
      'Prepare Sanjog videos, learning lessons, scam-awareness guides, and trusted family help messages to share via WhatsApp.',
    whatWorksNowBn:
      'অফিশিয়াল wa.me লিংক, ডিভাইসের নেটিভ শেয়ার শিট এবং লিংক কপি করার সুবিধা। আপনি নিজে প্রাপক বেছে নিয়ে পাঠাবেন।',
    whatWorksNowEn:
      'Official wa.me deep link, device native share sheet where supported, and copy-link fallback. You always review and send manually.',
    externalUrl: 'https://www.whatsapp.com/',
    externalLabelBn: 'হোয়াটসঅ্যাপ ওয়েবসাইট',
    externalLabelEn: 'WhatsApp Website',
    relatedLessonId: 'scam-meta-whatsapp-ai',
    relatedCategoryId: 'scam_awareness',
  },
  {
    id: 'whatsapp_business',
    nameEn: 'WhatsApp Business',
    nameBn: 'হোয়াটসঅ্যাপ বিজনেস',
    status: 'not_connected_optional',
    statusLabelBn: 'সংযুক্ত নয় — ঐচ্ছিক (শেখার পাঠ উপলব্ধ)',
    statusLabelEn: 'Not connected — optional (learning available)',
    descriptionBn:
      'ছোট ব্যবসার জন্য প্রোফাইল, পণ্যের ক্যাটালগ, কুইক রিপ্লাই, লেবেল এবং ভুয়া অর্ডার চেনার সহজ বাংলা প্রশিক্ষণ।',
    descriptionEn:
      'Beginner-friendly training on business profiles, product catalogues, quick replies, labels, safe digital payments, and fake order detection.',
    whatWorksNowBn:
      'সম্পূর্ণ বাংলা শিক্ষার পাঠ এবং ক্লিক-টু-হোয়াটসঅ্যাপ লিংক তৈরির অনুশীলন এখনই ব্যবহার করা যাবে।',
    whatWorksNowEn:
      'Full Bengali learning course and Click-to-WhatsApp link guidance work immediately without any account connection.',
    futureApiNoteBn:
      'ভবিষ্যৎ WhatsApp Business Cloud API সংযোগের জন্য Meta Developer App, WhatsApp Business Account (WABA), নিবন্ধিত ব্যবসায়িক নম্বর, সার্ভার-সাইড অ্যাক্সেস টোকেন, ওয়েবকুক যাচাইকরণ, অনুমোদিত টেমপ্লেট এবং অপ্ট-আউট ব্যবস্থা প্রয়োজন। ফ্রন্টএন্ডে কখনো টোকেন রাখা হয় না।',
    futureApiNoteEn:
      'Future WhatsApp Business Cloud API requires a Meta Developer App, WhatsApp Business Account (WABA), registered phone number, secure backend token storage, webhook verification, approved templates, and opt-out compliance. Never active without server configuration.',
    requiredPermissions: ['whatsapp_business_messaging', 'whatsapp_business_management'],
    externalUrl: 'https://business.whatsapp.com/',
    externalLabelBn: 'হোয়াটসঅ্যাপ বিজনেস তথ্য',
    externalLabelEn: 'WhatsApp Business Official',
    relatedLessonId: 'meta-whatsapp-business-mastery',
    relatedCategoryId: 'whatsapp_business',
  },
  {
    id: 'facebook',
    nameEn: 'Facebook',
    nameBn: 'ফেসবুক',
    status: 'available_learning',
    statusLabelBn: 'উপলব্ধ — শিক্ষার উপকরণ',
    statusLabelEn: 'Available — learning resources',
    descriptionBn:
      'ফেসবুক ব্যবহার, গোপনীয়তা সেটিংস, গ্রুপ, ব্লক ও রিপোর্ট করা এবং ভুয়া প্রোফাইল বা চাকরির প্রতারণা থেকে বাঁচার সহজ বাংলা গাইড।',
    descriptionEn:
      'Structured Bengali guide covering privacy settings, groups, blocking/reporting, account recovery, and spotting fake profiles or job scams.',
    whatWorksNowBn:
      'সম্পূর্ণ ফেসবুক নিরাপত্তা ও ব্যবহারের পাঠ এবং অফিশিয়াল ফেসবুক হেল্প সেন্টারের নিরাপদ লিংক। ব্যক্তিগত ফিড বা মেসেজ কখনো পড়া হয় না।',
    whatWorksNowEn:
      'Complete Facebook literacy lessons and official Facebook Help Center links. Sanjog never reads personal feeds or private messages.',
    externalUrl: 'https://www.facebook.com/help/',
    externalLabelBn: 'অফিশিয়াল ফেসবুক হেল্প',
    externalLabelEn: 'Official Facebook Help',
    relatedLessonId: 'meta-facebook-mastery',
    relatedCategoryId: 'whatsapp_business',
  },
  {
    id: 'facebook_pages',
    nameEn: 'Facebook Pages',
    nameBn: 'ফেসবুক পেজ (ব্যবসা ও কমিউনিটি)',
    status: 'not_connected_optional',
    statusLabelBn: 'সংযুক্ত নয় — ঐচ্ছিক',
    statusLabelEn: 'Not connected — optional',
    descriptionBn:
      'ছোট ব্যবসা বা স্থানীয় কমিউনিটির জন্য ফেসবুক পেজ পরিচালনা, পোস্ট প্রস্তুত করা এবং নিরাপদ কমিউনিটি যোগাযোগের শিক্ষা।',
    descriptionEn:
      'Manage a small-business or community Facebook Page safely, prepare posts, and engage respectfully with followers.',
    whatWorksNowBn:
      'পেজ তৈরির বাংলা পাঠ এবং সরাসরি ফেসবুক পেজ খোলার বাহ্যিক লিংক উপলব্ধ আছে।',
    whatWorksNowEn:
      'Page setup lessons and a labelled external handoff to Facebook Pages are available now.',
    futureApiNoteBn:
      'ভবিষ্যতে ব্যবহারকারীর নিজস্ব অনুমোদিত পেজের জন্য Meta Graph API ও App Review অনুমোদনের মাধ্যমে ন্যূনতম অনুমতিসহ (pages_show_list, pages_read_engagement, pages_manage_posts) সংযোগ করা যাবে। ব্যক্তিগত প্রোফাইল ফিড বা মেসেজ এতে অন্তর্ভুক্ত নয়।',
    futureApiNoteEn:
      'Optional future integration uses Meta Graph API after explicit OAuth login and Meta App Review with minimum permissions (pages_show_list, pages_read_engagement, pages_manage_posts). Never accesses personal feeds or personal DMs.',
    requiredPermissions: ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts'],
    externalUrl: 'https://www.facebook.com/pages/create/',
    externalLabelBn: 'ফেসবুক পেজ খুলুন (বাহ্যিক)',
    externalLabelEn: 'Open Facebook Pages (External)',
    relatedLessonId: 'meta-facebook-mastery',
    relatedCategoryId: 'whatsapp_business',
  },
  {
    id: 'instagram',
    nameEn: 'Instagram',
    nameBn: 'ইনস্টাগ্রাম',
    status: 'available_learning',
    statusLabelBn: 'উপলব্ধ — শিক্ষার উপকরণ',
    statusLabelEn: 'Available — learning resources',
    descriptionBn:
      'ইনস্টাগ্রাম পোস্ট, স্টোরি, রিলস, প্রাইভেসি সেটিংস, ভুয়া গিভঅ্যাওয়ে ও ইনভেস্টমেন্ট প্রতারণা চেনার সহজ বাংলা কোর্স।',
    descriptionEn:
      'Beginner-friendly Bengali pathway for Posts, Stories, Reels, privacy settings, blocking/reporting, and avoiding fake giveaways or scams.',
    whatWorksNowBn:
      'ইনস্টাগ্রাম ব্যবহার ও ক্রিয়েটর শিক্ষার দুটি পূর্ণাঙ্গ পাঠ এবং Meta-এর অফিশিয়াল ক্রিয়েটর এডুকেশন হাবের লিংক।',
    whatWorksNowEn:
      'Two full lessons on everyday Instagram safety and Reels creation plus Meta’s official Creator Education Hub resource.',
    externalUrl: 'https://about.fb.com/news/2024/10/best-practices-education-hub-creators-instagram/',
    externalLabelBn: 'অফিশিয়াল Instagram শিক্ষা',
    externalLabelEn: 'Official Instagram Education',
    relatedLessonId: 'ig-everyday-safety',
    relatedCategoryId: 'instagram_mastery',
  },
  {
    id: 'instagram_professional',
    nameEn: 'Instagram Creator / Professional',
    nameBn: 'ইনস্টাগ্রাম ক্রিয়েটর ও প্রফেশনাল',
    status: 'setup_required',
    statusLabelBn: 'সেটআপ প্রয়োজন (শেখার পাঠ চালু আছে)',
    statusLabelEn: 'Setup required (learning works independently)',
    descriptionBn:
      'ইনস্টাগ্রাম বিজনেস ও ক্রিয়েটর অ্যাকাউন্ট, ইনসাইটস বোঝা, কপিরাইট সচেতনতা এবং দায়িত্বশীল কনটেন্ট পরিকল্পনা।',
    descriptionEn:
      'Professional account tools, Insights literacy, copyright awareness, and ethical content planning without income or reach promises.',
    whatWorksNowBn:
      'অ্যাকাউন্ট সংযোগ ছাড়াই সব ক্রিয়েটর পাঠ, কুইজ এবং অডিও রিড-অ্যালাউড সম্পূর্ণভাবে কাজ করে।',
    whatWorksNowEn:
      'All creator lessons, quizzes, and read-aloud tools work completely independently without connecting any Instagram account.',
    futureApiNoteBn:
      'ভবিষ্যতে শুধুমাত্র অনুমোদিত Instagram Business বা Creator অ্যাকাউন্টের জন্য Meta-র অফিশিয়াল Instagram API (Instagram Login সহ) ব্যবহার করা যাবে। সাধারণ ব্যক্তিগত অ্যাকাউন্টে অ্যাক্সেস বা পাসওয়ার্ড চাওয়া কখনোই করা হয় না।',
    futureApiNoteEn:
      'Future optional connection supports authorised Instagram Business and Creator accounts only via official Instagram API & Instagram Login. Never accesses personal consumer accounts, never scrapes, and never requests passwords.',
    requiredPermissions: ['instagram_business_basic', 'instagram_business_content_publish'],
    externalUrl: 'https://help.instagram.com/',
    externalLabelBn: 'অফিশিয়াল Instagram হেল্প',
    externalLabelEn: 'Official Instagram Help',
    relatedLessonId: 'ig-reels-creator',
    relatedCategoryId: 'instagram_mastery',
  },
  {
    id: 'messenger',
    nameEn: 'Messenger',
    nameBn: 'মেসেঞ্জার',
    status: 'available_handoff',
    statusLabelBn: 'উপলব্ধ — বাহ্যিক হ্যান্ডঅফ ও শিক্ষা',
    statusLabelEn: 'Available — external handoff & learning',
    descriptionBn:
      'মেসেঞ্জারে নিরাপদ বার্তা ও কল, মেসেজ রিকোয়েস্ট যাচাই, সন্দেহজনক ফাইল এড়ানো এবং ব্লক/রিপোর্ট করার সহজ নিয়ম।',
    descriptionEn:
      'Learn safe messaging, calls, message requests, blocking, reporting, and avoiding Messenger phishing links or suspicious attachments.',
    whatWorksNowBn:
      'মেসেঞ্জার নিরাপত্তা পাঠ এবং বাহ্যিক মেসেঞ্জার অ্যাপ/ওয়েব হ্যান্ডঅফ। ব্যক্তিগত ইনবক্সে কোনো অ্যাক্সেস নেই।',
    whatWorksNowEn:
      'Messenger safety lesson and external Messenger web handoff. Sanjog never claims access to your personal Messenger inbox.',
    futureApiNoteBn:
      'ভবিষ্যতে শুধুমাত্র অনুমোদিত ফেসবুক পেজের কাস্টমার মেসেজিংয়ের জন্য সার্ভার-সাইড পেজ অনুমতিসহ Messenger Platform সংযুক্ত করা যেতে পারে।',
    futureApiNoteEn:
      'Future Page-based Messenger integration applies strictly to authorised business Pages with server-side backend configuration.',
    requiredPermissions: ['pages_messaging'],
    externalUrl: 'https://www.messenger.com/',
    externalLabelBn: 'মেসেঞ্জার খুলুন (বাহ্যিক)',
    externalLabelEn: 'Open Messenger (External)',
    relatedLessonId: 'meta-messenger-safety',
    relatedCategoryId: 'whatsapp_business',
  },
];
