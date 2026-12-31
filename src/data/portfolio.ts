import projectAirlinkImg from '../assets/images/opt/project_airlink.webp';
import projectWordverseImg from '../assets/images/opt/project_wordverse.webp';
import projectTsoroImg from '../assets/images/opt/project_tsoro.webp';
import projectOriaImg from '../assets/images/opt/project_oria.webp';
import projectCampusImg from '../assets/images/opt/project_campus.webp';
import projectPayyigiImg from '../assets/images/opt/project_payyigi.webp';
import projectNeriaImg from '../assets/images/opt/project_neria.webp';
import siteMitchellImg from '../assets/images/opt/site_mitchell.webp';
import siteGlobedkImg from '../assets/images/opt/site_globedk.webp';
import siteWelfaretrustImg from '../assets/images/opt/site_welfaretrust.webp';
import siteAppixiaImg from '../assets/images/opt/site_appixia.webp';
import siteWilshotelImg from '../assets/images/opt/site_wilshotel.webp';

export type ProjectCategory = 'All' | 'Apps' | 'Games' | 'AI' | 'Web';

export type PlatformId =
  | 'android'
  | 'linux'
  | 'windows'
  | 'wearos'
  | 'playstore'
  | 'desktop'
  | 'web';

export interface ProjectReleaseAsset {
  name: string;
  size: number;
  download_count?: number;
  browser_download_url: string;
}

export interface ProjectReleaseFallback {
  tag_name: string;
  name: string;
  html_url: string;
  published_at?: string;
  prerelease?: boolean;
  source?: 'release' | 'tag';
  assets: ProjectReleaseAsset[];
}

export interface ProjectItem {
  id: string;
  name: string;
  subtitle: string;
  group: 'product' | 'platform';
  categoryLabel: string;
  category: Exclude<ProjectCategory, 'All'>;
  status: string;
  version?: string;
  platforms: PlatformId[];
  year: string;
  role?: string;
  domain?: string;
  accentHex: string;
  gradientClass: string;
  iconKey:
    | 'wifi'
    | 'puzzle'
    | 'grid'
    | 'book'
    | 'cart'
    | 'wallet'
    | 'lotus'
    | 'school'
    | 'graduation'
    | 'heart'
    | 'code'
    | 'hotel';
  featured: boolean;
  summary: string;
  clientGoal?: string;
  solution?: string;
  outcome?: string;
  deliverables?: string[];
  highlights: string[];
  stack: string[];
  repoUrl?: string;
  repoLabel?: string;
  repoPrivate?: boolean;
  githubRepo?: string;
  playStoreUrl?: string;
  latestRelease?: ProjectReleaseFallback;
  liveUrl?: string;
  liveLabel?: string;
  note?: string;
  mockupTheme:
    | 'airlink'
    | 'wordverse'
    | 'tsoro'
    | 'oria'
    | 'campus'
    | 'payyigi'
    | 'neria'
    | 'web';
  coverImage?: string;
}

export interface TechItem {
  name: string;
  short: string;
  color: string;
  group: 'Core' | 'More';
  experience: string;
  usage: string;
}

export interface TimelineMilestone {
  year: string;
  role: string;
  org: string;
  location: string;
  headline: string;
  description: string;
  deliverables: string[];
  highlightMetric: string;
}

export const CONTACT_WHATSAPP_DISPLAY = '+263 78 622 3289';
export const CONTACT_WHATSAPP_E164 = '+263786223289';
export const CONTACT_WHATSAPP_URL =
  'https://wa.me/263786223289?text=Hi%20Praise%2C%20I%20found%20your%20portfolio%20and%20would%20like%20to%20discuss%20a%20project.';

export type SocialPlatform = 'whatsapp' | 'linkedin' | 'github' | 'x' | 'instagram' | 'facebook';

export interface SocialLink {
  id: SocialPlatform;
  label: string;
  handle: string;
  url: string;
  hoverClass: string;
}

export const SOCIAL_LINKS: SocialLink[] = [
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    handle: CONTACT_WHATSAPP_DISPLAY,
    url: CONTACT_WHATSAPP_URL,
    hoverClass: 'hover:text-[#16A34A] dark:hover:text-[#4ADE80] hover:border-emerald-400/50',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    handle: 'in/praisemasunga',
    url: 'https://www.linkedin.com/in/praisemasunga/',
    hoverClass: 'hover:text-[#0A66C2] dark:hover:text-[#60A5FA] hover:border-[#0A66C2]/45',
  },
  {
    id: 'github',
    label: 'GitHub',
    handle: '@PraiseTechzw',
    url: 'https://github.com/PraiseTechzw',
    hoverClass: 'hover:text-[#6D28D9] dark:hover:text-white hover:border-violet-400/45',
  },
  {
    id: 'x',
    label: 'X (Twitter)',
    handle: '@praisetech_zw',
    url: 'https://x.com/praisetech_zw',
    hoverClass: 'hover:text-[#110D2B] dark:hover:text-white hover:border-white/35',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    handle: '@praisetechzw',
    url: 'https://www.instagram.com/praisetechzw',
    hoverClass: 'hover:text-[#E1306C] dark:hover:text-[#F472B6] hover:border-pink-400/45',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    handle: 'PraiseTechzw',
    url: 'https://www.facebook.com/PraiseTechzw',
    hoverClass: 'hover:text-[#1877F2] dark:hover:text-[#60A5FA] hover:border-blue-400/45',
  },
];

export interface ResearchNote {
  id: string;
  title: string;
  topic: string;
  date: string;
  readTime: string;
  excerpt: string;
  body: string[];
}

export const PROJECTS: ProjectItem[] = [
  // ───────────────────────────────────────────────────────────────
  // 1. Featured Products (7)
  // ───────────────────────────────────────────────────────────────
  {
    id: 'airlink',
    name: 'AirLink',
    subtitle: 'Encrypted P2P File Sharing',
    group: 'product',
    categoryLabel: 'Desktop & mobile software',
    category: 'Apps',
    status: 'Release',
    version: 'v1.0.0',
    platforms: ['android', 'linux', 'windows'],
    year: '2026',
    accentHex: '#0EA5E9',
    gradientClass: 'from-[#0A1D33] via-[#103252] to-[#081526]',
    iconKey: 'wifi',
    featured: true,
    summary:
      'Offline, encrypted peer-to-peer file and folder sharing between Android, Linux and Windows.',
    highlights: [
      'Wi-Fi Direct, local Wi-Fi, Bluetooth and BLE discovery.',
      'ECDH P-256, HKDF-SHA256 and AES-256-GCM encryption.',
      'SHA-256 file integrity verification.',
      'Android APK sharing and QR-based installation.',
      'Linux desktop GUI and Windows companion.',
    ],
    stack: ['Kotlin', 'Android', 'Kotlin/JVM', 'Cryptography', 'Networking'],
    repoUrl: 'https://github.com/PraiseTechzw/airlink',
    repoLabel: 'GitHub – AirLink',
    githubRepo: 'PraiseTechzw/airlink',
    latestRelease: {
      tag_name: 'v1.0.0',
      name: 'AirLink 1.0.0 — Offline Encrypted Sharing + Linux .deb',
      html_url: 'https://github.com/PraiseTechzw/airlink/releases/tag/v1.0.0',
      assets: [
        {
          name: 'airlink-android-1.0.0.apk',
          size: 25191977,
          download_count: 10,
          browser_download_url:
            'https://github.com/PraiseTechzw/airlink/releases/download/v1.0.0/airlink-android-1.0.0.apk',
        },
        {
          name: 'airlink-desktop_1.0.0_all.deb',
          size: 4271906,
          download_count: 9,
          browser_download_url:
            'https://github.com/PraiseTechzw/airlink/releases/download/v1.0.0/airlink-desktop_1.0.0_all.deb',
        },
        {
          name: 'airlink-desktop.jar',
          size: 4876827,
          download_count: 1,
          browser_download_url:
            'https://github.com/PraiseTechzw/airlink/releases/download/v1.0.0/airlink-desktop.jar',
        },
        {
          name: 'AirLink.bat',
          size: 590,
          download_count: 1,
          browser_download_url:
            'https://github.com/PraiseTechzw/airlink/releases/download/v1.0.0/AirLink.bat',
        },
        {
          name: 'install-linux-mint.sh',
          size: 663,
          download_count: 0,
          browser_download_url:
            'https://github.com/PraiseTechzw/airlink/releases/download/v1.0.0/install-linux-mint.sh',
        },
        {
          name: 'allow-firewall.ps1',
          size: 1047,
          download_count: 1,
          browser_download_url:
            'https://github.com/PraiseTechzw/airlink/releases/download/v1.0.0/allow-firewall.ps1',
        },
        {
          name: 'build-windows.ps1',
          size: 1280,
          download_count: 0,
          browser_download_url:
            'https://github.com/PraiseTechzw/airlink/releases/download/v1.0.0/build-windows.ps1',
        },
      ],
    },
    mockupTheme: 'airlink',
    coverImage: projectAirlinkImg,
  },
  {
    id: 'wordverse',
    name: 'WordVerse',
    subtitle: '90 Word Games · 900 Stages',
    group: 'product',
    categoryLabel: 'Android gaming & education',
    category: 'Games',
    status: 'Release',
    version: 'v1.4.0',
    platforms: ['android'],
    year: '2026',
    accentHex: '#A855F7',
    gradientClass: 'from-[#1E1047] via-[#3A177C] to-[#170B36]',
    iconKey: 'puzzle',
    featured: true,
    summary:
      'A word-game collection bringing together 90 games, eight themed collections and 900 progressive stages.',
    highlights: [
      '2,700 difficulty-based challenges across eight themed collections.',
      'Offline gameplay with Room persistence.',
      'Google sign-in and Firebase cloud synchronisation.',
      'AI hints and AI Word Master.',
      '3D collectible stickers, achievements and daily quests.',
      'Animated celebrations and global leaderboard.',
    ],
    stack: ['Kotlin', 'Jetpack Compose', 'Material 3', 'Room', 'Firebase', 'Firebase AI Logic'],
    repoUrl: 'https://github.com/PraiseTechzw/Word-Verse',
    repoLabel: 'GitHub – WordVerse',
    githubRepo: 'PraiseTechzw/Word-Verse',
    latestRelease: {
      tag_name: 'v1.4.0-build.7',
      name: 'WordVerse v1.4.0-build.7',
      html_url: 'https://github.com/PraiseTechzw/Word-Verse/releases/tag/v1.4.0-build.7',
      prerelease: true,
      assets: [
        {
          name: 'WordVerse-v1.4.0-build.7-debug.apk',
          size: 52949463,
          browser_download_url:
            'https://github.com/PraiseTechzw/Word-Verse/releases/download/v1.4.0-build.7/WordVerse-v1.4.0-build.7-debug.apk',
        },
        {
          name: 'SHA256SUMS.txt',
          size: 101,
          browser_download_url:
            'https://github.com/PraiseTechzw/Word-Verse/releases/download/v1.4.0-build.7/SHA256SUMS.txt',
        },
      ],
    },
    mockupTheme: 'wordverse',
    coverImage: projectWordverseImg,
  },
  {
    id: 'tsoro',
    name: 'Tsoro',
    subtitle: 'Traditional Strategy Board Games',
    group: 'product',
    categoryLabel: 'Gaming & cultural technology',
    category: 'Games',
    status: 'Release',
    version: 'v1.0.10',
    platforms: ['android'],
    year: '2026',
    accentHex: '#06B6D4',
    gradientClass: 'from-[#0C2137] via-[#153654] to-[#081726]',
    iconKey: 'grid',
    featured: true,
    summary:
      'A digital collection of four traditional Southern African board games built with offline-first play and online multiplayer.',
    highlights: [
      'Includes Tsoro 4-Row, Draft 8×8, Tsoro Yematatu and Tsoro Yemutwelve.',
      'AI opponents using search algorithms.',
      'Online multiplayer, leaderboards and match rooms.',
      'Offline-first play and tactile animations.',
    ],
    stack: ['Kotlin', 'Jetpack Compose', 'Firebase', 'Cloud Functions'],
    repoUrl: 'https://github.com/PraiseTechzw/tsoro',
    repoLabel: 'GitHub – Tsoro',
    githubRepo: 'PraiseTechzw/tsoro',
    latestRelease: {
      tag_name: 'v1.0.10',
      name: 'Tsoro v1.0.10',
      html_url: 'https://github.com/PraiseTechzw/tsoro/releases/tag/v1.0.10',
      assets: [
        {
          name: 'tsoro-v1.0.10-debug-signed.apk',
          size: 40842330,
          download_count: 1,
          browser_download_url:
            'https://github.com/PraiseTechzw/tsoro/releases/download/v1.0.10/tsoro-v1.0.10-debug-signed.apk',
        },
        {
          name: 'SHA256SUMS.txt',
          size: 178,
          download_count: 2,
          browser_download_url:
            'https://github.com/PraiseTechzw/tsoro/releases/download/v1.0.10/SHA256SUMS.txt',
        },
        {
          name: 'BUILD_INFO.txt',
          size: 127,
          download_count: 1,
          browser_download_url:
            'https://github.com/PraiseTechzw/tsoro/releases/download/v1.0.10/BUILD_INFO.txt',
        },
      ],
    },
    mockupTheme: 'tsoro',
    coverImage: projectTsoroImg,
  },
  {
    id: 'oria',
    name: 'ORIA',
    subtitle: 'Offline Bible Sanctuary',
    group: 'product',
    categoryLabel: 'Faith technology & AI',
    category: 'AI',
    status: 'Active',
    platforms: ['android', 'wearos'],
    year: '2026',
    accentHex: '#10B981',
    gradientClass: 'from-[#082622] via-[#104038] to-[#061A17]',
    iconKey: 'book',
    featured: true,
    summary:
      'An offline-first Bible reading, study and devotional application supporting phones, tablets and Wear OS.',
    highlights: [
      'Local Scripture library with full-text search and multiple translations.',
      'Audio Bible and synchronised word highlighting.',
      'Reading plans, bookmarks and study notes.',
      'AI Study Companion, quizzes and sermon studio.',
      'Encrypted prayer journals and optional cloud synchronisation.',
      'Adaptive phone, tablet and Wear OS support.',
    ],
    stack: ['Kotlin', 'Jetpack Compose', 'Room', 'Firebase AI Logic', 'Android Keystore'],
    repoUrl: 'https://github.com/PraiseTechzw/Oria',
    repoLabel: 'GitHub – Oria',
    githubRepo: 'PraiseTechzw/Oria',
    mockupTheme: 'oria',
    coverImage: projectOriaImg,
  },
  {
    id: 'campus-market',
    name: 'Campus Market',
    subtitle: 'Student Marketplace Platform',
    group: 'product',
    categoryLabel: 'E-commerce & education technology',
    category: 'Apps',
    status: 'Live',
    platforms: ['android', 'playstore', 'web'],
    year: '2025',
    role: 'Founder and CEO',
    domain: 'campusmarket.co.zw',
    accentHex: '#F97316',
    gradientClass: 'from-[#5F2207] via-[#853109] to-[#3B1505]',
    iconKey: 'cart',
    featured: true,
    summary:
      'A student-focused digital marketplace connecting university communities in Zimbabwe.',
    highlights: [
      'Buy and sell products alongside a student services marketplace.',
      'Vendor discovery and listings with institution-specific browsing.',
      'Student profiles and direct communication.',
      'Marketplace and business management direction.',
    ],
    stack: ['Flutter', 'Firebase'],
    repoUrl: 'https://github.com/PraiseTechzw/CampusMarket',
    repoLabel: 'GitHub – Campus Market',
    githubRepo: 'PraiseTechzw/CampusMarket',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=co.zw.campusmarket.mobile',
    liveUrl: 'https://campusmarket.co.zw',
    liveLabel: 'Visit campusmarket.co.zw',
    note: 'Founder and CEO role documented on the company leadership page. Also published on Google Play.',
    mockupTheme: 'campus',
    coverImage: projectCampusImg,
  },
  {
    id: 'payyigi',
    name: 'PayYigi',
    subtitle: 'Crypto-to-Naira Off-Ramp',
    group: 'product',
    categoryLabel: 'Fintech',
    category: 'Apps',
    status: 'Google Play',
    version: '1.0.0',
    platforms: ['android', 'playstore'],
    year: '2026',
    role: 'Developer: Praise Masunga',
    accentHex: '#10B981',
    gradientClass: 'from-[#0E1E2B] via-[#173140] to-[#0A151F]',
    iconKey: 'wallet',
    featured: true,
    summary:
      'An Android cryptocurrency-to-Naira off-ramp application for Bitcoin, USDT and Solana.',
    highlights: [
      'Supports Bitcoin, USDT and Solana.',
      'Deposit-based crypto conversion with Naira bank payout workflow.',
      'OTP verification and transaction PINs.',
      'Rate transparency and transaction processing.',
    ],
    stack: ['Android', 'Backend', 'Blockchain', 'Payments'],
    playStoreUrl: 'https://play.google.com/store/apps/details?id=com.payyigi.app',
    note: 'Live on Google Play (com.payyigi.app).',
    mockupTheme: 'payyigi',
    coverImage: projectPayyigiImg,
  },
  {
    id: 'neria-ai',
    name: 'NeriaAI',
    subtitle: 'AI Wellness Companion',
    group: 'product',
    categoryLabel: 'AI & wellness technology',
    category: 'AI',
    status: 'Google Play',
    platforms: ['android', 'playstore'],
    year: '2026',
    accentHex: '#C084FC',
    gradientClass: 'from-[#2A0E57] via-[#461A8A] to-[#1D0A3E]',
    iconKey: 'lotus',
    featured: true,
    summary:
      'An AI companion designed to provide supportive conversations and guided wellness activities.',
    highlights: [
      'Guided breathing and grounding exercises.',
      'Calming scripts and coping exercises.',
      'Personalised suggestions.',
      'Campus-oriented support resources and local university support information.',
    ],
    stack: ['Android', 'AI Integration'],
    playStoreUrl: 'https://play.google.com/store/apps/details?id=com.neriaai.mobile',
    note: 'Live on Google Play (com.neriaai.mobile).',
    mockupTheme: 'neria',
    coverImage: projectNeriaImg,
  },

  // ───────────────────────────────────────────────────────────────
  // 2. Websites, Education Platforms & Institutional Systems (5)
  // ───────────────────────────────────────────────────────────────
  {
    id: 'mitchell-college',
    name: 'Mitchell College',
    subtitle: 'Private School & Online Learning',
    group: 'platform',
    categoryLabel: 'Education website',
    category: 'Web',
    status: 'Live',
    platforms: ['web'],
    year: '2026',
    role: 'Design & Full-Stack Build',
    domain: 'mitchellcollege.ac.zw',
    accentHex: '#38BDF8',
    gradientClass: 'from-[#102A43] via-[#173B5C] to-[#0B1D2E]',
    iconKey: 'school',
    featured: false,
    summary:
      'A high-trust school platform showcasing Form 1–6 ZIMSEC and Cambridge programmes, streamlined admissions, and online learning.',
    clientGoal:
      'Give parents and prospective students a clear, credible digital front door where they can explore curricula and apply online without friction.',
    solution:
      'Crafted a bold, mobile-first Next.js experience with instant site search, clear admissions pathways, application tracking, and a Supabase-powered backend.',
    outcome:
      'Positions Mitchell College as a modern academic institution while simplifying day-to-day admissions enquiries for families and staff.',
    deliverables: ['Brand-Aligned UI', 'Admissions Flow', 'Site Search', 'Supabase Integration'],
    highlights: [
      'Guided Form 1–6 ZIMSEC & Cambridge programme presentation for parents.',
      'Direct admissions CTA and application-tracking workflow.',
      'Fast Ctrl+K site search for courses, news, and school details.',
      'Responsive design engineered for mobile families and low-bandwidth networks.',
      'Structured Supabase backend powering live school data.',
    ],
    stack: ['Next.js', 'Tailwind CSS', 'Supabase'],
    liveUrl: 'https://mitchellcollege.ac.zw',
    liveLabel: 'Visit mitchellcollege.ac.zw',
    mockupTheme: 'web',
    coverImage: siteMitchellImg,
  },
  {
    id: 'globedk-academy',
    name: 'GlobeDk Elite Academy',
    subtitle: 'Online O-Level & A-Level Centre',
    group: 'platform',
    categoryLabel: 'Education & online learning',
    category: 'Web',
    status: 'Live',
    platforms: ['web'],
    year: '2026',
    role: 'Lead Web Developer',
    domain: 'globedk.co.zw',
    accentHex: '#A78BFA',
    gradientClass: 'from-[#22144A] via-[#341E70] to-[#160D33]',
    iconKey: 'graduation',
    featured: false,
    summary:
      'Conversion-focused online academy site helping O-Level and A-Level students browse subjects, check live timetables, and enroll effortlessly.',
    clientGoal:
      'Turn visitors looking for flexible exam preparation into confident enrolled students with immediate clarity on subjects and class schedules.',
    solution:
      'Built an editorial, high-contrast TypeScript & Next.js platform featuring floating quick-navigation, announcements hub, testimonials, and clear enrollment CTAs.',
    outcome:
      'Establishes instant academic authority online and reduces drop-off from discovery through to student enrollment.',
    deliverables: ['Conversion UX', 'Timetable Hub', 'Subject Catalogue', 'Responsive Build'],
    highlights: [
      'Structured student journey across subjects, live timetables, and announcements.',
      'Prominent Enroll Now conversion flow on desktop and mobile.',
      'Clean editorial typography built to build trust with parents and learners.',
      'Fast static-friendly architecture using Next.js and TypeScript.',
    ],
    stack: ['Next.js', 'Tailwind CSS', 'TypeScript'],
    liveUrl: 'https://globedk.co.zw',
    liveLabel: 'Visit globedk.co.zw',
    repoUrl: 'https://github.com/PraiseTechzw/globe-dk-elite-website',
    repoLabel: 'globe-dk-elite-website',
    mockupTheme: 'web',
    coverImage: siteGlobedkImg,
  },
  {
    id: 'welfare-trust',
    name: 'Welfare Trust of Zimbabwe',
    subtitle: 'Institutional Trust Website',
    group: 'platform',
    categoryLabel: 'Institutional & NGO website',
    category: 'Web',
    status: 'Live',
    platforms: ['web'],
    year: '2026',
    role: 'Design & Development',
    domain: 'welfaretrust.co.zw',
    accentHex: '#34D399',
    gradientClass: 'from-[#0D322B] via-[#13473C] to-[#081F1A]',
    iconKey: 'heart',
    featured: false,
    summary:
      'Credible public website showcasing community skills training, healthcare education, impact milestones, and 2026 intake applications.',
    clientGoal:
      'Communicate over a decade of community impact clearly so donors, partners, and prospective trainees immediately trust the organisation.',
    solution:
      'Designed an authentic, storytelling-led React interface spotlighting real community photography, verified impact counters, training courses, and direct intake calls to action.',
    outcome:
      'Strengthens public credibility and gives prospective trainees a direct path to browse courses and apply for new intakes.',
    deliverables: ['Institutional UX', 'Impact Showcase', 'Course Directory', 'Intake CTA'],
    highlights: [
      'Story-driven hero highlighting community trust since 2012.',
      'Clear impact bar covering founding year, courses, and lives impacted.',
      'Easy access to training programmes, gallery, and 2026 intake applications.',
      'Lightweight, fast-loading React build tailored for accessibility.',
    ],
    stack: ['React', 'Tailwind CSS', 'TypeScript'],
    liveUrl: 'https://welfaretrust.co.zw',
    liveLabel: 'Visit welfaretrust.co.zw',
    note: 'The live website credits Praise Masunga for end-to-end design and development.',
    mockupTheme: 'web',
    coverImage: siteWelfaretrustImg,
  },
  {
    id: 'appixia-softwares',
    name: 'Appixia Softwares',
    subtitle: 'Tech Infrastructure & Software Agency',
    group: 'platform',
    categoryLabel: 'Agency & B2B website',
    category: 'Web',
    status: 'Live',
    platforms: ['web'],
    year: '2026',
    role: 'Founder · Tech & Web Dev',
    domain: 'appixiasoftwares.co.zw',
    accentHex: '#FB923C',
    gradientClass: 'from-[#4E1C07] via-[#71290A] to-[#2E1004]',
    iconKey: 'code',
    featured: false,
    summary:
      'Flagship B2B agency platform positioning custom software, hybrid solar, Starlink connectivity, and CCTV security under one accountable partner.',
    clientGoal:
      'Elevate technical service offerings into a cohesive, enterprise-ready brand that earns high-value corporate quotes and long-term retainers.',
    solution:
      'Engineered a dark architectural Next.js showcase with interactive capability tabs, structured service packages, client sign-in, and high-visibility quote flows.',
    outcome:
      'Turns complex multi-discipline engineering into a sharp, trustworthy proposition built to win commercial leads.',
    deliverables: ['B2B Positioning', 'Service Packages', 'Quote Funnel', 'Interactive Tabs'],
    highlights: [
      'Interactive showcase spanning Full Stack, Software, Solar, and Starlink & CCTV.',
      'Clear enterprise messaging designed for decision-makers and SMEs.',
      'Dedicated quote-request and service-package discovery flows.',
      'Crisp responsive dark-mode visual language built with Next.js and TypeScript.',
    ],
    stack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'],
    liveUrl: 'https://appixiasoftwares.co.zw',
    liveLabel: 'Visit appixiasoftwares.co.zw',
    mockupTheme: 'web',
    coverImage: siteAppixiaImg,
  },
  {
    id: 'wils-hotel-supreme',
    name: 'Wils Hotel Supreme',
    subtitle: 'Conference Booking Portal',
    group: 'platform',
    categoryLabel: 'Hospitality web application',
    category: 'Web',
    status: 'Demo',
    platforms: ['web'],
    year: '2026',
    role: 'Full-Stack Architecture',
    domain: 'wheels-hotel-management.vercel.app',
    accentHex: '#FBBF24',
    gradientClass: 'from-[#1F163B] via-[#31215A] to-[#140E27]',
    iconKey: 'hotel',
    featured: false,
    summary:
      'Prestige conference accommodation portal managing room blocks, delegate reservations, waitlists, and staff operations in Lusaka, Zambia.',
    clientGoal:
      'Replace error-prone manual spreadsheet bookings with a refined, reliable delegate reservation experience for major conference weeks.',
    solution:
      'Built an editorial Next.js & Supabase/PostgreSQL booking system with live room-block tracking, waitlist automation, staff dashboard, and email/SMS alerts.',
    outcome:
      'Delivers a five-star first impression for international delegates while giving hotel staff streamlined booking control.',
    deliverables: ['Booking Engine', 'Staff Dashboard', 'Waitlist Flows', 'Email & SMS Alerts'],
    highlights: [
      'Real-time conference room-block availability and delegate reservation flow.',
      'Automated waitlist handling when room allocations reach capacity.',
      'Dedicated staff dashboard for managing guests and booking approvals.',
      'Integrated email and optional SMS notification workflows.',
      'Secure PostgreSQL-backed handling of guest reservation details.',
    ],
    stack: ['Next.js', 'React', 'TypeScript', 'Supabase', 'PostgreSQL'],
    liveUrl: 'https://wheels-hotel-management.vercel.app',
    liveLabel: 'Open live demo',
    repoPrivate: true,
    repoLabel: 'Private · wheels-hotel-management',
    note: 'Built with Next.js 16, Resend and Twilio. Ready for live hotel launch once production credentials and operational rules are connected.',
    mockupTheme: 'web',
    coverImage: siteWilshotelImg,
  },
];

export const TECHNOLOGIES: TechItem[] = [
  {
    name: 'Kotlin',
    short: 'Kt',
    color: '#A855F7',
    group: 'Core',
    experience: 'Mobile & JVM',
    usage: 'Native Android, Jetpack Compose, Room, and Kotlin/JVM powering AirLink, WordVerse, Tsoro, and ORIA.',
  },
  {
    name: 'Android',
    short: 'An',
    color: '#3DDC84',
    group: 'Core',
    experience: 'Mobile',
    usage: 'Phones, tablets, and Wear OS apps including AirLink, WordVerse, Tsoro, ORIA, PayYigi, and NeriaAI.',
  },
  {
    name: 'Jetpack Compose',
    short: 'Jc',
    color: '#4ADE80',
    group: 'Core',
    experience: 'Mobile UI',
    usage: 'Declarative Material 3 interfaces with fluid animations across WordVerse, Tsoro, and ORIA.',
  },
  {
    name: 'Flutter',
    short: 'Fl',
    color: '#38BDF8',
    group: 'Core',
    experience: 'Cross-platform',
    usage: 'Cross-platform mobile apps including Campus Market.',
  },
  {
    name: 'TypeScript',
    short: 'TS',
    color: '#3B82F6',
    group: 'Core',
    experience: 'Language',
    usage: 'Type-safe React and Next.js web platforms and institutional portals.',
  },
  {
    name: 'Python',
    short: 'Py',
    color: '#FACC15',
    group: 'Core',
    experience: 'Backend & AI',
    usage: 'Automation tooling, backend utilities, and AI workflows.',
  },
  {
    name: 'React',
    short: 'Re',
    color: '#38BDF8',
    group: 'Core',
    experience: 'Web UI',
    usage: 'Interactive UI systems for Welfare Trust, Appixia Softwares, and Wils Hotel Supreme.',
  },
  {
    name: 'Next.js',
    short: 'Nx',
    color: '#E2E8F0',
    group: 'Core',
    experience: 'Full-Stack Web',
    usage: 'Production sites and portals for Mitchell College, GlobeDk, Appixia, and Wils Hotel Supreme.',
  },
  {
    name: 'Tailwind CSS',
    short: 'Tw',
    color: '#22D3EE',
    group: 'Core',
    experience: 'Styling',
    usage: 'Responsive styling and cohesive light/dark interfaces across web builds.',
  },
  {
    name: 'Node.js',
    short: 'No',
    color: '#4ADE80',
    group: 'Core',
    experience: 'Backend',
    usage: 'Server-side workflows, notification hooks, and backend APIs.',
  },
  {
    name: 'Firebase',
    short: 'Fb',
    color: '#F97316',
    group: 'Core',
    experience: 'Cloud & AI',
    usage: 'Auth, cloud sync, Cloud Functions, and Firebase AI Logic across WordVerse, Tsoro, ORIA, and Campus Market.',
  },
  {
    name: 'Supabase',
    short: 'Sb',
    color: '#22C55E',
    group: 'Core',
    experience: 'Database & Auth',
    usage: 'PostgreSQL-backed integrations for Mitchell College and Wils Hotel Supreme.',
  },
  {
    name: 'PostgreSQL',
    short: 'Pg',
    color: '#60A5FA',
    group: 'Core',
    experience: 'Database',
    usage: 'Relational schemas for room blocks, waitlists, and booking workflows.',
  },
  {
    name: 'Room',
    short: 'Rm',
    color: '#FBBF24',
    group: 'Core',
    experience: 'Offline Storage',
    usage: 'Local-first SQLite persistence for WordVerse and ORIA.',
  },
  {
    name: 'Cryptography',
    short: 'Cr',
    color: '#38BDF8',
    group: 'Core',
    experience: 'Security',
    usage: 'ECDH P-256, HKDF-SHA256, AES-256-GCM, and SHA-256 integrity checks in AirLink.',
  },
  {
    name: 'Docker',
    short: 'Dk',
    color: '#0EA5E9',
    group: 'Core',
    experience: 'DevOps',
    usage: 'Consistent development environments and service deployments.',
  },
];

export const TIMELINE: TimelineMilestone[] = [
  {
    year: 'Products',
    role: 'Founder and CEO',
    org: 'Campus Market',
    location: 'Zimbabwe',
    headline: 'Student marketplace across Android and web',
    description:
      'Leading marketplace and business management direction connecting university communities in Zimbabwe.',
    deliverables: ['Buy & sell products', 'Student services marketplace', 'Institution-specific browsing'],
    highlightMetric: 'Live',
  },
  {
    year: 'Company',
    role: 'Founder · Tech & Web Development',
    org: 'Appixia Softwares',
    location: 'Zimbabwe',
    headline: 'Software & technology business',
    description:
      'Service presentation, digital product positioning, and software development packages.',
    deliverables: ['Company website', 'Client enquiry flow', 'Product delivery'],
    highlightMetric: 'Live',
  },
  {
    year: 'Software',
    role: 'Lead Developer',
    org: 'PraiseTechzw',
    location: 'Chinhoyi, ZW & Remote',
    headline: 'Mobile apps, desktop tools & cultural games',
    description:
      'Building AirLink, WordVerse, Tsoro, ORIA, PayYigi, and NeriaAI alongside web platforms for schools and organisations.',
    deliverables: ['Android & Kotlin/JVM', 'Next.js & Supabase portals', 'Offline-first architecture'],
    highlightMetric: '12+ Projects',
  },
];

export const RESEARCH_NOTES: ResearchNote[] = [];
