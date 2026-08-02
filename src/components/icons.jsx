// ─── ICONE SVG INLINE ─────────────────────────────────────────────────────────
// Set coerente stroke 2px, 24×24 viewBox, currentColor. Nessuna dipendenza esterna.

export const Icon = ({ d, size = 20, color = "currentColor", strokeWidth = 2, fill = "none" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color}
    strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
    style={{ display: "block", flexShrink: 0 }} aria-hidden="true">
    {d}
  </svg>
);

export const IconCalendar  = (p) => <Icon {...p} d={<><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>} />;
export const IconMove      = (p) => <Icon {...p} d={<><path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20" /></>} />;
export const IconTrash     = (p) => <Icon {...p} d={<><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></>} />;
export const IconPlus      = (p) => <Icon {...p} d={<path d="M12 5v14M5 12h14" />} />;
export const IconRun       = (p) => <Icon {...p} d={<><circle cx="13" cy="4" r="2" /><path d="M11 6l-2 4 3 2 1 6M9 10l-4 1M12 12l3-1 3 3" /></>} />;
export const IconCopy      = (p) => <Icon {...p} d={<><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>} />;
export const IconDots      = (p) => <Icon {...p} d={<><circle cx="12" cy="5" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="12" cy="19" r="1" /></>} />;
export const IconChart     = (p) => <Icon {...p} d={<><rect x="3" y="13" width="4" height="7" rx="1" /><rect x="10" y="9" width="4" height="11" rx="1" /><rect x="17" y="4" width="4" height="16" rx="1" /></>} />;
export const IconPlusCircle= (p) => <Icon {...p} d={<><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>} />;
export const IconBarcode   = (p) => <Icon {...p} d={<path d="M3 5v14M7 5v14M11 5v10M15 5v14M18 5v10M21 5v14" />} />;
export const IconSave      = (p) => <Icon {...p} d={<><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" /><path d="M17 21v-8H7v8M7 3v5h8" /></>} />;
export const IconHybrid    = (p) => <Icon {...p} d={<><path d="M12 2L2 7l10 5 10-5-10-5z" /><path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" /></>} />;
export const IconBarbell   = (p) => <Icon {...p} d={<><path d="M2 12h2M20 12h2M9 12h6" /><path d="M6 8v8M18 8v8" /><rect x="7" y="5" width="2" height="14" rx="1" /><rect x="15" y="5" width="2" height="14" rx="1" /></>} />;
export const IconDumbbell  = (p) => <Icon {...p} d={<><path d="M6 5v14M18 5v14" /><rect x="4" y="7" width="4" height="10" rx="1" /><rect x="16" y="7" width="4" height="10" rx="1" /><path d="M8 12h8" /></>} />;
export const IconBolt      = (p) => <Icon {...p} d={<path d="M13 2L4.5 13.5H12L11 22l8.5-11.5H12L13 2z" />} />;

// ── Icone attività aerobica (sostituiscono le emoji) ──────────────────────────
export const IconWalk      = (p) => <Icon {...p} d={<><circle cx="13" cy="4" r="2" /><path d="M13 6v6l3 3M13 9l-3 1-1 5M13 12l-1 6" /></>} />;
export const IconBike      = (p) => <Icon {...p} d={<><circle cx="5.5" cy="17.5" r="3.5" /><circle cx="18.5" cy="17.5" r="3.5" /><path d="M15 17.5L12 9l-2 0M12 9l3-2 2 3" /></>} />;
export const IconWaves     = (p) => <Icon {...p} d={<path d="M2 6c2 0 2 2 4 2s2-2 4-2 2 2 4 2 2-2 4-2 2 2 4 2M2 12c2 0 2 2 4 2s2-2 4-2 2 2 4 2 2-2 4-2 2 2 4 2M2 18c2 0 2 2 4 2s2-2 4-2 2 2 4 2 2-2 4-2 2 2 4 2" />} />;
export const IconActivity  = (p) => <Icon {...p} d={<path d="M22 12h-4l-3 9L9 3l-3 9H2" />} />;
export const IconRowing    = (p) => <Icon {...p} d={<><circle cx="6" cy="6" r="2" /><path d="M8 8l3 3 5-2 3 3M11 11l-3 7M16 9l2 9" /></>} />;
// ── Icone dashboard / stato (sostituiscono le emoji) ──────────────────────────
export const IconLoop      = (p) => <Icon {...p} d={<><path d="M17 2l4 4-4 4" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><path d="M7 22l-4-4 4-4" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></>} />;
export const IconTimer     = (p) => <Icon {...p} d={<><circle cx="12" cy="14" r="8" /><path d="M12 14l3-3" /><path d="M9 2h6" /><path d="M12 2v4" /></>} />;
// Fiamma simmetrica con la fiammella interna: a 19px la profondità viene da due
// forme separate, non dai dettagli dentro una sola sagoma (che si chiuderebbero).
export const IconFlame     = (p) => <Icon {...p} d={<>
  <path d="M12 2.7c0 2.2-1.2 3.2-2.6 4.6C7.9 8.8 6.8 10.3 6.8 12.6a5.2 5.2 0 0 0 10.4 0c0-2.6-1.6-4.6-3.2-6.1-.7-.7-1.3-1.5-1.6-2.4" />
  <path d="M12 20.4a2.6 2.6 0 0 0 2.6-2.6c0-1.4-1-2.4-2.6-4-1.6 1.6-2.6 2.6-2.6 4a2.6 2.6 0 0 0 2.6 2.6z" />
</>} />;
export const IconTarget    = (p) => <Icon {...p} d={<><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/></>} />;
export const IconTrendUp   = (p) => <Icon {...p} d={<><path d="M3 17l6-6 4 4 8-8" /><path d="M17 7h4v4" /></>} />;

// ── Icone delle sezioni nel piede di pagina del diario ────────────────────────
// Disegnate per la taglia piccola (19px): poche linee, niente dettagli interni,
// tratto 1.75 passato dal chiamante. Sono separate da quelle generiche perché il
// soggetto qui deve distinguere la sezione, non illustrare il concetto: il
// bilanciere, per dire, è tutta l'app e non direbbe "protocolli".
export const IconAndamento = (p) => <Icon {...p} d={<><path d="M4 5v14h16" /><path d="M7.5 15l3.5-4 3 2.5 4.5-6" /></>} />;
export const IconScheda    = (p) => <Icon {...p} d={<>
  <path d="M9 4.5h6v2H9z" />
  <path d="M9 5.5H6.8A1.8 1.8 0 0 0 5 7.3v11.9A1.8 1.8 0 0 0 6.8 21h10.4a1.8 1.8 0 0 0 1.8-1.8V7.3a1.8 1.8 0 0 0-1.8-1.8H15" />
  <path d="M8.8 11h6.4M8.8 15h4" />
</>} />;
export const IconPulse     = (p) => <Icon {...p} d={<path d="M3 12h3.7l2.1-5.2 3.4 10.4 2.3-5.2H21" />} />;
export const IconEsporta   = (p) => <Icon {...p} d={<>
  <path d="M12 4v9" />
  <path d="M8.5 9.5L12 13l3.5-3.5" />
  <path d="M4.5 16v2.7A1.8 1.8 0 0 0 6.3 20.5h11.4a1.8 1.8 0 0 0 1.8-1.8V16" />
</>} />;
export const IconTrendFlat = (p) => <Icon {...p} d={<path d="M5 12h14" />} />;
export const IconAward     = (p) => <Icon {...p} d={<><circle cx="12" cy="9" r="6" /><path d="M9 14l-1 7 4-2 4 2-1-7" /></>} />;
export const IconCheck     = (p) => <Icon {...p} d={<path d="M20 6L9 17l-5-5" />} />;
export const IconMoon      = (p) => <Icon {...p} d={<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z" />} />;
export const IconChevron   = (p) => <Icon {...p} d={<path d="M6 9l6 6 6-6" />} />;
export const IconClose     = (p) => <Icon {...p} d={<path d="M18 6L6 18M6 6l12 12" />} />;
export const IconPlay      = (p) => <Icon {...p} fill="currentColor" strokeWidth={0} d={<path d="M7 5v14l12-7z" />} />;
export const IconSwap      = (p) => <Icon {...p} d={<><path d="M7 4L3 8l4 4" /><path d="M3 8h14" /><path d="M17 20l4-4-4-4" /><path d="M21 16H7" /></>} />;

// Mappa nome icona cardio → componente (usata da CardioModal/CardioList).
export const cardioIconMap = {
  run: IconRun, walk: IconWalk, bike: IconBike, waves: IconWaves,
  rowing: IconRowing, activity: IconActivity,
};
