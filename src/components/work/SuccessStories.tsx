import React from 'react';
import DataState from '@/components/DataState';
import { useLanguage } from '@/i18n/LanguageContext';

const SuccessStories = () => {
  const { t } = useLanguage();
  return <DataState empty emptyTitle={t('work.noSuccessStories')} emptyDescription={t('work.noSuccessStoriesDescription')} />;
};

export default SuccessStories;
