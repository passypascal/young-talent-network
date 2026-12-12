import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import DataState from '@/components/DataState';

export interface SectionRow {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  badge?: string;
  to?: string;
  progress?: number;
}

interface SectionCardProps {
  title: string;
  icon: React.ElementType;
  rows: SectionRow[];
  emptyTitle: string;
  emptyDescription?: string;
  action?: { label: string; to: string };
}

/** One list of the member's real rows, with an honest empty state and a next step. */
const SectionCard: React.FC<SectionCardProps> = ({ title, icon: Icon, rows, emptyTitle, emptyDescription, action }) => {
  const actionButton = action && (
    <Button asChild variant="outline" size="sm"><Link to={action.to}>{action.label}</Link></Button>
  );
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className="h-4 w-4 text-primary" aria-hidden="true" /> {title}
          <Badge variant="secondary">{rows.length}</Badge>
        </CardTitle>
        {rows.length > 0 && actionButton}
      </CardHeader>
      <CardContent>
        <DataState empty={rows.length === 0} emptyTitle={emptyTitle} emptyDescription={emptyDescription} action={actionButton} className="py-6">
          <ul className="divide-y divide-border">
            {rows.map((row) => {
              const body = (
                <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{row.title}</p>
                    {row.subtitle && <p className="truncate text-xs text-muted-foreground">{row.subtitle}</p>}
                    {typeof row.progress === 'number' && (
                      <div className="mt-2 h-1.5 w-40 max-w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={row.progress} aria-valuemin={0} aria-valuemax={100}>
                        <div className="h-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, row.progress))}%` }} />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {row.meta && <span className="text-xs text-muted-foreground">{row.meta}</span>}
                    {row.badge && <Badge variant="outline">{row.badge}</Badge>}
                  </div>
                </div>
              );
              return <li key={row.id}>{row.to ? <Link to={row.to} className="block rounded-md hover:bg-muted/50">{body}</Link> : body}</li>;
            })}
          </ul>
        </DataState>
      </CardContent>
    </Card>
  );
};

export default SectionCard;
