import {describe,it,expect} from 'vitest';
import {mediaCountries,mediaLanguages} from './mediaInternational';
describe('international media choices',()=>{
 it('offers countries beyond the former limited list',()=>{const countries=mediaCountries('fr');expect(countries.length).toBeGreaterThan(240);expect(countries.some(c=>c.value==='JP')).toBe(true);expect(countries.some(c=>c.value==='CM')).toBe(true)});
 it('offers the requested international languages',()=>{for(const code of ['en','fr','ru','es','ar','pt','zh'])expect(mediaLanguages.some(l=>l.value===code)).toBe(true)});
});
