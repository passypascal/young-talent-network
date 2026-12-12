import { useState } from "react";
import { CardBackgroundPicker } from "./CardBackgroundPicker";
import { useUserLevel } from "@/hooks/useUserLevel";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, LogOut, MapPin, UserCog } from "lucide-react";
import { LocationPicker, LocationValue } from "@/components/location/LocationPicker";
import { useDashboardT } from "@/i18n/dashboard";

interface Profile {
  id: string;
  name: string;
  location?: string | null;
  city?: string | null;
  country?: string | null;
}

interface ProfileSettingsProps {
  profile: Profile;
  onUpdate: (updates: Partial<Profile>) => void;
}

const CardBackgroundSection = ({ userId }: { userId: string }) => {
  const { levelData, refetch } = useUserLevel(userId);
  if (!levelData) return null;
  return <CardBackgroundPicker userId={userId} currentBackground={levelData.card_background} onUpdate={() => refetch()} />;
};

/** Account settings shown in the Talent Dashboard. Notifications and visibility have their own blocks there. */
export const ProfileSettings = ({ profile, onUpdate }: ProfileSettingsProps) => {
  const { td } = useDashboardT();
  const initialLocation: LocationValue | null = profile.location || profile.city || profile.country
    ? { address: profile.location || [profile.city, profile.country].filter(Boolean).join(', '), city: profile.city ?? undefined, country: profile.country ?? undefined }
    : null;
  const [location, setLocation] = useState<LocationValue | null>(initialLocation);
  const [savingLocation, setSavingLocation] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const handlePasswordChange = async () => {
    if (newPassword !== confirmPassword) {
      toast({ title: td('error'), description: td('pwdMismatch'), variant: "destructive" });
      return;
    }
    if (newPassword.length < 6) {
      toast({ title: td('error'), description: td('pwdShort'), variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      toast({ title: td('pwdUpdated') });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      toast({ title: td('error'), description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  const handleSaveLocation = async () => {
    setSavingLocation(true);
    try {
      const updates = {
        location: location?.address ?? null,
        city: location?.city ?? null,
        country: location?.country ?? null,
      };
      const { error } = await supabase.from('profiles').update(updates).eq('id', profile.id);
      if (error) throw error;
      onUpdate(updates as Partial<Profile>);
      toast({ title: td('locationSaved') });
    } catch (e: any) {
      toast({ title: td('error'), description: e.message, variant: "destructive" });
    } finally {
      setSavingLocation(false);
    }
  };

  return (
    <div className="space-y-6">
      <CardBackgroundSection userId={profile.id} />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><MapPin className="h-5 w-5" aria-hidden="true" />{td('location')}</CardTitle>
          <CardDescription>{td('locationDesc')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <LocationPicker value={location} onChange={setLocation} />
          <Button onClick={handleSaveLocation} disabled={savingLocation}>{savingLocation ? td('saving') : td('saveLocation')}</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><Lock className="h-5 w-5" aria-hidden="true" />{td('security')}</CardTitle>
          <CardDescription>{td('securityDesc')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="current-password">{td('currentPwd')}</Label>
            <Input id="current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="new-password">{td('newPwd')}</Label>
              <Input id="new-password" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">{td('confirmPwd')}</Label>
              <Input id="confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            </div>
          </div>
          <Button onClick={handlePasswordChange} disabled={loading || !newPassword}>{td('changePwd')}</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><UserCog className="h-5 w-5" aria-hidden="true" />{td('account')}</CardTitle>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={handleSignOut}><LogOut className="mr-2 h-4 w-4" aria-hidden="true" />{td('signOut')}</Button>
        </CardContent>
      </Card>
    </div>
  );
};
