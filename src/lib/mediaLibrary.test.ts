import { describe,it,expect,vi } from 'vitest';
vi.mock('@/integrations/supabase/client',()=>({supabase:{}}));
import {effectiveMediaType,validateMediaFile,canChangeMediaVisibility,safeMediaSearch} from './mediaLibrary';
describe('media library rules',()=>{
 it('recognizes legacy videos labeled as photos',()=>expect(effectiveMediaType({media_type:'image',url:'https://example.org/x.mp4'})).toBe('video'));
 it('keeps real photos',()=>expect(effectiveMediaType({media_type:'image',url:'https://example.org/x.jpg'})).toBe('image'));
 it('rejects wrong file type',()=>expect(validateMediaFile(new File(['x'],'x.mp4',{type:'video/mp4'}),'image')).toBe('mediaFormatError'));
 it('accepts a supported photo',()=>expect(validateMediaFile(new File(['x'],'x.png',{type:'image/png'}),'image')).toBeNull());
 it('rejects oversize files',()=>expect(validateMediaFile({type:'video/mp4',size:201*1024*1024,name:'x.mp4'} as File,'video')).toBe('mediaSizeError'));
 it('never labels public legacy files private',()=>expect(canChangeMediaVisibility({},'private')).toBe(false));
 it('permits private protected files',()=>expect(canChangeMediaVisibility({storage_path:'owner/x'},'private')).toBe(true));
 it('removes query syntax from search',()=>expect(safeMediaSearch('a%,(b)')).toBe('a   b'));
});
