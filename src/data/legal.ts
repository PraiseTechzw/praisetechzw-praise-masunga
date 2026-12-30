export type LegalPageSlug =
  | 'privacy-policy'
  | 'terms-of-service'
  | 'cookie-policy'
  | 'data-protection'
  | 'acceptable-use'
  | 'disclaimer'
  | 'security-policy'
  | 'accessibility';

export interface LegalTable {
  headers: string[];
  rows: string[][];
}

export interface LegalSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  table?: LegalTable;
}

export interface LegalDocument {
  slug: LegalPageSlug;
  title: string;
  shortTitle: string;
  category: 'Privacy & Data' | 'Terms & Governance' | 'Trust & Safety';
  version: string;
  effectiveDate: string;
  lastUpdated: string;
  readingTime: string;
  summary: string;
  highlights: string[];
  sections: LegalSection[];
  related: LegalPageSlug[];
}

export const LEGAL_META = {
  brandName: 'PraiseTechzw',
  ownerName: 'Praise Masunga',
  contactEmail: 'praisetechzw@gmail.com',
  website: 'https://www.praisetechzw.co.zw',
  location: 'Chinhoyi, Mashonaland West, Zimbabwe',
  jurisdiction: 'Republic of Zimbabwe',
  lastReviewed: 'December 30, 2026',
  effectiveDate: 'January 1, 2026',
};

export const LEGAL_DOCUMENTS: LegalDocument[] = [
  {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    shortTitle: 'Privacy Policy',
    category: 'Privacy & Data',
    version: '2.1',
    effectiveDate: LEGAL_META.effectiveDate,
    lastUpdated: LEGAL_META.lastReviewed,
    readingTime: '6 min read',
    summary:
      'How PraiseTechzw collects, uses, stores, protects, and deletes personal data across this portfolio website, project inquiry forms, and software services.',
    highlights: [
      'Zero third-party ad trackers or cross-site advertising cookies',
      'Optional first-party analytics strictly gated by your explicit consent',
      'Project briefs are never sold, rented, or shared with data brokers',
      'Aligned with Zimbabwe CDPA [Ch. 12:07], GDPR, and CCPA/CPRA principles',
    ],
    sections: [
      {
        id: 'controller',
        heading: '1. Data Controller & Contact Details',
        paragraphs: [
          `This Privacy Policy explains how ${LEGAL_META.brandName}, operated by ${LEGAL_META.ownerName} in ${LEGAL_META.location} ("we", "us", or "our"), processes personal information when you visit ${LEGAL_META.website}, submit a project inquiry, download a CV, or interact with our web applications.`,
          `For any privacy question, data subject request, or complaint, contact our data controller directly at ${LEGAL_META.contactEmail}. We aim to acknowledge all verified privacy inquiries within 5 business days and resolve requests within 30 calendar days.`,
        ],
      },
      {
        id: 'data-collected',
        heading: '2. Information We Collect',
        paragraphs: [
          'We practice strict data minimization and collect only the information necessary to deliver the experience or respond to your explicit requests:',
        ],
        bullets: [
          'Project Brief Inquiries (voluntary): your name, email address, organization/brand (optional), phone or WhatsApp number (optional), preferred contact channel, project type, selected features, timeline, budget range, and project overview.',
          'Optional Anonymous Interaction Analytics (consent-based only): if you opt into Analytics in our Consent Preferences, we record non-identifying event counts such as event type (page view, project modal open, CV view), referrer source category (e.g., direct, GitHub, Google), device class (desktop, mobile, tablet), and calendar day key. We do not store IP addresses, names, email addresses, fingerprints, or cross-site identifiers in analytics records.',
          'Local Browser Storage: theme preference (light/dark), optional interface sound toggle, your consent choice, and optional local copies of project briefs you create so you do not lose your draft.',
          'Administrator Authentication: strictly limited to authorized portfolio owners signing into the protected Admin Console via Google Sign-In (Firebase Authentication), storing UID, verified email address, and display name for role-based access control.',
        ],
      },
      {
        id: 'purposes',
        heading: '3. How & Why We Use Information',
        paragraphs: [
          'We process information only for specific, explicit, and legitimate purposes under recognized lawful bases including your consent, contractual necessity (pre-contractual project scoping), legal obligations, and legitimate security interests:',
        ],
        table: {
          headers: ['Activity', 'Data Processed', 'Lawful Basis', 'Retention'],
          rows: [
            [
              'Project Brief Handling',
              'Name, email, optional org/phone, brief scope',
              'Consent & pre-contractual steps',
              'Up to 24 months after last contact or until deletion request',
            ],
            [
              'Optional Portfolio Analytics',
              'Anonymous event type, source category, device class, day key',
              'Explicit opt-in consent',
              'Up to 12 months (aggregated / pruned)',
            ],
            [
              'Site Preferences & Consent Log',
              'Theme, sound setting, consent record (browser-local)',
              'Legitimate interest / legal compliance',
              'Until cleared by user or browser storage reset',
            ],
            [
              'Admin Access & Security Audit',
              'Verified Google account email, UID, admin action logs',
              'Legitimate security interest',
              'Active admin tenure + 12 months for audit logs',
            ],
          ],
        },
      },
      {
        id: 'sharing',
        heading: '4. Infrastructure Providers & International Transfers',
        paragraphs: [
          'We do not sell, rent, trade, or monetize your personal data. We share data solely with vetted infrastructure subprocessors needed to operate this site reliably:',
        ],
        bullets: [
          'Google Firebase / Cloud Firestore & Firebase Authentication: hosts our encrypted database for project briefs, published portfolio records, site settings, optional anonymous traffic events, and owner authentication.',
          'Hosting & CDN Infrastructure: delivers static assets, web fonts (Google Fonts), and HTTPS transport.',
          'GitHub Public API (read-only): fetched only when an authorized administrator imports repository metadata inside the Admin Console.',
          'Legal Compliance: if required by valid court order, subpoena, or applicable law of the Republic of Zimbabwe.',
        ],
      },
      {
        id: 'rights',
        heading: '5. Your Privacy Rights',
        paragraphs: [
          'Whether you are located in Zimbabwe (under the Cyber and Data Protection Act [Chapter 12:07]), the European Economic Area / United Kingdom (GDPR / UK GDPR), California (CCPA/CPRA), or elsewhere, you have the right to:',
        ],
        bullets: [
          'Access: request a copy of personal data we hold about you.',
          'Rectification: ask us to correct inaccurate or incomplete records.',
          'Erasure: request permanent deletion of your personal data ("right to be forgotten").',
          'Withdraw Consent: change or revoke cookie and analytics consent at any time using the Consent Preferences tool in our footer.',
          'Data Portability: receive data you provided in a structured, machine-readable format (e.g., JSON or plain text).',
          'Object or Restrict Processing: object to certain processing activities or ask us to pause processing while reviewing a concern.',
          'Non-Discrimination: we never penalize you for exercising any privacy right or declining optional analytics.',
        ],
      },
      {
        id: 'children',
        heading: '6. Children’s Privacy',
        paragraphs: [
          'This website and our project inquiry services are intended for adults, businesses, and institutions. We do not knowingly collect personal information from individuals under the age of 18 without verifiable parental or guardian consent. If you believe a minor has submitted personal details, please email us immediately so we can delete the record.',
        ],
      },
      {
        id: 'security-updates',
        heading: '7. Security Measures & Policy Updates',
        paragraphs: [
          'We enforce HTTPS/TLS transport encryption, strict Firestore Security Rules with role-based access isolation, input validation, and default-deny access policies. Project briefs are strictly unreadable by public visitors.',
          'When we update this Privacy Policy, we revise the "Last updated" date and version number at the top of this page. Material changes affecting consent will trigger a fresh consent prompt where appropriate.',
        ],
      },
    ],
    related: ['cookie-policy', 'data-protection', 'security-policy'],
  },
  {
    slug: 'terms-of-service',
    title: 'Terms of Service',
    shortTitle: 'Terms of Service',
    category: 'Terms & Governance',
    version: '2.0',
    effectiveDate: LEGAL_META.effectiveDate,
    lastUpdated: LEGAL_META.lastReviewed,
    readingTime: '6 min read',
    summary:
      'The governing terms covering access to the PraiseTechzw website, intellectual property, project inquiry submissions, client software engagements, and liability boundaries.',
    highlights: [
      'Submitting a project brief starts a conversation — not a binding contract',
      'Custom client engagements are governed by separate signed Statements of Work',
      'All portfolio branding, code demos, and case-study media remain protected IP',
      'Governed by the laws of the Republic of Zimbabwe',
    ],
    sections: [
      {
        id: 'acceptance',
        heading: '1. Acceptance of Terms',
        paragraphs: [
          `By accessing or using ${LEGAL_META.website} (the "Site"), submitting a project brief, or engaging ${LEGAL_META.brandName} for software engineering or design services, you agree to be bound by these Terms of Service and our Privacy Policy. If you do not agree, please discontinue use of the Site.`,
        ],
      },
      {
        id: 'portfolio-scope',
        heading: '2. Portfolio Content & Project Inquiries',
        paragraphs: [
          'Information, estimates, timelines, and budget bands displayed in the "Start a Project" wizard are indicative planning ranges only. Submitting a project brief does not create a binding client-contractor relationship, guarantee availability, or lock in pricing.',
          'All commercial engagements begin only once both parties execute a written Proposal, Service Agreement, or Statement of Work (SOW) specifying deliverables, milestones, fees, acceptance criteria, and ownership terms.',
        ],
      },
      {
        id: 'ip',
        heading: '3. Intellectual Property Rights',
        paragraphs: [
          `Unless explicitly labeled as open-source under its respective repository license (e.g., MIT or Apache 2.0), all content on this Site — including the ${LEGAL_META.brandName} logo, visual design, copy, illustrations, interactive components, and source architecture — is owned by or licensed to ${LEGAL_META.ownerName}.`,
        ],
        bullets: [
          'You may browse, print, or download the public CV and legal policies for personal, recruiting, or vendor evaluation purposes.',
          'You may not scrape, clone, republish, resell, or misrepresent our portfolio design, brand marks, or client case studies as your own work.',
          'For paid client builds, ownership of custom deliverables transfers upon full settlement of agreed fees as specified in the applicable SOW, while reusable open-source tooling and pre-existing developer frameworks remain owned by their respective authors.',
        ],
      },
      {
        id: 'client-responsibilities',
        heading: '4. Client Engagement Standards',
        paragraphs: [
          'When collaborating on a software build, clients agree to provide timely content, domain/account credentials via secure channels, honest feedback at agreed review gates, and legally licensed media assets. Delays in feedback or third-party approvals may shift delivery timelines accordingly.',
        ],
      },
      {
        id: 'third-party',
        heading: '5. External Links & Third-Party Services',
        paragraphs: [
          'This Site links to external websites, live client deployments, GitHub repositories, and social platforms. We do not control the availability, content, pricing, or privacy practices of external sites, and accessing them is at your own discretion.',
        ],
      },
      {
        id: 'liability',
        heading: '6. Warranties & Limitation of Liability',
        paragraphs: [
          'The Site and its informational materials are provided "as is" and "as available" without warranties of any kind, whether express or implied, including merchantability, fitness for a particular purpose, or uninterrupted uptime.',
          `To the fullest extent permitted by applicable law, ${LEGAL_META.brandName} and ${LEGAL_META.ownerName} shall not be liable for any indirect, incidental, consequential, or punitive damages, or any loss of profits, revenue, data, or goodwill arising from your use of this Site or reliance on its content.`,
        ],
      },
      {
        id: 'governing-law',
        heading: '7. Governing Law & Dispute Resolution',
        paragraphs: [
          `These Terms are governed by and construed in accordance with the laws of the ${LEGAL_META.jurisdiction}. Before initiating formal proceedings, both parties agree to attempt good-faith informal resolution via ${LEGAL_META.contactEmail} for at least 30 days. Unresolved disputes fall under the competent courts of Zimbabwe.`,
        ],
      },
    ],
    related: ['disclaimer', 'acceptable-use', 'privacy-policy'],
  },
  {
    slug: 'cookie-policy',
    title: 'Cookie & Local Storage Policy',
    shortTitle: 'Cookie Policy',
    category: 'Privacy & Data',
    version: '1.4',
    effectiveDate: LEGAL_META.effectiveDate,
    lastUpdated: LEGAL_META.lastReviewed,
    readingTime: '4 min read',
    summary:
      'A transparent inventory of every browser cookie, localStorage entry, and sessionStorage key used on PraiseTechzw — plus how to manage or clear them anytime.',
    highlights: [
      'No advertising, retargeting, or third-party tracking pixels',
      'Essential storage works strictly to keep the interface functional',
      'Analytics consent is opt-in and can be toggled off at any moment',
    ],
    sections: [
      {
        id: 'overview',
        heading: '1. What Cookies & Browser Storage Are',
        paragraphs: [
          'Websites use small browser-side storage mechanisms — including HTTP cookies, localStorage, and sessionStorage — to remember your preferences, preserve drafts, authenticate sessions, and (only when permitted) measure anonymous site usage.',
          'PraiseTechzw uses minimal first-party browser storage and zero third-party advertising cookies.',
        ],
      },
      {
        id: 'inventory',
        heading: '2. Complete Storage & Cookie Inventory',
        paragraphs: [
          'The table below lists every key created by this Site and its exact purpose, category, and expiration:',
        ],
        table: {
          headers: ['Key / Mechanism', 'Category', 'Storage Type', 'Purpose & Duration'],
          rows: [
            [
              'praisetechzw-consent-v1',
              'Strictly Necessary',
              'localStorage',
              'Remembers your consent choices & timestamp (persists until cleared).',
            ],
            [
              'praisetechzw-theme',
              'Preferences',
              'localStorage',
              'Stores your selected Light or Dark mode appearance.',
            ],
            [
              'praisetechzw-sound',
              'Preferences',
              'localStorage',
              'Stores whether subtle UI audio feedback is muted or enabled.',
            ],
            [
              'praisetechzw-project-briefs',
              'Preferences',
              'localStorage',
              'Keeps a local copy of briefs you submitted so you can re-open or download them.',
            ],
            [
              'praisetechzw-session-viewed',
              'Analytics (opt-in)',
              'sessionStorage',
              'Prevents duplicate anonymous page_view counts within the same browser tab.',
            ],
            [
              'Firebase Auth Token',
              'Strictly Necessary (Admin only)',
              'IndexedDB / Cookie',
              'Created solely when an authorized administrator signs into the Admin Console.',
            ],
          ],
        },
      },
      {
        id: 'managing-cookies',
        heading: '3. How to Control or Withdraw Consent',
        paragraphs: [
          'You can change your privacy preferences at any time without losing access to the portfolio. Use the "Manage Consent Preferences" button below or the "Cookie Preferences" link in the footer to turn optional categories on or off, or reset all stored preferences and local briefs.',
          'You can also manage or delete site storage directly in your browser settings (Chrome, Firefox, Safari, Edge, Brave). We also respect browser-level Global Privacy Control (GPC) and Do Not Track (DNT) signals on first visit.',
        ],
      },
    ],
    related: ['data-protection', 'privacy-policy'],
  },
  {
    slug: 'data-protection',
    title: 'Data Protection & Consent Policy',
    shortTitle: 'Data Protection',
    category: 'Privacy & Data',
    version: '1.3',
    effectiveDate: LEGAL_META.effectiveDate,
    lastUpdated: LEGAL_META.lastReviewed,
    readingTime: '5 min read',
    summary:
      'Our explicit consent framework, Global Privacy Control (GPC) handling, data subject request process, and safeguards aligned with Zimbabwe CDPA and GDPR standards.',
    highlights: [
      'Equal-weight "Accept all" and "Reject optional" controls — no dark patterns',
      'Automatic detection of Global Privacy Control (GPC) and Do Not Track signals',
      'Clear 30-day Data Subject Request (DSR) fulfillment workflow',
    ],
    sections: [
      {
        id: 'consent-standards',
        heading: '1. Freely Given, Granular & Revocable Consent',
        paragraphs: [
          'We treat consent as an explicit, informed, and reversible decision. Optional analytics are disabled until you actively choose to allow them through our Consent Banner, Preferences Modal, or Project Brief form.',
        ],
        bullets: [
          'No pre-ticked boxes for optional analytics or marketing.',
          'Rejecting optional storage never restricts access to portfolio case studies, CV downloads, or contact channels.',
          'Every consent decision records its version, chosen categories, method (accept all, reject optional, or custom), and timestamp locally in your browser.',
          'Explicit form-level consent is captured before submitting any personal contact details through the Start a Project workflow.',
        ],
      },
      {
        id: 'gpc-dnt',
        heading: '2. Browser Privacy Signals (GPC & DNT)',
        paragraphs: [
          'When your browser broadcasts a Global Privacy Control (Sec-GPC: 1 / navigator.globalPrivacyControl) or Do Not Track (DNT: 1) signal, our Consent Preferences panel highlights this automatically and keeps optional analytics off by default unless you explicitly choose otherwise.',
        ],
      },
      {
        id: 'dsr',
        heading: '3. Submitting a Data Subject Request',
        paragraphs: [
          `To request access, correction, export, objection, or permanent erasure of any personal information you submitted (such as a project brief), send an email to ${LEGAL_META.contactEmail} with the subject line "Privacy / Data Request" and the email address or brief reference code (e.g., PTZ-2026-XXXX) associated with your inquiry.`,
          'To protect you against unauthorized disclosure, we will verify your identity using the email address originally provided before releasing or deleting records.',
        ],
      },
      {
        id: 'breach-response',
        heading: '4. Breach Notification Commitment',
        paragraphs: [
          'In the unlikely event of a confirmed security breach affecting personal data stored by PraiseTechzw, we will promptly contain the incident, assess its scope, notify affected individuals without undue delay, and fulfill any statutory notification duties required under applicable data protection law.',
        ],
      },
    ],
    related: ['privacy-policy', 'cookie-policy', 'security-policy'],
  },
  {
    slug: 'acceptable-use',
    title: 'Acceptable Use Policy',
    shortTitle: 'Acceptable Use',
    category: 'Terms & Governance',
    version: '1.1',
    effectiveDate: LEGAL_META.effectiveDate,
    lastUpdated: LEGAL_META.lastReviewed,
    readingTime: '3 min read',
    summary:
      'Rules protecting the availability, integrity, and safety of the PraiseTechzw website, inquiry pipeline, and administrative console.',
    highlights: [
      'Use project forms only for genuine inquiries and collaborations',
      'No automated scraping, spam flooding, or unauthorized access attempts',
      'Good-faith security research is welcome under our Security Policy',
    ],
    sections: [
      {
        id: 'prohibited',
        heading: '1. Prohibited Conduct',
        paragraphs: ['When using this Site or interacting with its backend services, you agree not to:'],
        bullets: [
          'Submit fraudulent, abusive, defamatory, harassing, malicious, or unsolicited spam inquiries through the project brief form.',
          'Attempt to bypass authentication, probe private Firestore paths, forge payloads, or access the Admin Console without explicit authorization.',
          'Launch denial-of-service attacks, automated scraping bots, or excessive request floods that degrade site availability for other visitors.',
          'Upload, inject, or transmit malware, phishing links, cross-site scripting payloads, or unlawful content.',
          'Impersonate Praise Masunga, PraiseTechzw, or any listed client or partner.',
        ],
      },
      {
        id: 'enforcement',
        heading: '2. Enforcement',
        paragraphs: [
          'We reserve the right to ignore or purge abusive submissions, revoke unauthorized access, block offending traffic at the infrastructure layer, and report serious unlawful activity to relevant authorities where warranted.',
        ],
      },
    ],
    related: ['terms-of-service', 'security-policy'],
  },
  {
    slug: 'disclaimer',
    title: 'Disclaimer & Liability Notice',
    shortTitle: 'Disclaimer',
    category: 'Terms & Governance',
    version: '1.1',
    effectiveDate: LEGAL_META.effectiveDate,
    lastUpdated: LEGAL_META.lastReviewed,
    readingTime: '3 min read',
    summary:
      'Important clarifications regarding software showcases, technical notes, external client platforms, and open-source tools featured on PraiseTechzw.',
    highlights: [
      'Portfolio content is for informational and showcase purposes only',
      'Nothing on this Site constitutes legal, financial, tax, or medical advice',
      'Featured apps & prototypes may evolve independently after publication',
    ],
    sections: [
      {
        id: 'general',
        heading: '1. General Information Disclaimer',
        paragraphs: [
          'The material published on PraiseTechzw is intended to showcase software engineering capabilities, case studies, and technical experience. While we strive to keep project descriptions, screenshots, stack details, and live links accurate, we make no guarantees that every external showcase remains continuously live or unchanged after publication.',
        ],
      },
      {
        id: 'no-professional-advice',
        heading: '2. Not Financial, Legal, or Medical Advice',
        paragraphs: [
          'Any references to fintech interfaces, cryptocurrency utilities, AI wellness companions, or institutional portals describe software engineering builds only. They do not constitute financial, investment, legal, medical, or psychological advice. Always consult a qualified professional before making consequential decisions.',
        ],
      },
      {
        id: 'estimates',
        heading: '3. Timeline & Pricing Estimates',
        paragraphs: [
          'Budget ranges and launch timelines presented in the interactive project kickoff form are indicative guides based on typical project scopes. Actual quotes depend on technical complexity, third-party integrations, infrastructure costs, and agreed specifications.',
        ],
      },
    ],
    related: ['terms-of-service', 'privacy-policy'],
  },
  {
    slug: 'security-policy',
    title: 'Security & Responsible Disclosure',
    shortTitle: 'Security Policy',
    category: 'Trust & Safety',
    version: '1.2',
    effectiveDate: LEGAL_META.effectiveDate,
    lastUpdated: LEGAL_META.lastReviewed,
    readingTime: '4 min read',
    summary:
      'Overview of PraiseTechzw’s security architecture, Firestore access isolation, and our safe-harbor vulnerability disclosure program.',
    highlights: [
      'Role-based access rules enforce strict owner-only access to briefs and admin controls',
      'Public visitors can never read submitted project briefs or analytics records',
      'Good-faith security reports are warmly welcomed and acknowledged promptly',
    ],
    sections: [
      {
        id: 'architecture',
        heading: '1. Platform Security Practices',
        paragraphs: [
          'Security is built into both the frontend and database layers of PraiseTechzw:',
        ],
        bullets: [
          'Default-Deny Firestore Rules: unmatched database paths are automatically blocked.',
          'PII Isolation: client project briefs are write-only for public visitors and readable solely by verified administrators.',
          'Strict Payload Validation: every document type enforces schema whitelisting, length caps, allowed enum sets, and server timestamps.',
          'Zero Hardcoded Secrets: private server credentials are never shipped in client bundles; HTML output is sanitized where rendered.',
        ],
      },
      {
        id: 'reporting',
        heading: '2. Reporting a Vulnerability',
        paragraphs: [
          `If you discover a potential security issue affecting ${LEGAL_META.website} or an associated repository, please email ${LEGAL_META.contactEmail} with the subject "Security Vulnerability Report". Include clear reproduction steps, impact assessment, and affected URLs or components.`,
          'Please avoid publicly disclosing the issue until we have had a reasonable opportunity to investigate and deploy a fix (typically within 30 days). We aim to acknowledge every valid report within 72 hours.',
        ],
      },
      {
        id: 'safe-harbor',
        heading: '3. Safe Harbor',
        paragraphs: [
          'We support responsible, good-faith security research. Provided you do not access, alter, or exfiltrate other users’ data, degrade service availability, or conduct social engineering against PraiseTechzw or its clients, we will not pursue legal action against you for testing conducted strictly to help improve security.',
        ],
      },
    ],
    related: ['privacy-policy', 'acceptable-use', 'data-protection'],
  },
  {
    slug: 'accessibility',
    title: 'Accessibility Statement',
    shortTitle: 'Accessibility',
    category: 'Trust & Safety',
    version: '1.1',
    effectiveDate: LEGAL_META.effectiveDate,
    lastUpdated: LEGAL_META.lastReviewed,
    readingTime: '3 min read',
    summary:
      'Our commitment to building an inclusive, keyboard-friendly, reduced-motion-aware web experience targeting WCAG 2.1 Level AA standards.',
    highlights: [
      'Honors system reduced-motion preferences automatically across animations',
      'Full keyboard navigation with visible focus rings and Escape-key modal close',
      'Light and dark themes designed for crisp contrast and legibility',
    ],
    sections: [
      {
        id: 'commitment',
        heading: '1. Commitment to Inclusion',
        paragraphs: [
          `${LEGAL_META.brandName} is committed to ensuring digital accessibility for people of all abilities. We continually improve usability across desktop, tablet, and mobile devices, striving to align with the Web Content Accessibility Guidelines (WCAG) 2.1 Level AA.`,
        ],
      },
      {
        id: 'features',
        heading: '2. Accessibility Features Implemented',
        paragraphs: ['Current measures across this website include:'],
        bullets: [
          'Semantic HTML landmarks, headings, navigation regions, and ARIA dialog/alert roles.',
          'Keyboard-accessible modals, navigation links, consent controls, and Escape-to-dismiss support.',
          'Automatic reduced-motion support via MotionConfig (respecting prefers-reduced-motion).',
          'High-contrast Light and Dark color modes and clear visual focus indicators.',
          'Descriptive alternative text for portfolio artwork and accessible labels on icon buttons.',
        ],
      },
      {
        id: 'feedback',
        heading: '3. Accessibility Feedback',
        paragraphs: [
          `If you encounter an accessibility barrier or need any document (including our CV or a legal policy) in an alternative accessible format, please email ${LEGAL_META.contactEmail}. We welcome feedback and will respond promptly to help resolve the issue.`,
        ],
      },
    ],
    related: ['privacy-policy', 'terms-of-service'],
  },
];

export const LEGAL_SLUG_SET = new Set<LegalPageSlug>(LEGAL_DOCUMENTS.map((d) => d.slug));

export function getLegalDocument(slug: string | null | undefined): LegalDocument {
  const found = LEGAL_DOCUMENTS.find((doc) => doc.slug === slug);
  return found ?? LEGAL_DOCUMENTS[0];
}

export function parseLegalHash(hash: string): LegalPageSlug | null {
  if (!hash || (!hash.startsWith('#legal') && hash !== '#privacy' && hash !== '#terms' && hash !== '#cookies')) {
    return null;
  }
  if (hash === '#privacy') return 'privacy-policy';
  if (hash === '#terms') return 'terms-of-service';
  if (hash === '#cookies') return 'cookie-policy';
  if (hash === '#legal' || hash === '#legal/') return 'privacy-policy';
  const rawSlug = hash.replace(/^#legal\//, '').split('?')[0].split('/')[0] as LegalPageSlug;
  return LEGAL_SLUG_SET.has(rawSlug) ? rawSlug : 'privacy-policy';
}
