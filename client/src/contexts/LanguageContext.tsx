import React, { createContext, useContext, useState, useEffect } from "react";

type Language = "en" | "sw";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  en: {
    "nav.emergency": "Emergency",
    "nav.lifeServices": "Life Services",
    "nav.participation": "Public Participation",
    "nav.notices": "Notices",
    "nav.directory": "Organizations",
    "nav.opportunities": "Opportunities",
    "nav.pricing": "Pricing",
    "nav.browse": "Browse",
    "search.placeholder": "Search HAKI…",
    "hero.title": "Navigate life's situations with clarity.",
    "hero.subtitle": "Haki Navigator turns complex institutional journeys into clear, verified, step-by-step action plans.",
    "emergency.title": "Emergency",
    "auth.signin": "Sign in",
    "home.chooseRoute": "Choose your route",
    "home.exploreServices": "Explore all services",
    "home.startJourney": "Start a journey",
    "home.startJourneyDesc": "Turn a situation into next steps",
    "home.findService": "Find a service",
    "home.findServiceDesc": "Explore verified providers",
    "home.officialNotices": "Official notices",
    "home.officialNoticesDesc": "Check public updates",
    "home.haveYourSay": "Have your say",
    "home.haveYourSayDesc": "Join public participation",
    "home.askHaki": "Ask Haki",
    "home.whatsYourSituation": "— What's your situation?",
    "home.exampleSituations": "Example situations:",
  },
  sw: {
    "nav.emergency": "Dharura",
    "nav.lifeServices": "Huduma za Maisha",
    "nav.participation": "Ushirikiano wa Umma",
    "nav.notices": "Matangazo",
    "nav.directory": "Mashirika",
    "nav.opportunities": "Fursa",
    "nav.pricing": "Bei",
    "nav.browse": "Vinjari",
    "search.placeholder": "Tafuta HAKI…",
    "hero.title": "Naviri maisha kwa uwazi na uhakika.",
    "hero.subtitle": "Haki Navigator hugeuza michakato tata ya kitaasisi kuwa mipango thabiti ya hatua kwa hatua.",
    "emergency.title": "Dharura",
    "auth.signin": "Ingia",
    "home.chooseRoute": "Chagua njia yako",
    "home.exploreServices": "Chunguza huduma zote",
    "home.startJourney": "Anzisha safari",
    "home.startJourneyDesc": "Badili hali kuwa hatua zinazofuata",
    "home.findService": "Tafuta huduma",
    "home.findServiceDesc": "Chunguza watoa huduma waliothibitishwa",
    "home.officialNotices": "Matangazo rasmi",
    "home.officialNoticesDesc": "Angalia taarifa za umma",
    "home.haveYourSay": "Toa maoni yako",
    "home.haveYourSayDesc": "Shiriki katika mashauriano ya umma",
    "home.askHaki": "Uliza Haki",
    "home.whatsYourSituation": "— Hali yako ni ipi?",
    "home.exampleSituations": "Mifano ya hali:",
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem("haki_language");
    return saved === "sw" ? "sw" : "en";
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("haki_language", lang);
    document.documentElement.lang = lang;
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const t = (key: string): string => {
    return translations[language]?.[key] || translations["en"]?.[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
