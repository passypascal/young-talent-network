import React from 'react';
import { Building, Handshake } from 'lucide-react';
import SectionCard from './SectionCard';
import { useDashboardT } from '@/i18n/dashboard';
import type { TalentDashboardData } from '@/hooks/useTalentDashboard';

const OrganizationsSection: React.FC<{ data: TalentDashboardData }> = ({ data }) => {
  const { td, formatDate, status } = useDashboardT();
  const contracts = data.contracts.map((c) => ({
    id: c.id, title: c.agent_name ?? td('agent'), subtitle: td('agent'),
    meta: [formatDate(c.start_date), formatDate(c.end_date)].filter(Boolean).join(' – '), badge: status(c.status), to: `/talent/${c.agent_id}`,
  }));
  const org = data.organization
    ? [{ id: data.organization.id, title: data.organization.company_name, subtitle: data.organization.industry ?? undefined, badge: data.organization.verified ? td('verifiedOrg') : undefined }]
    : [];
  return (
    <div className="space-y-4">
      <SectionCard title={td('contracts')} icon={Handshake} rows={contracts} emptyTitle={td('noContracts')} emptyDescription={td('noContractsDesc')} />
      <SectionCard title={td('myOrg')} icon={Building} rows={org} emptyTitle={td('noOrg')} action={{ label: td('findOrgs'), to: '/discover' }} />
    </div>
  );
};

export default OrganizationsSection;
