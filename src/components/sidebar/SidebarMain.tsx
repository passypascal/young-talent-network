import React, { useEffect, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { allSections } from './sidebarData';
import { MenuSectionItem } from './types';
import { Separator } from '@/components/ui/separator';
import SidebarCategories from './SidebarCategories';
import { useLanguage } from '@/i18n/LanguageContext';
import AdBanner from '@/components/AdBanner';
import { ChevronDown } from 'lucide-react';

interface SidebarMainProps {
  onNavigate?: () => void;
}

const SidebarMain: React.FC<SidebarMainProps> = ({ onNavigate }) => {
  const location = useLocation();
  const currentPath = location.pathname;
  const { t } = useLanguage();
  const explorerSection = allSections.find((section) => section.collapsible);
  const [explorerOpen, setExplorerOpen] = useState(() => {
    const saved = localStorage.getItem('yat-explorer-open');
    return saved === 'true' || Boolean(explorerSection?.items.some((item) => item.path === currentPath));
  });

  useEffect(() => {
    if (explorerSection?.items.some((item) => item.path === currentPath)) setExplorerOpen(true);
  }, [currentPath, explorerSection]);

  const toggleExplorer = () => {
    setExplorerOpen((open) => {
      localStorage.setItem('yat-explorer-open', String(!open));
      return !open;
    });
  };

  const isActive = (path: string) => {
    if (path === '#') return false;
    if (path === '/') return currentPath === '/';
    return currentPath === path;
  };

  const renderMenuItem = (item: MenuSectionItem) => {
    const active = isActive(item.path);
    const content = (
      <div className="flex items-center gap-3 w-full">
        <div className={`flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg ${
          active ? 'bg-primary/15' : 'bg-muted'
        }`}>
          <item.icon className={`h-4 w-4 ${item.iconColor || 'text-muted-foreground'}`} />
        </div>
        <div className="flex flex-col min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className={`text-[13px] font-medium truncate ${active ? 'text-primary' : 'text-foreground'}`}>
              {t(item.label)}
            </span>
            {item.badge && (
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold leading-none ${item.badgeColor || 'bg-primary text-white'}`}>
                {item.badge === 'New' ? t('common.new') : item.badge === 'LIVE' ? t('common.live') : item.badge === 'App' ? t('common.app') : item.badge}
              </span>
            )}
          </div>
          <span className="text-[11px] text-muted-foreground truncate">
            {t(item.description)}
          </span>
        </div>
      </div>
    );

    const className = `flex items-center px-2.5 py-1.5 rounded-lg transition-all duration-150 ${
      active 
        ? 'bg-primary/10 shadow-sm' 
        : 'hover:bg-muted/80'
    }`;

    if (item.url) {
      return (
        <a 
          href={item.url} 
          target="_blank" 
          rel="noopener noreferrer"
          className={className}
        >
          {content}
        </a>
      );
    }

    return (
      <Link to={item.path} className={className} onClick={onNavigate}>
        {content}
      </Link>
    );
  };

  return (
    <aside className="w-full h-full bg-card">
      <nav className="p-2.5 space-y-3 py-[5px] pt-0 pb-0 pl-[5px] pr-[5px]">
        {allSections.map((section, idx) => (
          <div key={section.titleKey}>
            {idx > 0 && <Separator className="mb-2.5" />}
            {section.collapsible ? (
              <button
                type="button"
                className="mb-1 flex w-full items-center justify-between rounded px-2.5 py-1 text-left text-[10px] font-bold uppercase tracking-widest text-muted-foreground hover:bg-muted"
                aria-expanded={explorerOpen}
                aria-controls="sidebar-explorer-services"
                onClick={toggleExplorer}
              >
                <span>{t(section.titleKey)}</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${explorerOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
            ) : (
              <p className="px-2.5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">{t(section.titleKey)}</p>
            )}
            {(!section.collapsible || explorerOpen) && (
              <div id={section.collapsible ? 'sidebar-explorer-services' : undefined} className="space-y-0.5">
                {section.items.map((item) => <div key={item.label + item.path}>{renderMenuItem(item)}</div>)}
              </div>
            )}
          </div>
        ))}
        <SidebarCategories onNavigate={onNavigate} />
        <div className="px-0.5 pb-3">
          <AdBanner placement="sidebar" />
        </div>
      </nav>
    </aside>
  );
};

export default SidebarMain;
