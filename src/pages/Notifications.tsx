import React from 'react';
import Navbar from '@/components/Navbar';
import NotificationsTab from '@/components/profile/NotificationsTab';

const Notifications: React.FC = () => (
  <div className="min-h-screen bg-background">
    <Navbar />
    <div className="max-w-3xl mx-auto px-4 pt-20 pb-24">
      <NotificationsTab />
    </div>
  </div>
);
export default Notifications;
