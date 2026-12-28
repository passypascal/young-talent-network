import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "@/i18n/LanguageContext";
import Index from "./pages/Index";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";
import News from "./pages/News";
import Messages from "./pages/Messages";
import Categories from "./pages/Categories";
import Participants from "./pages/Participants";
import Communities from "./pages/Communities";
import CommunityDetail from "./pages/CommunityDetail";
import Organizations from "./pages/Organizations";
import OrganizationProfiles from "./pages/OrganizationProfiles";
import AptitudeTest from "./pages/AptitudeTest";
import Events from "./pages/Events";
import OnlineTV from "./pages/OnlineTV";
import Work from "./pages/Work";
import WorkCv from "./pages/WorkCv";
import WorkEmployer from "./pages/WorkEmployer";
import Learning from "./pages/Learning";
import Live from "./pages/Live";
import Search from "./pages/Search";
import Authentication from "./pages/Authentication";
import ResetPassword from "./pages/ResetPassword";
import TalentsAroundMe from "./pages/TalentsAroundMe";
import YatCoin from "./pages/YatCoin";
import YatCoinDetail from "./pages/YatCoinDetail";
import YatCoinLegal from "./pages/YatCoinLegal";
import YatKarta from "./pages/YatKarta";
import TalentDashboard from "./pages/TalentDashboard";
import TalentPublicProfile from "./pages/TalentPublicProfile";
import AgentProfile from "./pages/AgentProfile";
import OrganizationHub from "./pages/OrganizationHub";
import Media from "./pages/Media";
import MediaDetail from "./pages/MediaDetail";
import Marketplace from "./pages/Marketplace";
import Social from "./pages/Social";
import YatDatabase from "./pages/YatDatabase";
import Feed from "./pages/Feed";
import Notifications from "./pages/Notifications";
import Discover from "./pages/Discover";
import Calls from "./pages/Calls";
import Install from "./pages/Install";
import SettingsPage from "./pages/Settings";
import AdminPanel from "./pages/AdminPanel";
import Friends from "./pages/Friends";
import Article from "./pages/Article";
import Articles from "./pages/Articles";
import Assistant from "./pages/Assistant";
import Shorts from "./pages/Shorts";
import AdvancedSearch from "./pages/AdvancedSearch";
import Verification from "./pages/Verification";
import TalentMarketplace from "./pages/TalentMarketplace";
import PublicCV from "./pages/PublicCV";
import Music from "./pages/Music";
import { AIAssistantChat } from "./components/ai/AIAssistantChat";
import { MusicPlayerProvider } from "./contexts/MusicPlayerContext";
import FloatingPlayer from "./components/music/FloatingPlayer";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import MobileBottomNav from "./components/MobileBottomNav";
import SidebarMain from "./components/sidebar/SidebarMain";
import FloatingCreateButton from "./components/FloatingCreateButton";
import PasswordChangeGate from "./components/PasswordChangeGate";

const queryClient = new QueryClient();

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
      <MusicPlayerProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        {/* Blocks the app while the account still uses a temporary password */}
        <PasswordChangeGate>
        
        
        {/* Fixed Navbar */}
        <Navbar />
        
        {/* Main Layout Container */}
        <div className="w-full pt-14 pb-16 md:pb-0 overflow-x-hidden">
          <div className="max-w-[1400px] mx-auto flex">
            {/* Left Sidebar - desktop only */}
            <aside className="hidden md:block w-[260px] shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto border-r border-border bg-card">
              <SidebarMain />
            </aside>
            
            {/* Main Content */}
            <main className="flex-1 min-w-0 bg-background overflow-x-hidden">
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/feed" element={<Feed />} />
                <Route path="/notifications" element={<Notifications />} />
                <Route path="/discover" element={<Discover />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/auth" element={<Authentication />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/search" element={<Search />} />
                <Route path="/messages" element={<Messages />} />
                <Route path="/calls" element={<Calls />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/news" element={<News />} />
                <Route path="/categories" element={<Categories />} />
                <Route path="/participants" element={<Participants />} />
                <Route path="/communities" element={<Communities />} />
                <Route path="/communities/:id" element={<CommunityDetail />} />
                <Route path="/organizations" element={<Organizations />} />
                <Route path="/organization-profiles" element={<OrganizationProfiles />} />
                <Route path="/test" element={<AptitudeTest />} />
                <Route path="/events" element={<Events />} />
                <Route path="/tv" element={<OnlineTV />} />
                <Route path="/live" element={<Live />} />
                <Route path="/media" element={<Media />} />
                <Route path="/media/:id" element={<MediaDetail />} />
                <Route path="/work" element={<Work />} />
                <Route path="/work/cv" element={<WorkCv />} />
                <Route path="/work/employer" element={<WorkEmployer />} />
                <Route path="/learning" element={<Learning />} />
                <Route path="/talents-around-me" element={<TalentsAroundMe />} />
                <Route path="/yat-coin" element={<YatCoin />} />
                <Route path="/yat-coin/legal" element={<YatCoinLegal />} />
                <Route path="/yat-coin/:symbol" element={<YatCoinDetail />} />
                <Route path="/karta" element={<YatKarta />} />
                <Route path="/talent-dashboard" element={<TalentDashboard />} />
                <Route path="/talent/:id" element={<TalentPublicProfile />} />
                <Route path="/agent/:id" element={<AgentProfile />} />
                <Route path="/organization/:id" element={<OrganizationHub />} />
                <Route path="/marketplace" element={<Marketplace />} />
                <Route path="/social" element={<Social />} />
                <Route path="/yat-database" element={<YatDatabase />} />
                <Route path="/install" element={<Install />} />
                <Route path="/admin" element={<AdminPanel />} />
                <Route path="/friends" element={<Friends />} />
                <Route path="/article/:id" element={<Article />} />
                <Route path="/articles" element={<Articles />} />
               <Route path="/assistant" element={<Assistant />} />
               <Route path="/shorts" element={<Shorts />} />
              <Route path="/advanced-search" element={<AdvancedSearch />} />
              <Route path="/verification" element={<Verification />} />
              <Route path="/talent-marketplace" element={<TalentMarketplace />} />
              <Route path="/cv/:slug" element={<PublicCV />} />
              <Route path="/music" element={<Music />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
          </div>
        </div>
        
        {/* Floating Create Button */}
        <FloatingCreateButton />
        
        {/* AI Assistant Chat Bubble */}
        <AIAssistantChat />
        
        {/* Floating music player */}
        <FloatingPlayer />
        
        {/* Facebook-style Footer - desktop only */}
        <Footer />
        
        {/* Mobile Bottom Navigation */}
        <MobileBottomNav />
        </PasswordChangeGate>
      </TooltipProvider>
      </MusicPlayerProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
};

export default App;
