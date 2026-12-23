import React from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { FieldChange } from '@/lib/profileAdmin';

export const db = supabase as any;

/** Calls the account service, which checks the super administrator role on the server for every request. */
export async function callAccounts<T = any>(body: Record<string, any>): Promise<{ data?: T; code?: string }> {
  const { data, error } = await supabase.functions.invoke('admin-accounts', { body });
  if (!error) return { data: data as T };
  let code = 'server_error';
  try { const parsed = await (error as any).context?.json?.(); if (parsed?.error) code = parsed.error; } catch { /* keep the generic code */ }
  return { code };
}

export const showValue = (v: any, empty: string): string =>
  v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0) ? empty
    : Array.isArray(v) ? v.join(', ') : typeof v === 'boolean' ? (v ? '✓' : '✗') : typeof v === 'object' ? JSON.stringify(v) : String(v);

/** Before / after table shown in every preview and in the history. */
export const ChangeList: React.FC<{ changes: FieldChange[]; label: (field: string) => string; before: string; after: string; empty: string; hideBefore?: boolean }> = ({ changes, label, before, after, empty, hideBefore }) => (
  <div className="overflow-x-auto rounded-md border">
    <table className="w-full text-sm">
      <thead className="bg-muted/50 text-xs text-muted-foreground">
        <tr><th className="p-2 text-start font-medium"> </th>{!hideBefore && <th className="p-2 text-start font-medium">{before}</th>}<th className="p-2 text-start font-medium">{after}</th></tr>
      </thead>
      <tbody className="divide-y">
        {changes.map((c) => (
          <tr key={c.field} className="align-top">
            <th scope="row" className="p-2 text-start font-medium">{label(c.field)}</th>
            {!hideBefore && <td className="max-w-[16rem] break-words p-2 text-muted-foreground">{showValue(c.from, empty)}</td>}
            <td className="max-w-[16rem] break-words p-2">{showValue(c.to, empty)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const adminProfileKey = (userId: string) => ['admin-profile', userId];
export const adminHistoryKey = (userId: string) => ['admin-profile-history', userId];
