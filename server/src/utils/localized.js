/**
 * Bilingual text field (EN required, FR optional) — the site ships in EN + FR.
 * Usage: title: localized({ required: true })
 */
export const localized = ({ required = false, trim = true } = {}) => ({
  en: { type: String, required, trim, default: '' },
  fr: { type: String, trim, default: '' },
});

export const localizedRich = () => ({
  en: { type: String, default: '' },
  fr: { type: String, default: '' },
});
