import React from 'react';

type LiquidVariant = 'gold' | 'violet';
type LiquidSurface = 'auto' | 'band';

interface BaseProps {
  variant?: LiquidVariant;
  surface?: LiquidSurface;
  className?: string;
  children: React.ReactNode;
}

interface ButtonProps
  extends BaseProps,
    Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'> {
  href?: undefined;
}

interface AnchorProps
  extends BaseProps,
    Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'children'> {
  href: string;
}

type LiquidButtonProps = ButtonProps | AnchorProps;

// Deep, smooth undulating dual wave crests (seamless 2× repeat across 560px)
const WAVE_PATH_A =
  'M0 15 C35 2, 75 28, 140 15 C205 2, 245 28, 280 15 C315 2, 355 28, 420 15 C485 2, 525 28, 560 15 L560 32 L0 32 Z';

const WAVE_PATH_B =
  'M0 16 C55 29, 95 3, 140 16 C185 29, 225 3, 280 16 C335 29, 375 3, 420 16 C465 29, 505 3, 560 16 L560 32 L0 32 Z';

export const LiquidButton: React.FC<LiquidButtonProps> = (props) => {
  const {
    variant = 'gold',
    surface = 'auto',
    className = '',
    children,
    ...rest
  } = props;

  const skinClass =
    variant === 'gold'
      ? surface === 'band'
        ? 'liquid-btn-gold-band'
        : 'liquid-btn-gold-auto'
      : surface === 'band'
      ? 'liquid-btn-violet-band'
      : 'liquid-btn-violet-auto';

  const waveBackColor = variant === 'gold' ? '#FEF08A' : '#DDD6FE';
  const waveFrontColor = variant === 'gold' ? '#FBBF24' : '#A78BFA';
  const bodyClass = variant === 'gold' ? 'liquid-body-gold' : 'liquid-body-violet';

  const innerContent = (
    <>
      {/* Subtle capsule glass rim sheen */}
      <span className="liquid-glass-sheen" aria-hidden="true" />

      {/* Organic rising water-wave chamber (ripples softly at idle, glides smoothly up on hover) */}
      <span className="liquid-fill" aria-hidden="true">
        <span className="liquid-idle-layer">
          <svg
            className="liquid-wave-track liquid-wave-track-b"
            viewBox="0 0 560 32"
            preserveAspectRatio="none"
          >
            <path d={WAVE_PATH_B} fill={waveBackColor} />
          </svg>
          <svg
            className="liquid-wave-track liquid-wave-track-a"
            viewBox="0 0 560 32"
            preserveAspectRatio="none"
          >
            <path d={WAVE_PATH_A} fill={waveFrontColor} />
          </svg>
          <span className={bodyClass} />
        </span>
      </span>

      {/* Translucent rising micro-bubbles inside the liquid during hover fill */}
      <span
        className="liquid-bubble h-1.5 w-1.5 left-[20%]"
        style={{ animationDelay: '0s' }}
        aria-hidden="true"
      />
      <span
        className="liquid-bubble h-2 w-2 left-[46%]"
        style={{ animationDelay: '0.32s' }}
        aria-hidden="true"
      />
      <span
        className="liquid-bubble h-1.5 w-1.5 left-[68%]"
        style={{ animationDelay: '0.6s' }}
        aria-hidden="true"
      />
      <span
        className="liquid-bubble h-1 w-1 left-[82%]"
        style={{ animationDelay: '0.88s' }}
        aria-hidden="true"
      />

      {/* Crisp foreground label & icons */}
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </>
  );

  const classes = `liquid-btn ${skinClass} group inline-flex items-center justify-center rounded-full font-semibold whitespace-nowrap shrink-0 ${className}`;

  if ('href' in props && props.href !== undefined) {
    const anchorProps = rest as React.AnchorHTMLAttributes<HTMLAnchorElement>;
    return (
      <a href={props.href} className={classes} {...anchorProps}>
        {innerContent}
      </a>
    );
  }

  const buttonProps = rest as React.ButtonHTMLAttributes<HTMLButtonElement>;
  return (
    <button
      type={buttonProps.type ?? 'button'}
      className={classes}
      {...buttonProps}
    >
      {innerContent}
    </button>
  );
};
