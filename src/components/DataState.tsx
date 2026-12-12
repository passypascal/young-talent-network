import React from 'react';
import { AlertCircle, Inbox, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/i18n/LanguageContext';
import { cn } from '@/lib/utils';

interface DataStateProps {
  loading?: boolean;
  error?: string | null;
  errorTitle?: string;
  errorDescription?: string;
  empty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  onRetry?: () => void;
  action?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

/** Shared, explicit loading/error/empty states. Real results render through children. */
const DataState: React.FC<DataStateProps> = ({
  loading = false,
  error,
  errorTitle,
  errorDescription,
  empty = false,
  emptyTitle,
  emptyDescription,
  onRetry,
  action,
  className,
  children,
}) => {
  const { t } = useLanguage();

  if (loading) {
    return (
      <div role="status" aria-live="polite" className={cn('flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground', className)}>
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        <span>{t('common.loading')}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className={cn('flex flex-col items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-8 text-center', className)}>
        <AlertCircle className="h-7 w-7 text-destructive" aria-hidden="true" />
        <div>
          <p className="font-medium text-foreground">{errorTitle || t('common.loadError')}</p>
          <p className="mt-1 text-sm text-muted-foreground">{errorDescription || t('common.loadErrorDescription')}</p>
        </div>
        {onRetry && (
          <Button type="button" variant="outline" size="sm" onClick={onRetry} className="gap-2">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {t('common.retry')}
          </Button>
        )}
      </div>
    );
  }

  if (empty) {
    return (
      <div className={cn('flex flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-10 text-center', className)}>
        <Inbox className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
        <div>
          <p className="font-medium text-foreground">{emptyTitle || t('common.noResults')}</p>
          {emptyDescription && <p className="mt-1 max-w-md text-sm text-muted-foreground">{emptyDescription}</p>}
        </div>
        {action}
      </div>
    );
  }

  return <>{children}</>;
};

export default DataState;
