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
  pdfUrl?: string;
  pdfFileName?: string;
  pdfSizeBytes?: number;
  pdfUpdatedAtMs?: number;
  preferUploadedPdf?: boolean;
  updatedAtMs?: number;
}

export const MAX_CV_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export interface NormalizedCvPdfUrl {
  previewUrl: string;
  downloadUrl: string;
  isGoogleDrive: boolean;
  isSafe: boolean;
}

export function normalizeCvPdfUrl(raw?: string): NormalizedCvPdfUrl {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    return { previewUrl: '', downloadUrl: '', isGoogleDrive: false, isSafe: false };
  }

  // Relative path served from /public (e.g., /cv.pdf)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return {
      previewUrl: trimmed,
      downloadUrl: trimmed,
      isGoogleDrive: false,
      isSafe: true,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { previewUrl: '', downloadUrl: '', isGoogleDrive: false, isSafe: false };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { previewUrl: '', downloadUrl: '', isGoogleDrive: false, isSafe: false };
  }

  // Auto-convert Google Drive share links into embeddable preview + direct download links
  const host = parsed.hostname.toLowerCase();
  if (host === 'drive.google.com') {
    const fileMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
    const idParam = parsed.searchParams.get('id');
    const fileId = fileMatch?.[1] || idParam || '';
    if (fileId && /^[a-zA-Z0-9_-]+$/.test(fileId)) {
      return {
        previewUrl: `https://drive.google.com/file/d/${fileId}/preview`,
        downloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
        isGoogleDrive: true,
        isSafe: true,
      };
    }
  }

  // Auto-convert Dropbox share links to raw/downloadable links
  if (host === 'www.dropbox.com' || host === 'dropbox.com') {
    const dlUrl = new URL(parsed.toString());
    dlUrl.searchParams.set('dl', '1');
    const rawUrl = new URL(parsed.toString());
    rawUrl.searchParams.set('raw', '1');
    return {
      previewUrl: rawUrl.toString(),
      downloadUrl: dlUrl.toString(),
      isGoogleDrive: false,
      isSafe: true,
    };
  }

  return {
    previewUrl: parsed.toString(),
    downloadUrl: parsed.toString(),
    isGoogleDrive: false,
    isSafe: true,
  };
}

export function formatPdfSize(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function validatePdfFile(
  file: File
): Promise<{ valid: true } | { valid: false; reason: string }> {
  const nameOk = file.name.toLowerCase().endsWith('.pdf');
  const mimeOk = file.type === 'application/pdf' || file.type === '';
  if (!nameOk && file.type !== 'application/pdf') {
    return { valid: false, reason: 'Please select a valid .pdf document.' };
  }
  if (!mimeOk) {
    return { valid: false, reason: 'Unsupported file type. Upload a PDF file only.' };
  }
  if (file.size <= 0) {
    return { valid: false, reason: 'The selected PDF file appears to be empty.' };
  }
  if (file.size > MAX_CV_PDF_BYTES) {
    return {
      valid: false,
      reason: `PDF is too large (${formatPdfSize(file.size)}). Maximum allowed size is 10 MB.`,
    };
  }
  try {
    const header = await file.slice(0, 5).text();
    if (!header.startsWith('%PDF-')) {
      return {
        valid: false,
        reason: 'This file does not appear to be a real PDF document.',
      };
    }
  } catch {
    // Allow if slice reading fails in an unusual browser context
  }
  return { valid: true };
}

export const DEFAULT_CV_CONFIG: CvConfig = {
  fullName: 'Praise Masunga',
  brandName: 'PraiseTechzw',
  headline: 'Software Engineer & Product Builder',
  location: 'Chinhoyi, Zimbabwe (Remote worldwide)',
  email: 'praisetechzw@gmail.com',
  phone: '+263 78 622 3289',
  website: 'https://www.praisetechzw.co.zw',
  availability: 'Open to software engineering roles, mobile apps & full-stack builds',
  summary:
    'Product-focused software engineer based in Chinhoyi, Zimbabwe, designing and shipping native Android apps, encrypted desktop tools, AI companions, and responsive web platforms for schools, trusts, and businesses across Zimbabwe and remote teams worldwide.',
  languages: ['English'],
  certifications: [],
  showFeaturedProducts: true,
  showWebPlatforms: true,
  pdfUrl: '',
  pdfFileName: '',
  pdfSizeBytes: 0,
  pdfUpdatedAtMs: 0,
  preferUploadedPdf: true,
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
