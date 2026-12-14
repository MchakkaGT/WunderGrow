import { useLanguageContext } from '@/contexts/language-context';
import { translations, type TranslationKey } from '@/i18n/translations';

export function useTranslation() {
  const { languageCode } = useLanguageContext();

  const t = (key: TranslationKey, params?: Record<string, string | number>): string => {
    const dict = translations[languageCode] ?? translations.en;
    let str = dict[key] ?? translations.en[key] ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        str = str.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), String(v));
      }
    }
    return str;
  };

  return { t };
}
