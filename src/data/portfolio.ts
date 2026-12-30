export type ProjectCategory = 'All' | 'Apps' | 'Games' | 'AI' | 'Web';

export interface ProjectItem {
  id: string;
  name: string;
  subtitle: string;
  group: 'product' | 'platform';
  categoryLabel: string;
  category: Exclude<ProjectCategory, 'All'>;
  status: string;
  version?: string;
  platforms: Array<'android' | 'web' | 'desktop'>;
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
  highlights: string[];
  stack: string[];
  repoUrl?: string;
  repoLabel?: string;
  repoPrivate?: boolean;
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

export type SocialPlatform = 'linkedin' | 'github' | 'x' | 'instagram' | 'facebook';

export interface SocialLink {
  id: SocialPlatform;
  label: string;
  handle: string;
  url: string;
  hoverClass: string;
}

export const SOCIAL_LINKS: SocialLink[] = [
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
    version: '1.0.0',
    platforms: ['android', 'desktop'],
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
    mockupTheme: 'airlink',
    coverImage: '/src/assets/images/project_airlink_3d_1798632143372.jpg',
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
    repoUrl: 'https://github.com/PraiseTechzw',
    repoLabel: 'GitHub – WordVerse',
    mockupTheme: 'wordverse',
    coverImage: '/src/assets/images/project_wordverse_3d_1798632143583.jpg',
  },
  {
    id: 'tsoro',
    name: 'Tsoro',
    subtitle: 'Traditional Strategy Board Games',
    group: 'product',
    categoryLabel: 'Gaming & cultural technology',
    category: 'Games',
    status: 'Active',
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
    mockupTheme: 'tsoro',
    coverImage: '/src/assets/images/project_tsoro_clean_1798628495733.jpg',
  },
  {
    id: 'oria',
    name: 'ORIA',
    subtitle: 'Offline Bible Sanctuary',
    group: 'product',
    categoryLabel: 'Faith technology & AI',
    category: 'AI',
    status: 'Active',
    platforms: ['android'],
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
    mockupTheme: 'oria',
    coverImage: '/src/assets/images/project_oria_3d_1798632143504.jpg',
  },
  {
    id: 'campus-market',
    name: 'Campus Market',
    subtitle: 'Student Marketplace Platform',
    group: 'product',
    categoryLabel: 'E-commerce & education technology',
    category: 'Apps',
    status: 'Live',
    platforms: ['android', 'web'],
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
    liveUrl: 'https://campusmarket.co.zw',
    liveLabel: 'Visit campusmarket.co.zw',
    note: 'Founder and CEO role documented on the company leadership page. Also published on Google Play.',
    mockupTheme: 'campus',
    coverImage: '/src/assets/images/project_campus_3d_1798628107665.jpg',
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
    platforms: ['android'],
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
    note: 'Version 1.0.0 according to the supplied Google Play listing details.',
    mockupTheme: 'payyigi',
    coverImage: '/src/assets/images/project_payyigi_3d_1798632144627.jpg',
  },
  {
    id: 'neria-ai',
    name: 'NeriaAI',
    subtitle: 'AI Wellness Companion',
    group: 'product',
    categoryLabel: 'AI & wellness technology',
    category: 'AI',
    status: 'Google Play',
    platforms: ['android'],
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
    note: 'Available on Google Play.',
    mockupTheme: 'neria',
    coverImage: '/src/assets/images/project_lunavo_3d_1798628106196.jpg',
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
    role: 'Website development',
    domain: 'mitchellcollege.ac.zw',
    accentHex: '#38BDF8',
    gradientClass: 'from-[#102A43] via-[#173B5C] to-[#0B1D2E]',
    iconKey: 'school',
    featured: false,
    summary:
      'Private school website offering Form 1–6, ZIMSEC and Cambridge education, including day-school and online learning.',
    highlights: [
      'School information and academic presentation.',
      'Admissions and academic programme details.',
      'School branding and responsive design.',
      'Website integration with Supabase.',
    ],
    stack: ['Next.js', 'Tailwind CSS', 'Supabase'],
    liveUrl: 'https://mitchellcollege.ac.zw',
    liveLabel: 'Visit mitchellcollege.ac.zw',
    mockupTheme: 'web',
    coverImage: '/src/assets/images/site_mitchell.png',
  },
  {
    id: 'globedk-academy',
    name: 'GlobeDk Elite Academy',
    subtitle: 'Online O-Level & A-Level Centre',
    group: 'platform',
    categoryLabel: 'Education website & online learning',
    category: 'Web',
    status: 'Live',
    platforms: ['web'],
    year: '2026',
    role: 'Web development',
    domain: 'globedk.co.zw',
    accentHex: '#A78BFA',
    gradientClass: 'from-[#22144A] via-[#341E70] to-[#160D33]',
    iconKey: 'graduation',
    featured: false,
    summary:
      'A digital presence for an education centre providing online O-Level and A-Level lessons.',
    highlights: [
      'Education-centre presentation.',
      'Online learning information.',
      'Timetable and contact sections.',
      'Student-facing information architecture.',
    ],
    stack: ['Next.js', 'Tailwind CSS', 'TypeScript'],
    liveUrl: 'https://globedk.co.zw',
    liveLabel: 'Visit globedk.co.zw',
    repoUrl: 'https://github.com/PraiseTechzw/globe-dk-elite-website',
    repoLabel: 'globe-dk-elite-website',
    note: 'Web development role; exact feature ownership to be confirmed.',
    mockupTheme: 'web',
    coverImage: '/src/assets/images/site_globedk.png',
  },
  {
    id: 'welfare-trust',
    name: 'Welfare Trust of Zimbabwe',
    subtitle: 'Institutional Trust Website',
    group: 'platform',
    categoryLabel: 'Institutional website',
    category: 'Web',
    status: 'Live',
    platforms: ['web'],
    year: '2026',
    role: 'Design & development',
    domain: 'welfaretrust.co.zw',
    accentHex: '#34D399',
    gradientClass: 'from-[#0D322B] via-[#13473C] to-[#081F1A]',
    iconKey: 'heart',
    featured: false,
    summary:
      'Website for a Zimbabwean trust, presenting organisational information and public-facing content.',
    highlights: [
      'Institutional web presence.',
      'Public information and contact experience.',
      'Website design and development.',
    ],
    stack: ['React', 'Tailwind CSS', 'TypeScript'],
    liveUrl: 'https://welfaretrust.co.zw',
    liveLabel: 'Visit welfaretrust.co.zw',
    note: 'The live website credits Praise Masunga for design and development.',
    mockupTheme: 'web',
    coverImage: '/src/assets/images/site_welfaretrust.png',
  },
  {
    id: 'appixia-softwares',
    name: 'Appixia Softwares',
    subtitle: 'Software Company Website',
    group: 'platform',
    categoryLabel: 'Software company website',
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
      'The digital presence for Praise Masunga’s software and technology business.',
    highlights: [
      'Company and service presentation.',
      'Digital product and solution positioning.',
      'Business enquiry and lead generation.',
      'Software development service packages.',
    ],
    stack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'],
    liveUrl: 'https://appixiasoftwares.co.zw',
    liveLabel: 'Visit appixiasoftwares.co.zw',
    mockupTheme: 'web',
    coverImage: '/src/assets/images/site_appixia.png',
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
    domain: 'wheels-hotel-management.vercel.app',
    accentHex: '#FBBF24',
    gradientClass: 'from-[#1F163B] via-[#31215A] to-[#140E27]',
    iconKey: 'hotel',
    featured: false,
    summary:
      'A conference accommodation booking system for Wils Hotel Supreme in Lusaka, Zambia.',
    highlights: [
      'Conference accommodation booking and room-block availability.',
      'Guest booking and waitlist workflows.',
      'Staff dashboard and booking management.',
      'Email and optional SMS notification workflows.',
      'Secure handling of guest information.',
    ],
    stack: ['Next.js', 'React', 'TypeScript', 'Supabase', 'PostgreSQL'],
    liveUrl: 'https://wheels-hotel-management.vercel.app',
    liveLabel: 'Open live demo',
    repoPrivate: true,
    repoLabel: 'Private · wheels-hotel-management',
    note: 'Built with Next.js 16, Resend and Twilio. Production readiness depends on configuring and verifying the hotel’s production backend, credentials and operational processes.',
    mockupTheme: 'web',
    coverImage: '/src/assets/images/site_wilshotel.png',
  },
];

export const TECHNOLOGIES: TechItem[] = [
  {
    name: 'Flutter',
    short: 'Fl',
    color: '#38BDF8',
    group: 'Core',
    experience: 'Core',
    usage: 'Cross-platform mobile apps including Campus Market.',
  },
  {
    name: 'Kotlin',
    short: 'Kt',
    color: '#A855F7',
    group: 'Core',
    experience: 'Core',
    usage: 'Native Android, Jetpack Compose, Room, and Kotlin/JVM powering AirLink, WordVerse, Tsoro, and ORIA.',
  },
  {
    name: 'TypeScript',
    short: 'TS',
    color: '#3B82F6',
    group: 'Core',
    experience: 'Core',
    usage: 'Type-safe React and Next.js web platforms and institutional portals.',
  },
  {
    name: 'Python',
    short: 'Py',
    color: '#FACC15',
    group: 'Core',
    experience: 'Core',
    usage: 'Automation tooling, backend utilities, and AI workflows.',
  },
  {
    name: 'Firebase',
    short: 'Fb',
    color: '#F97316',
    group: 'Core',
    experience: 'Core',
    usage: 'Auth, cloud sync, Cloud Functions, and Firebase AI Logic across WordVerse, Tsoro, ORIA, and Campus Market.',
  },
  {
    name: 'Supabase',
    short: 'Sb',
    color: '#22C55E',
    group: 'Core',
    experience: 'Core',
    usage: 'PostgreSQL-backed integrations for Mitchell College and Wils Hotel Supreme.',
  },
  {
    name: 'PostgreSQL',
    short: 'Pg',
    color: '#60A5FA',
    group: 'Core',
    experience: 'Core',
    usage: 'Relational schemas for room blocks, waitlists, and booking workflows.',
  },
  {
    name: 'Docker',
    short: 'Dk',
    color: '#0EA5E9',
    group: 'Core',
    experience: 'Core',
    usage: 'Consistent development environments and service deployments.',
  },
  {
    name: 'React',
    short: 'Re',
    color: '#38BDF8',
    group: 'More',
    experience: 'Web',
    usage: 'Interactive UI systems for Welfare Trust, Appixia Softwares, and Wils Hotel Supreme.',
  },
  {
    name: 'Next.js',
    short: 'Nx',
    color: '#E2E8F0',
    group: 'More',
    experience: 'Web',
    usage: 'Full-stack sites and portals for Mitchell College, GlobeDk, Appixia, and Wils Hotel Supreme.',
  },
  {
    name: 'Node.js',
    short: 'No',
    color: '#4ADE80',
    group: 'More',
    experience: 'Backend',
    usage: 'Server-side workflows, notification hooks, and backend APIs.',
  },
  {
    name: 'Tailwind CSS',
    short: 'Tw',
    color: '#22D3EE',
    group: 'More',
    experience: 'UI',
    usage: 'Responsive styling and cohesive light/dark interfaces across web builds.',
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
    location: 'Harare & Remote',
    headline: 'Mobile apps, desktop tools & cultural games',
    description:
      'Building AirLink, WordVerse, Tsoro, ORIA, PayYigi, and NeriaAI alongside web platforms for schools and organisations.',
    deliverables: ['Android & Kotlin/JVM', 'Next.js & Supabase portals', 'Offline-first architecture'],
    highlightMetric: '12+ Projects',
  },
];

export const RESEARCH_NOTES: ResearchNote[] = [];
