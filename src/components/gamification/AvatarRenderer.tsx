import type { AvatarConfig } from '../../types/cockpit';
import { NathinMascotSvg } from '../layout/NathinBanner';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: 'h-7 w-7',
  sm: 'h-10 w-10',
  md: 'h-14 w-14',
  lg: 'h-24 w-24',
  xl: 'h-32 w-32',
};

function CompanionBadge({
  companionId,
  size,
}: {
  companionId: string;
  size: AvatarSize;
}) {
  if (size === 'xs' || size === 'sm') return null;

  const boxSize =
    size === 'xl'
      ? 'h-9 w-9 text-lg -right-2 -bottom-1'
      : size === 'lg'
        ? 'h-7 w-7 text-sm -right-1.5 -bottom-1'
        : 'h-6 w-6 text-xs -right-1 -bottom-1';

  return (
    <div
      className={`animate-float-slow absolute ${boxSize} flex items-center justify-center rounded-full border-2 border-white bg-amber-50 shadow-md dark:border-slate-800 dark:bg-slate-800`}
      title="Dein Begleiter"
    >
      {companionId === 'comp-nathin' ? (
        <NathinMascotSvg className="h-[85%] w-[85%]" />
      ) : companionId === 'comp-sheep' ? (
        <span>🐑</span>
      ) : companionId === 'comp-dove' ? (
        <span>🕊️</span>
      ) : companionId === 'comp-drucki' ? (
        <span>🤖</span>
      ) : companionId === 'comp-owl' ? (
        <span>🦉</span>
      ) : (
        <span>✨</span>
      )}
    </div>
  );
}

export function AvatarRenderer({
  avatar,
  size = 'md',
  showCompanion = false,
  className = '',
}: {
  avatar: AvatarConfig;
  size?: AvatarSize;
  showCompanion?: boolean;
  className?: string;
}) {
  const auraRing =
    avatar.aura === 'aura-sun'
      ? 'ring-2 ring-amber-400/80 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
      : avatar.aura === 'aura-stardust'
        ? 'ring-2 ring-sky-400/80 shadow-[0_0_16px_rgba(56,189,248,0.45)]'
        : avatar.aura === 'aura-rainbow'
          ? 'ring-2 ring-emerald-400 shadow-[0_0_18px_rgba(16,185,129,0.45)]'
          : avatar.aura === 'aura-galaxy'
            ? 'ring-2 ring-violet-400 shadow-[0_0_22px_rgba(139,92,246,0.55)]'
            : 'ring-1 ring-stone-200 dark:ring-slate-700';

  const bgGrad =
    avatar.aura === 'aura-galaxy'
      ? 'from-indigo-950 via-purple-900 to-slate-900'
      : avatar.aura === 'aura-rainbow'
        ? 'from-rose-100 via-amber-100 to-teal-100 dark:from-rose-950/60 dark:via-amber-950/50 dark:to-teal-950/60'
        : avatar.aura === 'aura-stardust'
          ? 'from-sky-100 via-indigo-50 to-cyan-100 dark:from-sky-950 dark:to-indigo-950'
          : avatar.aura === 'aura-sun'
            ? 'from-amber-100 via-yellow-50 to-orange-100 dark:from-amber-950/70 dark:to-orange-950/70'
            : 'from-stone-100 to-stone-200 dark:from-slate-800 dark:to-slate-900';

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${bgGrad} ${auraRing} ${SIZE_CLASSES[size]}`}
      >
        {/* Aura Funkel-Partikel */}
        {avatar.aura === 'aura-stardust' || avatar.aura === 'aura-galaxy' ? (
          <svg
            viewBox="0 0 80 80"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-80"
          >
            <circle cx="14" cy="18" r="1.5" fill="#FDE047" />
            <circle cx="66" cy="20" r="1.8" fill="#38BDF8" />
            <circle cx="64" cy="54" r="1.4" fill="#F472B6" />
            <circle cx="16" cy="58" r="1.3" fill="#A78BFA" />
          </svg>
        ) : null}

        <svg
          viewBox="0 0 80 80"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full"
          aria-label={`Avatar von ${avatar.name}`}
        >
          {/* Heiligenschein / Halo hinter Kopf */}
          {avatar.hat === 'hat-halo' && (
            <ellipse
              cx="40"
              cy="12"
              rx="14"
              ry="3.6"
              stroke="#FBBF24"
              strokeWidth="2.8"
              fill="#FEF08A"
              fillOpacity="0.35"
            />
          )}

          {/* Lange Haare hinter Körper */}
          {avatar.hairStyle === 'long' && (
            <path
              d="M20 34C20 22 60 22 60 34L62 58H18L20 34Z"
              fill={avatar.hairColor}
            />
          )}

          {/* Outfit / Schultern */}
          <path
            d="M14 80C15 62 24 55 40 55C56 55 65 62 66 80H14Z"
            fill={avatar.outfitColor}
          />
          {avatar.outfitStyle === 'hoodie' && (
            <>
              <path
                d="M27 57C31 63 49 63 53 57"
                stroke="#FFFFFF"
                strokeOpacity="0.4"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <line x1="36" y1="62" x2="36" y2="73" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.6" strokeLinecap="round" />
              <line x1="44" y1="62" x2="44" y2="73" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.6" strokeLinecap="round" />
            </>
          )}
          {avatar.outfitStyle === 'shirt' && (
            <>
              <polygon points="32,56 40,65 48,56" fill="#FFFFFF" fillOpacity="0.9" />
              <polygon points="38.5,63 41.5,63 42.5,77 37.5,77" fill="#F59E0B" />
            </>
          )}
          {avatar.outfitStyle === 'jacket' && (
            <>
              <path d="M31 56L37 80H43L49 56" fill="#FFFFFF" fillOpacity="0.88" />
              <path d="M27 57L34 73" stroke="#0F172A" strokeOpacity="0.25" strokeWidth="2" />
              <path d="M53 57L46 73" stroke="#0F172A" strokeOpacity="0.25" strokeWidth="2" />
            </>
          )}
          {avatar.outfitStyle === 'cosmic' && (
            <>
              <path d="M23 64H57" stroke="#38BDF8" strokeWidth="2.4" />
              <circle cx="40" cy="71" r="3.5" fill="#FDE047" />
            </>
          )}

          {/* Hals */}
          <rect x="34.5" y="47" width="11" height="11" rx="4" fill={avatar.skinTone} />

          {/* Ohren */}
          <circle cx="22.5" cy="36" r="3.8" fill={avatar.skinTone} />
          <circle cx="57.5" cy="36" r="3.8" fill={avatar.skinTone} />

          {/* Kopf */}
          <rect x="23" y="19" width="34" height="33" rx="16" fill={avatar.skinTone} />

          {/* Haare */}
          {avatar.hairStyle === 'short' && (
            <path
              d="M22 33C22 19 30 14 40 14C50 14 58 19 58 33C55 26 48 23 40 23C32 23 25 26 22 33Z"
              fill={avatar.hairColor}
            />
          )}
          {avatar.hairStyle === 'curly' && (
            <g fill={avatar.hairColor}>
              <circle cx="26" cy="23" r="6" />
              <circle cx="33" cy="18" r="6.5" />
              <circle cx="42" cy="17" r="6.5" />
              <circle cx="50" cy="19" r="6" />
              <circle cx="55" cy="25" r="5" />
              <circle cx="24" cy="28" r="4.5" />
            </g>
          )}
          {avatar.hairStyle === 'parted' && (
            <path
              d="M22 34C21 19 31 14 42 14C52 14 59 21 58 34C54 25 46 24 38 25C31 26 27 29 22 34Z"
              fill={avatar.hairColor}
            />
          )}
          {avatar.hairStyle === 'spiky' && (
            <path
              d="M22 32L24 18L31 22L36 12L42 20L49 13L52 22L58 19L57 32C52 25 46 23 40 23C33 23 27 26 22 32Z"
              fill={avatar.hairColor}
            />
          )}
          {avatar.hairStyle === 'long' && (
            <path
              d="M22 33C22 19 31 14 40 14C49 14 58 19 58 33C54 25 46 22 40 22C34 22 26 25 22 33Z"
              fill={avatar.hairColor}
            />
          )}
          {avatar.hairStyle === 'bun' && (
            <>
              <circle cx="40" cy="11" r="6.5" fill={avatar.hairColor} />
              <path
                d="M22 32C22 19 31 15 40 15C49 15 58 19 58 32C54 25 47 23 40 23C33 23 26 25 22 32Z"
                fill={avatar.hairColor}
              />
            </>
          )}

          {/* Augen */}
          {avatar.expression === 'joy' ? (
            <>
              <path d="M30 35C31.2 32.8 34.8 32.8 36 35" stroke="#1C1917" strokeWidth="2.1" strokeLinecap="round" />
              <path d="M44 35C45.2 32.8 48.8 32.8 50 35" stroke="#1C1917" strokeWidth="2.1" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="33" cy="35" r="2.2" fill="#1C1917" />
              <circle cx="47" cy="35" r="2.2" fill="#1C1917" />
              <circle cx="33.7" cy="34.2" r="0.7" fill="#FFFFFF" />
              <circle cx="47.7" cy="34.2" r="0.7" fill="#FFFFFF" />
            </>
          )}

          {/* Brille */}
          {avatar.glasses === 'classic' && (
            <g stroke="#1C1917" strokeWidth="1.7" fill="#FFFFFF" fillOpacity="0.18">
              <rect x="27.5" y="31" width="10.5" height="7.5" rx="2.5" />
              <rect x="42" y="31" width="10.5" height="7.5" rx="2.5" />
              <line x1="38" y1="34.5" x2="42" y2="34.5" />
            </g>
          )}
          {avatar.glasses === 'sunglasses' && (
            <g>
              <rect x="27" y="31" width="11" height="7.5" rx="2.5" fill="#0F172A" />
              <rect x="42" y="31" width="11" height="7.5" rx="2.5" fill="#0F172A" />
              <line x1="38" y1="34.2" x2="42" y2="34.2" stroke="#0F172A" strokeWidth="2" />
              <line x1="29" y1="33" x2="32.5" y2="33" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1.2" strokeLinecap="round" />
              <line x1="44" y1="33" x2="47.5" y2="33" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          )}

          {/* Wangen-Wärme */}
          <circle cx="28" cy="40" r="2.2" fill="#FB7185" fillOpacity="0.32" />
          <circle cx="52" cy="40" r="2.2" fill="#FB7185" fillOpacity="0.32" />

          {/* Mund */}
          {avatar.expression === 'focus' ? (
            <path d="M35.5 43.5H44.5" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round" />
          ) : avatar.expression === 'joy' ? (
            <path d="M34 41.5C36 46 44 46 46 41.5Z" fill="#BE123C" />
          ) : (
            <path d="M35 42C37 45 43 45 45 42" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round" />
          )}

          {/* Hüte */}
          {avatar.hat === 'hat-straw' && (
            <g>
              <ellipse cx="40" cy="21" rx="22" ry="4.5" fill="#FDE68A" stroke="#B45309" strokeWidth="1.4" />
              <path d="M28 20C29 11 51 11 52 20H28Z" fill="#FCD34D" stroke="#B45309" strokeWidth="1.4" />
              <path d="M28 18H52" stroke="#DC2626" strokeWidth="2.5" />
            </g>
          )}
          {avatar.hat === 'hat-cap' && (
            <g>
              <path d="M23 22C24 12 53 12 55 22H23Z" fill="#0284C7" />
              <path d="M40 20H62C62 23 55 24 44 23" fill="#0369A1" />
            </g>
          )}
          {avatar.hat === 'hat-crown' && (
            <polygon
              points="26,20 28,9 34,15 40,7 46,15 52,9 54,20"
              fill="#FBBF24"
              stroke="#B45309"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          )}
          {avatar.hat === 'hat-visor' && (
            <g>
              <circle cx="40" cy="34" r="21" stroke="#38BDF8" strokeWidth="2" fill="#38BDF8" fillOpacity="0.14" />
              <path d="M25 22C32 18 48 18 55 22" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round" />
            </g>
          )}
        </svg>
      </div>

      {showCompanion && <CompanionBadge companionId={avatar.companion} size={size} />}
    </div>
  );
}
