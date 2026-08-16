/**
 * i18n Foundation — Haki Navigator
 * ─────────────────────────────────
 * Lightweight, data-driven internationalisation layer.
 *
 * Design principles (from CKM spec):
 * 1. Every CKM entity carries a `translations` JSON column with shape:
 *    { "sw": { "name": "...", "description": "..." }, "fr": { ... } }
 * 2. The active locale is stored in the user's profile (preferredLanguage).
 * 3. UI strings are defined in locale bundles here; entity content is resolved
 *    from the `translations` column at render time.
 * 4. Fallback chain: requested locale → "en" → raw value.
 *
 * Supported locales (Phase 21 foundation):
 *   en  — English (default)
 *   sw  — Kiswahili (Kenya national language)
 *   fr  — French (for East African expansion: Rwanda, DRC, Burundi)
 *   so  — Somali (Kenya coastal and refugee communities)
 *
 * Usage:
 *   const { t, locale, setLocale } = useI18n();
 *   t("nav.home")           → "Home" | "Nyumbani"
 *   tEntity(org, "name")    → org.translations?.sw?.name ?? org.name
 */

export type SupportedLocale = "en" | "sw" | "fr" | "so";

export const SUPPORTED_LOCALES: { code: SupportedLocale; label: string; nativeLabel: string }[] = [
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "sw", label: "Kiswahili", nativeLabel: "Kiswahili" },
  { code: "fr", label: "French", nativeLabel: "Français" },
  { code: "so", label: "Somali", nativeLabel: "Soomaali" },
];

// ─── UI String Bundles ────────────────────────────────────────────────────────

type Bundle = Record<string, string>;

const bundles: Record<SupportedLocale, Bundle> = {
  en: {
    "nav.home": "Home",
    "nav.navigate": "Get Help",
    "nav.participation": "Public Participation",
    "nav.notices": "Notices",
    "nav.directory": "Business Directory",
    "nav.journeys": "My Journeys",
    "nav.opportunities": "Opportunities",
    "nav.knowledge": "Knowledge Base",
    "nav.emergency": "Emergency",
    "nav.profile": "Profile",
    "nav.search": "Search",
    "nav.offline": "Offline Packs",
    "home.hero.title": "Navigate Kenya's systems with confidence",
    "home.hero.subtitle": "Get step-by-step guidance for government services, legal rights, healthcare, and more.",
    "home.hero.cta": "Get Help Now",
    "home.trail.title": "Pick up where you left off",
    "home.trail.blocked": "You have a blocked step — let's get you unstuck",
    "home.trail.continue": "Continue",
    "home.trail.retry": "Retry Step",
    "home.trail.viewAll": "View all",
    "journey.start": "Start This Process",
    "journey.complete": "Journey Complete",
    "journey.blocked": "Step Blocked",
    "journey.blocked.report": "Report Blocked",
    "journey.blocked.clear": "Mark Resolved",
    "journey.whatsNext": "What's Next?",
    "journey.share": "Share",
    "journey.notify": "Notify me",
    "journey.mute": "Mute",
    "workflow.startProcess": "Start This Process",
    "workflow.citizenRights": "If You Are Refused or Treated Unfairly",
    "workflow.completionCriteria": "How You Know You Are Done",
    "workflow.successIndicators": "Signs of Success",
    "workflow.riskIndicators": "Warning Signs",
    "org.startWorkflow": "Get Help With This Organisation",
    "org.locations": "Offices & Locations",
    "org.contacts": "Contacts",
    "org.workflows": "Related Processes",
    "org.laws": "Governing Laws",
    "knowledge.title": "Knowledge Base",
    "knowledge.subtitle": "Browse organisations, workflows, laws, and articles",
    "search.placeholder": "Search for anything...",
    "search.noResults": "No results found",
    "emergency.title": "Emergency Help",
    "emergency.call": "Call Now",
    "offline.title": "Offline Packs",
    "offline.download": "Download",
    "offline.downloaded": "Downloaded",
    "common.back": "Back",
    "common.share": "Share",
    "common.loading": "Loading...",
    "common.error": "Something went wrong",
    "common.notFound": "Not found",
    "common.save": "Save",
    "common.cancel": "Cancel",
    "common.confirm": "Confirm",
    "common.close": "Close",
    "common.viewAll": "View all",
    "common.learnMore": "Learn more",
  },
  sw: {
    "nav.home": "Nyumbani",
    "nav.navigate": "Pata Msaada",
    "nav.participation": "Ushiriki wa Umma",
    "nav.notices": "Matangazo",
    "nav.directory": "Orodha ya Biashara",
    "nav.journeys": "Safari Zangu",
    "nav.opportunities": "Fursa",
    "nav.knowledge": "Maktaba ya Maarifa",
    "nav.emergency": "Dharura",
    "nav.profile": "Wasifu",
    "nav.search": "Tafuta",
    "nav.offline": "Pakiti za Nje ya Mtandao",
    "home.hero.title": "Pita mifumo ya Kenya kwa ujasiri",
    "home.hero.subtitle": "Pata mwongozo wa hatua kwa hatua kwa huduma za serikali, haki za kisheria, afya, na zaidi.",
    "home.hero.cta": "Pata Msaada Sasa",
    "home.trail.title": "Endelea ulipoacha",
    "home.trail.blocked": "Una hatua iliyozuiwa — hebu tukusaidie",
    "home.trail.continue": "Endelea",
    "home.trail.retry": "Jaribu Tena",
    "home.trail.viewAll": "Tazama zote",
    "journey.start": "Anza Mchakato Huu",
    "journey.complete": "Safari Imekamilika",
    "journey.blocked": "Hatua Imezuiwa",
    "journey.blocked.report": "Ripoti Kizuizi",
    "journey.blocked.clear": "Weka Alama ya Kutatuliwa",
    "journey.whatsNext": "Kinachofuata?",
    "journey.share": "Shiriki",
    "journey.notify": "Niarifu",
    "journey.mute": "Zima",
    "workflow.startProcess": "Anza Mchakato Huu",
    "workflow.citizenRights": "Ukikataliwa au Kuhudumiwa Vibaya",
    "workflow.completionCriteria": "Jinsi Unavyojua Umekwisha",
    "workflow.successIndicators": "Dalili za Mafanikio",
    "workflow.riskIndicators": "Ishara za Onyo",
    "org.startWorkflow": "Pata Msaada na Shirika Hili",
    "org.locations": "Ofisi na Maeneo",
    "org.contacts": "Mawasiliano",
    "org.workflows": "Michakato Inayohusiana",
    "org.laws": "Sheria Zinazosimamia",
    "knowledge.title": "Maktaba ya Maarifa",
    "knowledge.subtitle": "Vinjari mashirika, michakato, sheria, na makala",
    "search.placeholder": "Tafuta chochote...",
    "search.noResults": "Hakuna matokeo",
    "emergency.title": "Msaada wa Dharura",
    "emergency.call": "Piga Simu Sasa",
    "offline.title": "Pakiti za Nje ya Mtandao",
    "offline.download": "Pakua",
    "offline.downloaded": "Imepakiwa",
    "common.back": "Rudi",
    "common.share": "Shiriki",
    "common.loading": "Inapakia...",
    "common.error": "Kuna tatizo",
    "common.notFound": "Haikupatikana",
    "common.save": "Hifadhi",
    "common.cancel": "Ghairi",
    "common.confirm": "Thibitisha",
    "common.close": "Funga",
    "common.viewAll": "Tazama zote",
    "common.learnMore": "Jifunze zaidi",
  },
  fr: {
    "nav.home": "Accueil",
    "nav.navigate": "Obtenir de l'aide",
    "nav.participation": "Participation publique",
    "nav.notices": "Avis",
    "nav.directory": "Répertoire des entreprises",
    "nav.journeys": "Mes démarches",
    "nav.opportunities": "Opportunités",
    "nav.knowledge": "Base de connaissances",
    "nav.emergency": "Urgence",
    "nav.profile": "Profil",
    "nav.search": "Rechercher",
    "nav.offline": "Packs hors ligne",
    "home.hero.title": "Naviguez les systèmes du Kenya en toute confiance",
    "home.hero.subtitle": "Obtenez des conseils étape par étape pour les services gouvernementaux, les droits légaux, la santé, et plus encore.",
    "home.hero.cta": "Obtenir de l'aide maintenant",
    "home.trail.title": "Reprendre là où vous vous êtes arrêté",
    "home.trail.blocked": "Vous avez une étape bloquée — aidons-vous",
    "home.trail.continue": "Continuer",
    "home.trail.retry": "Réessayer",
    "home.trail.viewAll": "Voir tout",
    "journey.start": "Démarrer ce processus",
    "journey.complete": "Démarche terminée",
    "journey.blocked": "Étape bloquée",
    "journey.blocked.report": "Signaler le blocage",
    "journey.blocked.clear": "Marquer comme résolu",
    "journey.whatsNext": "Et ensuite?",
    "journey.share": "Partager",
    "journey.notify": "Me notifier",
    "journey.mute": "Désactiver",
    "workflow.startProcess": "Démarrer ce processus",
    "workflow.citizenRights": "Si vous êtes refusé ou mal traité",
    "workflow.completionCriteria": "Comment savoir que vous avez terminé",
    "workflow.successIndicators": "Signes de succès",
    "workflow.riskIndicators": "Signaux d'avertissement",
    "org.startWorkflow": "Obtenir de l'aide avec cette organisation",
    "org.locations": "Bureaux et emplacements",
    "org.contacts": "Contacts",
    "org.workflows": "Processus associés",
    "org.laws": "Lois applicables",
    "knowledge.title": "Base de connaissances",
    "knowledge.subtitle": "Parcourir les organisations, processus, lois et articles",
    "search.placeholder": "Rechercher n'importe quoi...",
    "search.noResults": "Aucun résultat trouvé",
    "emergency.title": "Aide d'urgence",
    "emergency.call": "Appeler maintenant",
    "offline.title": "Packs hors ligne",
    "offline.download": "Télécharger",
    "offline.downloaded": "Téléchargé",
    "common.back": "Retour",
    "common.share": "Partager",
    "common.loading": "Chargement...",
    "common.error": "Une erreur s'est produite",
    "common.notFound": "Introuvable",
    "common.save": "Enregistrer",
    "common.cancel": "Annuler",
    "common.confirm": "Confirmer",
    "common.close": "Fermer",
    "common.viewAll": "Voir tout",
    "common.learnMore": "En savoir plus",
  },
  so: {
    "nav.home": "Bogga Hore",
    "nav.navigate": "Hel Caawimo",
    "nav.participation": "Ka-qaybgalka Dadweynaha",
    "nav.notices": "Ogeysiisyo",
    "nav.directory": "Hagaha Ganacsiga",
    "nav.journeys": "Socdaalladayda",
    "nav.opportunities": "Fursadaha",
    "nav.knowledge": "Xarunta Aqoonta",
    "nav.emergency": "Xaaladda Degdegga ah",
    "nav.profile": "Xogta Shakhsiga",
    "nav.search": "Raadi",
    "nav.offline": "Xirmada Offline-ka",
    "home.hero.title": "U dhex mari nidaamyada Kenya si kalsooni leh",
    "home.hero.subtitle": "Hel tilmaamo talaabo-talaabo ah oo ku saabsan adeegyada dowladda, xuquuqda sharciga, caafimaadka, iyo wax badan.",
    "home.hero.cta": "Hel Caawimaad Hadda",
    "home.trail.title": "Sii wad halkaad ka joogtay",
    "home.trail.blocked": "Waxaad leedahay tallaabo xidid ah — aynu kaa caawino",
    "home.trail.continue": "Sii wad",
    "home.trail.retry": "Isku day mar kale",
    "home.trail.viewAll": "Arag dhammaan",
    "journey.start": "Bilow Habkan",
    "journey.complete": "Safarku Waa Dhamaaday",
    "journey.blocked": "Tallaabada Waa Xidid",
    "journey.blocked.report": "Soo Sheeg Xididka",
    "journey.blocked.clear": "Calaamadee Xalka",
    "journey.whatsNext": "Maxaa Xiga?",
    "journey.share": "La wadaag",
    "journey.notify": "I ogeysiiso",
    "journey.mute": "Aamusi",
    "workflow.startProcess": "Bilow Habkan",
    "workflow.citizenRights": "Haddaad Diibaataysay ama Xun La Dhaqmay",
    "workflow.completionCriteria": "Sida Aad U Garanayso Inaad Dhamaysay",
    "workflow.successIndicators": "Calaamadaha Guusha",
    "workflow.riskIndicators": "Calaamadaha Digniinta",
    "org.startWorkflow": "Hel Caawimaad Hay'addan",
    "org.locations": "Xafiisyada & Goobaha",
    "org.contacts": "Xiriirka",
    "org.workflows": "Hababka La Xiriira",
    "org.laws": "Sharciyada Xukuma",
    "knowledge.title": "Xarunta Aqoonta",
    "knowledge.subtitle": "Raadi hay'adaha, hababka, sharciyada, iyo maqaalada",
    "search.placeholder": "Raadi wax kasta...",
    "search.noResults": "Natiijo lama helin",
    "emergency.title": "Caawimaadda Degdegga ah",
    "emergency.call": "Wac Hadda",
    "offline.title": "Xirmada Offline-ka",
    "offline.download": "Soo dejiso",
    "offline.downloaded": "La soo dejiyay",
    "common.back": "Dib u noqo",
    "common.share": "La wadaag",
    "common.loading": "Waa la rarayo...",
    "common.error": "Wax khalad ah ayaa dhacay",
    "common.notFound": "Lama helin",
    "common.save": "Kaydi",
    "common.cancel": "Jooji",
    "common.confirm": "Xaqiiji",
    "common.close": "Xidh",
    "common.viewAll": "Arag dhammaan",
    "common.learnMore": "Wax badan baro",
  },
};

// ─── Locale detection ─────────────────────────────────────────────────────────

const LOCALE_KEY = "haki_locale";

export function getStoredLocale(): SupportedLocale {
  if (typeof window === "undefined") return "en";
  const stored = localStorage.getItem(LOCALE_KEY) as SupportedLocale | null;
  if (stored && bundles[stored]) return stored;
  // Browser language detection
  const browser = navigator.language?.split("-")[0] as SupportedLocale;
  if (browser && bundles[browser]) return browser;
  return "en";
}

export function setStoredLocale(locale: SupportedLocale): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(LOCALE_KEY, locale);
  }
}

// ─── Translation functions ────────────────────────────────────────────────────

/**
 * Translate a UI string key for the given locale.
 * Falls back to English, then returns the key itself.
 */
export function translate(key: string, locale: SupportedLocale): string {
  return bundles[locale]?.[key] ?? bundles.en?.[key] ?? key;
}

/**
 * Translate a field on a CKM entity using its `translations` JSON column.
 * Falls back to the entity's own field value.
 *
 * @example
 *   translateEntity(org, "name", "sw") → "Idara ya Uhamiaji"
 */
export function translateEntity(
  entity: Record<string, unknown> & { translations?: unknown },
  field: string,
  locale: SupportedLocale
): string {
  if (locale === "en") {
    return (entity[field] as string) ?? "";
  }
  const translations = entity.translations as Record<string, Record<string, string>> | null | undefined;
  return translations?.[locale]?.[field] ?? (entity[field] as string) ?? "";
}

// ─── React hook ───────────────────────────────────────────────────────────────

import { useState, useCallback, useEffect } from "react";

export function useI18n() {
  const [locale, setLocaleState] = useState<SupportedLocale>(getStoredLocale);

  const setLocale = useCallback((newLocale: SupportedLocale) => {
    setStoredLocale(newLocale);
    setLocaleState(newLocale);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent<SupportedLocale>("haki:locale-change", { detail: newLocale }));
    }
  }, []);

  useEffect(() => {
    const syncLocale = (nextLocale: SupportedLocale) => {
      if (bundles[nextLocale]) setLocaleState(nextLocale);
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === LOCALE_KEY && event.newValue) syncLocale(event.newValue as SupportedLocale);
    };
    const handleLocaleChange = (event: Event) => {
      syncLocale((event as CustomEvent<SupportedLocale>).detail);
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener("haki:locale-change", handleLocaleChange);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("haki:locale-change", handleLocaleChange);
    };
  }, []);

  const t = useCallback((key: string) => translate(key, locale), [locale]);

  const tEntity = useCallback(
    (entity: Record<string, unknown> & { translations?: unknown }, field: string) =>
      translateEntity(entity, field, locale),
    [locale]
  );

  return { t, tEntity, locale, setLocale, supportedLocales: SUPPORTED_LOCALES };
}
