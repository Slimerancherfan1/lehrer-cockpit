import type { BuildingKindId } from '../../types/cockpit';

export function WorldBuildingSvg({
  kind,
  level = 1,
  className = 'h-14 w-14',
}: {
  kind: BuildingKindId;
  level?: 1 | 2 | 3;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Schatten auf Wiese */}
      <ellipse cx="32" cy="57" rx="22" ry="4.5" fill="#000000" fillOpacity="0.14" />

      {kind === 'weizenfeld' && (
        <g>
          <rect x="10" y="42" width="44" height="14" rx="5" fill="#92400E" />
          <path d="M16 46V24M24 46V20M32 46V18M40 46V20M48 46V24" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          <circle cx="16" cy="22" r="3" fill="#FDE047" />
          <circle cx="24" cy="18" r="3.2" fill="#FDE047" />
          <circle cx="32" cy="16" r="3.5" fill="#FACC15" />
          <circle cx="40" cy="18" r="3.2" fill="#FDE047" />
          <circle cx="48" cy="22" r="3" fill="#FDE047" />
        </g>
      )}

      {kind === 'apfelhain' && (
        <g>
          <rect x="28" y="34" width="8" height="21" rx="3" fill="#78350F" />
          <circle cx="32" cy="24" r="16" fill="#16A34A" />
          <circle cx="22" cy="27" r="9" fill="#22C55E" />
          <circle cx="42" cy="27" r="9" fill="#15803D" />
          <circle cx="24" cy="23" r="3" fill="#EF4444" />
          <circle cx="36" cy="18" r="3" fill="#EF4444" />
          <circle cx="41" cy="28" r="2.8" fill="#EF4444" />
          <circle cx="29" cy="30" r="2.6" fill="#F87171" />
        </g>
      )}

      {kind === 'bienenstock' && (
        <g>
          <rect x="29" y="42" width="6" height="14" fill="#78350F" />
          <ellipse cx="32" cy="35" rx="14" ry="7" fill="#D97706" />
          <ellipse cx="32" cy="27" rx="12" ry="6" fill="#F59E0B" />
          <ellipse cx="32" cy="20" rx="8.5" ry="4.5" fill="#FBBF24" />
          <circle cx="32" cy="34" r="3" fill="#451A03" />
          <circle cx="48" cy="18" r="2.5" fill="#FDE047" />
          <circle cx="17" cy="22" r="2.2" fill="#FDE047" />
        </g>
      )}

      {kind === 'schafweide' && (
        <g>
          <path d="M10 48H54M14 40H50" stroke="#A16207" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="16" y1="36" x2="16" y2="54" stroke="#78350F" strokeWidth="3" />
          <line x1="48" y1="36" x2="48" y2="54" stroke="#78350F" strokeWidth="3" />
          {/* Schäfchen */}
          <circle cx="30" cy="40" r="8" fill="#FFFFFF" />
          <circle cx="37" cy="39" r="7" fill="#F8FAFC" />
          <circle cx="24" cy="39" r="5" fill="#1E293B" />
          <line x1="28" y1="47" x2="28" y2="54" stroke="#1E293B" strokeWidth="2.2" />
          <line x1="38" y1="47" x2="38" y2="54" stroke="#1E293B" strokeWidth="2.2" />
        </g>
      )}

      {kind === 'bauernhaus' && (
        <g>
          <rect x="15" y="28" width="34" height="27" rx="2" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.5" />
          <polygon points="10,30 32,11 54,30" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.5" />
          <rect x="27" y="38" width="10" height="17" rx="1.5" fill="#78350F" />
          <rect x="19" y="34" width="6" height="6" rx="1" fill="#38BDF8" />
          <rect x="39" y="34" width="6" height="6" rx="1" fill="#38BDF8" />
          <rect x="42" y="12" width="5" height="9" fill="#991B1B" />
        </g>
      )}

      {kind === 'windmuehle' && (
        <g>
          <polygon points="22,55 27,20 37,20 42,55" fill="#F5F5F4" stroke="#57534E" strokeWidth="1.5" />
          <polygon points="25,21 32,11 39,21" fill="#B45309" />
          <rect x="29" y="42" width="6" height="13" rx="1" fill="#78350F" />
          <g className="origin-[32px_23px] animate-spin-slow">
            <line x1="32" y1="5" x2="32" y2="41" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="14" y1="23" x2="50" y2="23" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="33" y="7" width="5" height="11" fill="#FDE68A" fillOpacity="0.9" />
            <rect x="26" y="28" width="5" height="11" fill="#FDE68A" fillOpacity="0.9" />
            <rect x="37" y="18" width="11" height="5" fill="#FDE68A" fillOpacity="0.9" />
            <rect x="16" y="24" width="11" height="5" fill="#FDE68A" fillOpacity="0.9" />
          </g>
          <circle cx="32" cy="23" r="3" fill="#451A03" />
        </g>
      )}

      {kind === 'gebetskapelle' && (
        <g>
          <rect x="18" y="30" width="28" height="25" rx="2" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.5" />
          <polygon points="15,31 32,14 49,31" fill="#0369A1" />
          {/* Kreuz */}
          <line x1="32" y1="4" x2="32" y2="15" stroke="#FBBF24" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="27.5" y1="8.5" x2="36.5" y2="8.5" stroke="#FBBF24" strokeWidth="2.6" strokeLinecap="round" />
          {/* Leuchtendes Buntglas-Fenster */}
          <path d="M28 55V42C28 39 36 39 36 42V55H28Z" fill="#78350F" />
          <circle cx="32" cy="25" r="3.5" fill="#FDE047" />
        </g>
      )}

      {kind === 'olivenbaum' && (
        <g>
          <path d="M29 55C29 44 26 39 24 33M35 55C35 44 38 39 40 33" stroke="#78350F" strokeWidth="4.5" strokeLinecap="round" />
          <ellipse cx="32" cy="24" rx="19" ry="12" fill="#4D7C0F" />
          <ellipse cx="22" cy="27" rx="10" ry="7" fill="#65A30D" />
          <ellipse cx="42" cy="27" rx="10" ry="7" fill="#3F6212" />
          <circle cx="25" cy="23" r="2" fill="#BEF264" />
          <circle cx="37" cy="20" r="2" fill="#BEF264" />
        </g>
      )}

      {kind === 'lagerfeuer' && (
        <g>
          <line x1="16" y1="53" x2="48" y2="45" stroke="#78350F" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="48" y1="53" x2="16" y2="45" stroke="#92400E" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M32 16C39 26 44 33 41 43C38 49 26 49 23 43C20 33 26 25 32 16Z" fill="#F97316" />
          <path d="M32 25C36 31 38 36 36 42C34 45 30 45 28 42C26 36 29 31 32 25Z" fill="#FDE047" />
        </g>
      )}

      {kind === 'wasserfall' && (
        <g>
          <polygon points="10,54 20,20 44,20 54,54" fill="#64748B" />
          <path d="M25 22H39L43 53H21L25 22Z" fill="#38BDF8" />
          <path d="M29 24V51M35 24V51" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 3" />
          <ellipse cx="32" cy="54" rx="18" ry="4" fill="#0EA5E9" fillOpacity="0.7" />
        </g>
      )}

      {kind === 'drucker_werkstatt' && (
        <g>
          <rect x="14" y="25" width="36" height="24" rx="4" fill="#334155" />
          <rect x="21" y="13" width="22" height="14" rx="2" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          <line x1="25" y1="18" x2="39" y2="18" stroke="#0EA5E9" strokeWidth="2" />
          <line x1="25" y1="22" x2="35" y2="22" stroke="#64748B" strokeWidth="2" />
          <rect x="20" y="38" width="24" height="16" rx="2" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <circle cx="44" cy="31" r="2.5" fill="#22C55E" />
          <circle cx="38" cy="31" r="2.5" fill="#FBBF24" />
        </g>
      )}

      {kind === 'observatorium' && (
        <g>
          <rect x="18" y="32" width="28" height="23" rx="3" fill="#4338CA" />
          <path d="M17 33C17 19 47 19 47 33H17Z" fill="#818CF8" />
          <line x1="36" y1="24" x2="52" y2="10" stroke="#FDE047" strokeWidth="5" strokeLinecap="round" />
          <circle cx="53" cy="9" r="2.5" fill="#FEF08A" />
          <rect x="28" y="42" width="8" height="13" rx="1" fill="#1E1B4B" />
        </g>
      )}

      {kind === 'kristall_gewaechshaus' && (
        <g>
          <polygon points="14,54 14,30 32,15 50,30 50,54" fill="#67E8F9" fillOpacity="0.45" stroke="#0891B2" strokeWidth="2" />
          <polygon points="32,24 39,40 32,50 25,40" fill="#A855F7" />
          <polygon points="32,24 39,40 32,50" fill="#C084FC" />
          <circle cx="21" cy="24" r="2" fill="#FDE047" />
          <circle cx="44" cy="23" r="2" fill="#FDE047" />
        </g>
      )}

      {kind === 'leuchtturm' && (
        <g>
          <polygon points="24,55 27,20 37,20 40,55" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
          <polygon points="25.5,38 38.5,38 37.8,31 26.2,31" fill="#EF4444" />
          <rect x="26" y="14" width="12" height="7" rx="1" fill="#FDE047" />
          <polygon points="24,14 32,7 40,14" fill="#DC2626" />
          <polygon points="38,17 60,11 60,23" fill="#FEF08A" fillOpacity="0.55" />
        </g>
      )}

      {kind === 'bibliothek' && (
        <g>
          <rect x="14" y="25" width="36" height="30" rx="2" fill="#B45309" />
          <polygon points="10,26 32,12 54,26" fill="#0F766E" />
          <rect x="20" y="31" width="5" height="18" rx="1" fill="#FDE047" />
          <rect x="26" y="33" width="5" height="16" rx="1" fill="#38BDF8" />
          <rect x="32" y="30" width="5" height="19" rx="1" fill="#F43F5E" />
          <rect x="38" y="32" width="5" height="17" rx="1" fill="#4ADE80" />
        </g>
      )}

      {kind === 'raumhafen' && (
        <g>
          <rect x="12" y="48" width="40" height="7" rx="3" fill="#334155" />
          <path d="M32 7C39 16 41 28 39 42H25C23 28 25 16 32 7Z" fill="#E2E8F0" stroke="#475569" strokeWidth="1.5" />
          <polygon points="25,35 17,45 25,42" fill="#EF4444" />
          <polygon points="39,35 47,45 39,42" fill="#EF4444" />
          <circle cx="32" cy="23" r="4" fill="#38BDF8" />
          <polygon points="28,42 36,42 32,53" fill="#F59E0B" />
        </g>
      )}

      {/* Level-Sterne oben rechts */}
      {level > 1 && (
        <g>
          <rect x="40" y="2" width="22" height="12" rx="6" fill="#F59E0B" />
          <text
            x="51"
            y="11"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="8"
            fontWeight="bold"
          >
            {level === 3 ? 'Lv3' : 'Lv2'}
          </text>
        </g>
      )}
    </svg>
  );
}
