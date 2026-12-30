export interface CvExperienceItem {
  id: string;
  role: string;
  organization: string;
  location: string;
  period: string;
  summary: string;
  highlights: string[];
}

export interface CvEducationItem {
  id: string;
  qualification: string;
  institution: string;
  location: string;
  period: string;
  details: string;
}

export interface CvSkillGroup {
  id: string;
  label: string;
  items: string[];
}

export interface CvConfig {
  fullName: string;
  brandName: string;
  headline: string;
  location: string;
  email: string;
  phone: string;
  website: string;
  availability: string;
  summary: string;
  languages: string[];
  certifications: string[];
  showFeaturedProducts: boolean;
  showWebPlatforms: boolean;
  experience: CvExperienceItem[];
  education: CvEducationItem[];
  skillGroups: CvSkillGroup[];
  updatedAtMs?: number;
}

export const DEFAULT_CV_CONFIG: CvConfig = {
  fullName: 'Praise Masunga',
  brandName: 'PraiseTechzw',
  headline: 'Software Engineer & Product Builder',
  location: 'Chinhoyi, Zimbabwe (Remote worldwide)',
  email: 'praisetechzw@gmail.com',
  phone: '',
  website: 'https://www.praisetechzw.co.zw',
  availability: 'Open to software engineering roles, mobile apps & full-stack builds',
  summary:
    'Product-focused software engineer based in Chinhoyi, Zimbabwe, designing and shipping native Android apps, encrypted desktop tools, AI companions, and responsive web platforms for schools, trusts, and businesses across Zimbabwe and remote teams worldwide.',
  languages: ['English'],
  certifications: [],
  showFeaturedProducts: true,
  showWebPlatforms: true,
  experience: [
    {
      id: 'campus-market',
      role: 'Founder and CEO',
      organization: 'Campus Market',
      location: 'Zimbabwe',
      period: '2025 – Present',
      summary:
        'Leading product strategy, marketplace architecture, and business operations for a university student platform connecting buyers, sellers, and service providers.',
      highlights: [
        'Shipped cross-platform Android and web experiences using Flutter and Firebase.',
        'Designed institution-specific vendor discovery and student services listings.',
      ],
    },
    {
      id: 'appixia-softwares',
      role: 'Founder · Tech & Web Development',
      organization: 'Appixia Softwares',
      location: 'Zimbabwe',
      period: '2025 – Present',
      summary:
        'Delivering B2B web platforms, custom software packages, and digital enquiry workflows for commercial organisations and SMEs.',
      highlights: [
        'Built and positioned the agency platform using Next.js, React, TypeScript, and Tailwind CSS.',
        'Managed end-to-end delivery across software, solar, Starlink, and CCTV infrastructure brands.',
      ],
    },
    {
      id: 'praisetechzw',
      role: 'Lead Software Engineer',
      organization: 'PraiseTechzw',
      location: 'Chinhoyi, ZW & Remote',
      period: 'Ongoing',
      summary:
        'Architecting offline-first mobile applications, desktop utilities, cultural strategy games, and institutional web systems.',
      highlights: [
        'Built AirLink (ECDH P-256 & AES-256-GCM P2P file sharing), WordVerse (90 games, 900 stages), Tsoro, and ORIA.',
        'Delivered production web platforms for Mitchell College, GlobeDk Elite Academy, Welfare Trust of Zimbabwe, and Wils Hotel Supreme.',
      ],
    },
  ],
  education: [],
  skillGroups: [
    {
      id: 'mobile',
      label: 'Mobile & Desktop',
      items: ['Kotlin', 'Android', 'Jetpack Compose', 'Flutter', 'Room', 'Wear OS'],
    },
    {
      id: 'web',
      label: 'Web & Full-Stack',
      items: ['TypeScript', 'React', 'Next.js', 'Tailwind CSS', 'Node.js', 'Python'],
    },
    {
      id: 'cloud',
      label: 'Cloud & Data',
      items: ['Firebase', 'Firestore', 'Cloud Functions', 'Supabase', 'PostgreSQL'],
    },
    {
      id: 'security',
      label: 'Security & Tooling',
      items: ['ECDH P-256', 'AES-256-GCM', 'SHA-256', 'Git & GitHub', 'Docker'],
    },
  ],
};
