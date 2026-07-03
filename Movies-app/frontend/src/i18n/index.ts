import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'

import enAdmin from './locales/en/admin.json'
import enAuth from './locales/en/auth.json'
import enCommon from './locales/en/common.json'
import enMovies from './locales/en/movies.json'
import esAdmin from './locales/es/admin.json'
import esAuth from './locales/es/auth.json'
import esCommon from './locales/es/common.json'
import esMovies from './locales/es/movies.json'
import frAdmin from './locales/fr/admin.json'
import frAuth from './locales/fr/auth.json'
import frCommon from './locales/fr/common.json'
import frMovies from './locales/fr/movies.json'
import deAdmin from './locales/de/admin.json'
import deAuth from './locales/de/auth.json'
import deCommon from './locales/de/common.json'
import deMovies from './locales/de/movies.json'
import ptAdmin from './locales/pt/admin.json'
import ptAuth from './locales/pt/auth.json'
import ptCommon from './locales/pt/common.json'
import ptMovies from './locales/pt/movies.json'
import zhAdmin from './locales/zh/admin.json'
import zhAuth from './locales/zh/auth.json'
import zhCommon from './locales/zh/common.json'
import zhMovies from './locales/zh/movies.json'

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'pt', label: 'Português' },
  { code: 'zh', label: '中文' },
] as const

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: 'en',
    supportedLngs: SUPPORTED_LANGUAGES.map((l) => l.code),
    defaultNS: 'common',
    ns: ['common', 'auth', 'movies', 'admin'],
    resources: {
      en: { common: enCommon, auth: enAuth, movies: enMovies, admin: enAdmin },
      es: { common: esCommon, auth: esAuth, movies: esMovies, admin: esAdmin },
      fr: { common: frCommon, auth: frAuth, movies: frMovies, admin: frAdmin },
      de: { common: deCommon, auth: deAuth, movies: deMovies, admin: deAdmin },
      pt: { common: ptCommon, auth: ptAuth, movies: ptMovies, admin: ptAdmin },
      zh: { common: zhCommon, auth: zhAuth, movies: zhMovies, admin: zhAdmin },
    },
    // Browser/OS language preference is the privacy-friendly, standard way
    // to tailor the default language to where a user likely is - real IP
    // geolocation would need a third-party lookup and is unreliable behind
    // VPNs/shared networks, so this is deliberately not used.
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: 'language',
      caches: ['localStorage'],
    },
    interpolation: { escapeValue: false },
  })

export default i18n
