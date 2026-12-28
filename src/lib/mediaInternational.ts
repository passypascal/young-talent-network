import countries from 'i18n-iso-countries';
import en from 'i18n-iso-countries/langs/en.json';
import fr from 'i18n-iso-countries/langs/fr.json';
import ru from 'i18n-iso-countries/langs/ru.json';
import es from 'i18n-iso-countries/langs/es.json';
import ar from 'i18n-iso-countries/langs/ar.json';
import pt from 'i18n-iso-countries/langs/pt.json';
import languages from 'iso-639-1';
[en,fr,ru,es,ar,pt].forEach(locale=>countries.registerLocale(locale));
export function mediaCountries(language:string){return Object.entries(countries.getNames(language,{select:'official'})).map(([value,label])=>({value,label})).sort((a,b)=>a.label.localeCompare(b.label,language));}
export const mediaLanguages=languages.getAllCodes().map(value=>({value,label:languages.getNativeName(value)+' · '+languages.getName(value)}));
