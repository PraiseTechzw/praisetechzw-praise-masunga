import React from 'react';
import { Globe, Monitor, Watch, Terminal, FileCode2, ShieldCheck } from 'lucide-react';
import type { PlatformId } from '../data/portfolio';

interface PlatformIconProps {
  platform: PlatformId;
  className?: string;
}

export const PLATFORM_META: Record<
  PlatformId,
  { label: string; colorClass: string; badgeBg: string }
> = {
  android: {
    label: 'Android',
    colorClass: 'text-[#3DDC84]',
    badgeBg: 'bg-[#3DDC84]/12 text-[#3DDC84] border-[#3DDC84]/25',
  },
  linux: {
    label: 'Linux',
    colorClass: 'text-[#FCD34D]',
    badgeBg: 'bg-[#FCD34D]/12 text-[#FDE68A] border-[#FCD34D]/25',
  },
  windows: {
    label: 'Windows',
    colorClass: 'text-[#38BDF8]',
    badgeBg: 'bg-[#38BDF8]/12 text-[#7DD3FC] border-[#38BDF8]/25',
  },
  wearos: {
    label: 'Wear OS',
    colorClass: 'text-[#67E8F9]',
    badgeBg: 'bg-[#67E8F9]/12 text-[#A5F3FC] border-[#67E8F9]/25',
  },
  playstore: {
    label: 'Google Play',
    colorClass: 'text-white',
    badgeBg: 'bg-emerald-500/12 text-emerald-200 border-emerald-400/25',
  },
  desktop: {
    label: 'Desktop',
    colorClass: 'text-[#93C5FD]',
    badgeBg: 'bg-[#93C5FD]/12 text-[#BFDBFE] border-[#93C5FD]/25',
  },
  web: {
    label: 'Web',
    colorClass: 'text-emerald-400',
    badgeBg: 'bg-emerald-500/12 text-emerald-300 border-emerald-400/25',
  },
};

export const AndroidIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M17.523 15.3414a.9375.9375 0 1 1 0-1.875.9375.9375 0 0 1 0 1.875m-11.046 0a.9375.9375 0 1 1 0-1.875.9375.9375 0 0 1 0 1.875m11.4045-6.02 1.9973-3.4592a.416.416 0 0 0-.1521-.5676.416.416 0 0 0-.5676.1521l-2.0223 3.503C15.5902 8.2439 13.8533 7.8508 12 7.8508s-3.5902.3931-5.1367 1.0989L4.841 5.4467a.4161.4161 0 0 0-.5677-.1521.4157.4157 0 0 0-.1521.5676l1.9973 3.4592C2.6889 11.1867.3432 14.6589 0 18.761h24c-.3435-4.1021-2.6892-7.5743-6.1185-9.4396" />
  </svg>
);

export const LinuxIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12 1.75c-2.34 0-3.55 1.85-3.55 4.28 0 .92.1 1.8.06 2.52-.06 1.06-.67 2.08-1.5 3.1-.88 1.08-1.89 2.31-2.04 4.18-.1 1.24.3 2.26.92 2.94-.32.28-.68.58-.82 1.01-.2.61.07 1.28.72 1.56.66.28 1.67.23 2.58.13.79-.09 1.62-.23 2.26-.08.42.1.85.16 1.37.16s.95-.06 1.37-.16c.64-.15 1.47-.01 2.26.08.91.1 1.92.15 2.58-.13.65-.28.92-.95.72-1.56-.14-.43-.5-.73-.82-1.01.62-.68 1.02-1.7.92-2.94-.15-1.87-1.16-3.1-2.04-4.18-.83-1.02-1.44-2.04-1.5-3.1-.04-.72.06-1.6.06-2.52 0-2.43-1.21-4.28-3.55-4.28Zm-1.35 4.2c.46 0 .83.48.83 1.07s-.37 1.07-.83 1.07-.83-.48-.83-1.07.37-1.07.83-1.07Zm2.7 0c.46 0 .83.48.83 1.07s-.37 1.07-.83 1.07-.83-.48-.83-1.07.37-1.07.83-1.07ZM12 8.2c1.1 0 2.02.45 2.02.98 0 .5-.92 1.15-2.02 1.15s-2.02-.65-2.02-1.15c0-.53.92-.98 2.02-.98Zm0 3.05c1.82 0 3.15 1.68 3.25 4.18.08 1.93-.75 3.32-3.25 3.32s-3.33-1.39-3.25-3.32c.1-2.5 1.43-4.18 3.25-4.18Z" />
  </svg>
);

export const WindowsIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M2 4.45 10.22 3.3v7.93H2V4.45Zm9.17-1.28L22 1.65v9.58H11.17V3.17ZM2 12.22h8.22v7.93L2 19v-6.78Zm9.17 0H22v9.58l-10.83-1.52v-8.06Z" />
  </svg>
);

export const PlayStoreIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M3.61 1.814 13.793 12 3.61 22.186a.996.996 0 0 1-.61-.92V2.734a1 1 0 0 1 .61-.92Z"
      fill="#00C3FF"
    />
    <path
      d="m13.793 12 3.694-3.694-12.5-7.185a1.02 1.02 0 0 0-.377-.121L13.793 12Z"
      fill="#00F076"
    />
    <path
      d="m17.487 15.694-3.694-3.694L3.61 22.186c.353.301.87.34 1.377.048l12.5-6.54Z"
      fill="#FF3A44"
    />
    <path
      d="M21.02 10.72 17.487 8.306 13.793 12l3.694 3.694 3.533-2.414c.64-.437.64-2.123 0-2.56Z"
      fill="#FFC900"
    />
  </svg>
);

export const PlatformIcon: React.FC<PlatformIconProps> = ({ platform, className = 'h-3.5 w-3.5' }) => {
  switch (platform) {
    case 'android':
      return <AndroidIcon className={className} />;
    case 'linux':
      return <LinuxIcon className={className} />;
    case 'windows':
      return <WindowsIcon className={className} />;
    case 'playstore':
      return <PlayStoreIcon className={className} />;
    case 'wearos':
      return <Watch className={className} aria-hidden="true" />;
    case 'desktop':
      return <Monitor className={className} aria-hidden="true" />;
    case 'web':
    default:
      return <Globe className={className} aria-hidden="true" />;
  }
};

export type ReleaseAssetKind =
  | 'android'
  | 'linux'
  | 'windows'
  | 'desktop'
  | 'web'
  | 'script'
  | 'checksum';

export interface ClassifiedReleaseAsset {
  kind: ReleaseAssetKind;
  label: string;
  shortLabel: string;
  installHint: string;
  primary: boolean;
}

export function classifyReleaseAsset(fileName: string): ClassifiedReleaseAsset {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.apk')) {
    return {
      kind: 'android',
      label: 'Android APK',
      shortLabel: 'APK',
      installHint: 'Sideload directly on Android phone or tablet',
      primary: true,
    };
  }
  if (lower.endsWith('.aab')) {
    return {
      kind: 'android',
      label: 'Android App Bundle',
      shortLabel: 'AAB',
      installHint: 'Play Store release bundle',
      primary: false,
    };
  }
  if (lower.endsWith('.deb')) {
    return {
      kind: 'linux',
      label: 'Linux (.deb Package)',
      shortLabel: 'DEB',
      installHint: 'Ubuntu, Debian, Linux Mint & Pop!_OS',
      primary: true,
    };
  }
  if (lower.endsWith('.appimage')) {
    return {
      kind: 'linux',
      label: 'Linux (AppImage)',
      shortLabel: 'AppImage',
      installHint: 'Portable executable for most Linux distros',
      primary: true,
    };
  }
  if (lower.endsWith('.rpm')) {
    return {
      kind: 'linux',
      label: 'Linux (.rpm Package)',
      shortLabel: 'RPM',
      installHint: 'Fedora, RHEL, openSUSE & CentOS',
      primary: true,
    };
  }
  if (lower.endsWith('.flatpak') || lower.endsWith('.snap')) {
    const ext = lower.endsWith('.flatpak') ? 'Flatpak' : 'Snap';
    return {
      kind: 'linux',
      label: `Linux (${ext})`,
      shortLabel: ext,
      installHint: `Sandboxed ${ext} package for Linux`,
      primary: true,
    };
  }
  if (
    lower.endsWith('.tar.gz') ||
    lower.endsWith('.tgz') ||
    lower.endsWith('.tar.xz') ||
    lower.endsWith('.tar.bz2') ||
    lower.endsWith('.tar.zst') ||
    lower.endsWith('.tar')
  ) {
    const isWeb =
      /(^|[-_.])(web|webapp|site|dist|html|static|wasm|browser|pages)([-_.]|$)/.test(lower);
    const shortExt = lower.endsWith('.tar.xz')
      ? 'tar.xz'
      : lower.endsWith('.tar.bz2')
        ? 'tar.bz2'
        : lower.endsWith('.tar.zst')
          ? 'tar.zst'
          : lower.endsWith('.tgz')
            ? 'tgz'
            : lower.endsWith('.tar.gz')
              ? 'tar.gz'
              : 'tar';
    if (isWeb) {
      return {
        kind: 'web',
        label: `Web Build (.${shortExt})`,
        shortLabel: 'Web',
        installHint: 'Deployable static web build archive',
        primary: true,
      };
    }
    return {
      kind: 'linux',
      label: `Linux Tarball (.${shortExt})`,
      shortLabel: shortExt,
      installHint: 'Extract and run on Linux distributions',
      primary: true,
    };
  }
  if (lower.endsWith('.zip')) {
    const isWeb =
      /(^|[-_.])(web|webapp|site|dist|html|static|wasm|browser|pages|pwa)([-_.]|$)/.test(lower);
    const isWindows = /(^|[-_.])(win|windows|win64|win32)([-_.]|$)/.test(lower);
    const isLinux = /(^|[-_.])(linux|ubuntu|debian|amd64|x86_64)([-_.]|$)/.test(lower);
    if (isWeb) {
      return {
        kind: 'web',
        label: 'Web Build (.zip)',
        shortLabel: 'Web',
        installHint: 'Static web bundle ready to host or inspect locally',
        primary: true,
      };
    }
    if (isWindows) {
      return {
        kind: 'windows',
        label: 'Windows Portable (.zip)',
        shortLabel: 'Win ZIP',
        installHint: 'Extract and launch on Windows 10/11',
        primary: true,
      };
    }
    if (isLinux) {
      return {
        kind: 'linux',
        label: 'Linux Archive (.zip)',
        shortLabel: 'Linux ZIP',
        installHint: 'Extract and run on Linux',
        primary: true,
      };
    }
    return {
      kind: 'desktop',
      label: 'Release Archive (.zip)',
      shortLabel: 'ZIP',
      installHint: 'Portable build archive',
      primary: true,
    };
  }
  if (lower.endsWith('.sh')) {
    return {
      kind: 'linux',
      label: 'Linux Installer Script',
      shortLabel: 'Script',
      installHint: 'Automated shell setup for Linux Mint / Debian',
      primary: false,
    };
  }
  if (lower.endsWith('.exe') || lower.endsWith('.msi')) {
    return {
      kind: 'windows',
      label: 'Windows Installer',
      shortLabel: lower.endsWith('.msi') ? 'MSI' : 'EXE',
      installHint: 'Direct installer for Windows 10/11',
      primary: true,
    };
  }
  if (lower.endsWith('.bat')) {
    return {
      kind: 'windows',
      label: 'Windows Launcher (.bat)',
      shortLabel: 'BAT',
      installHint: 'Quick launcher companion for Windows',
      primary: false,
    };
  }
  if (lower.endsWith('.jar')) {
    return {
      kind: 'desktop',
      label: 'Cross-Platform Desktop (.jar)',
      shortLabel: 'JAR',
      installHint: 'Runs on Windows, Linux & macOS with Java',
      primary: true,
    };
  }
  if (lower.endsWith('.ps1')) {
    return {
      kind: 'script',
      label: 'Windows PowerShell Script',
      shortLabel: 'PS1',
      installHint: 'Helper setup / firewall utility',
      primary: false,
    };
  }
  return {
    kind: 'checksum',
    label: lower.includes('sha256') ? 'SHA-256 Checksums' : 'Release Info',
    shortLabel: lower.includes('sha256') ? 'SHA256' : 'Info',
    installHint: 'Verify download integrity',
    primary: false,
  };
}

export const AssetKindIcon: React.FC<{
  kind: ReleaseAssetKind;
  className?: string;
}> = ({ kind, className = 'h-4.5 w-4.5' }) => {
  switch (kind) {
    case 'android':
      return <AndroidIcon className={`${className} text-[#3DDC84]`} />;
    case 'linux':
      return <LinuxIcon className={`${className} text-[#FCD34D]`} />;
    case 'windows':
      return <WindowsIcon className={`${className} text-[#38BDF8]`} />;
    case 'web':
      return <Globe className={`${className} text-emerald-400`} aria-hidden="true" />;
    case 'desktop':
      return <Monitor className={`${className} text-[#A78BFA]`} aria-hidden="true" />;
    case 'script':
      return <Terminal className={`${className} text-[#93C5FD]`} aria-hidden="true" />;
    case 'checksum':
    default:
      return <ShieldCheck className={`${className} text-emerald-400`} aria-hidden="true" />;
  }
};

export function pickCardReleaseAssets<T extends { name: string; size: number; browser_download_url: string }>(
  assets: T[],
  maxCount = 3
): Array<T & { meta: ClassifiedReleaseAsset }> {
  const primaries = assets
    .map((asset) => ({ ...asset, meta: classifyReleaseAsset(asset.name) }))
    .filter((entry) => entry.meta.primary);

  const os = detectVisitorOS();
  const priority = (kind: ReleaseAssetKind) => {
    if (os === 'android' && kind === 'android') return 0;
    if (os === 'linux' && kind === 'linux') return 0;
    if (os === 'windows' && (kind === 'windows' || kind === 'desktop')) return 0;
    switch (kind) {
      case 'android':
        return 1;
      case 'linux':
        return 2;
      case 'web':
        return 3;
      case 'windows':
        return 4;
      case 'desktop':
        return 5;
      default:
        return 6;
    }
  };

  primaries.sort((a, b) => priority(a.meta.kind) - priority(b.meta.kind));
  return primaries.slice(0, maxCount);
}

export function detectVisitorOS(): 'android' | 'linux' | 'windows' | 'other' {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('android')) return 'android';
  if (ua.includes('win')) return 'windows';
  if (ua.includes('linux') || ua.includes('x11')) return 'linux';
  return 'other';
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const FileIconPlaceholder: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <FileCode2 className={className} aria-hidden="true" />
);
