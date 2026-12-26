import { useState } from 'react';
import { FileText, ImageOff, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useConnectedT } from '@/i18n/connected';
import { mediaKind } from '@/lib/marketplaceMedia';

export default function MarketplaceMedia({ urls, title }: { urls: string[] | null; title: string }) {
  const tr = useConnectedT();
  const [failed, setFailed] = useState<string[]>([]);
  const visual = (urls ?? []).filter(url => mediaKind(url) !== 'document');
  const src = visual.find(url => !failed.includes(url));
  if (!src) return <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-3 text-muted-foreground">
    {visual.length ? <><ImageOff className="h-8 w-8" /><span className="text-xs text-center">{tr('marketImageFailed')}</span><Button variant="outline" size="sm" onClick={() => setFailed([])}>{tr('retryAction')}</Button></> : (urls?.length ? <FileText className="h-10 w-10" /> : <ShoppingBag className="h-12 w-12" />)}
  </div>;
  const fail = () => setFailed(previous => [...previous, src]);
  return mediaKind(src) === 'video'
    ? <video key={src} src={src} className="w-full h-full object-contain" controls muted playsInline onError={fail} />
    : <img key={src} src={src} alt={title} className="w-full h-full object-contain" referrerPolicy="no-referrer" onError={fail} />;
}
