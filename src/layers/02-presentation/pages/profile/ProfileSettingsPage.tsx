import React, { useEffect, useState } from 'react';
import { ExternalLink, Save, Shield, ShieldCheck } from 'lucide-react';
import {
  Button,
  Card,
  FileUploadZone,
  Input,
  SkeletonBlock,
  Textarea,
} from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';
import { isStaffRole } from '../../../08-domain';

interface ProfileSettingsPageProps {
  readonly onNavigatePath: (path: string) => void;
}

export const ProfileSettingsPage: React.FC<ProfileSettingsPageProps> = ({
  onNavigatePath,
}) => {
  const { isRtl } = useCommunityState();
  const {
    session,
    myProfile,
    updateMyProfile,
    uploadMyAvatar,
    loadOfflineBioDraft,
    saveOfflineBioDraft,
  } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [website, setWebsite] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session.loading && !session.isAuthenticated) {
      onNavigatePath('/login');
    }
  }, [session.loading, session.isAuthenticated, onNavigatePath]);

  useEffect(() => {
    if (myProfile) {
      setDisplayName(myProfile.displayName);
      const draft = loadOfflineBioDraft();
      setBio(draft?.bio ?? myProfile.bio ?? '');
      setLocation(myProfile.location ?? '');
      setWebsite(myProfile.website ?? '');
      setGithubUrl(myProfile.githubUrl ?? '');
      setLinkedinUrl(myProfile.linkedinUrl ?? '');
      setIsPublic(myProfile.isPublic);
    }
  }, [myProfile, loadOfflineBioDraft]);

  if (session.loading || !session.isAuthenticated) {
    return (
      <div className="max-w-2xl mx-auto py-4 sm:py-6">
        <SkeletonBlock lines={6} />
      </div>
    );
  }

  const handleBioChange = (value: string) => {
    setBio(value);
    saveOfflineBioDraft(value);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);

    try {
      await updateMyProfile({
        displayName,
        bio: bio.trim() || null,
        location: location.trim() || null,
        website: website.trim() || null,
        githubUrl: githubUrl.trim() || null,
        linkedinUrl: linkedinUrl.trim() || null,
        isPublic,
      });
      setFeedback(
        isRtl
          ? 'تم حفظ تعديلات الملف الشخصي بنجاح.'
          : 'Profile settings saved successfully.',
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تعذر حفظ التعديلات',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (file: File) => {
    setUploadingAvatar(true);
    setError(null);
    setFeedback(null);
    try {
      await uploadMyAvatar(file);
      setFeedback(
        isRtl ? 'تم تحديث الصورة الشخصية بنجاح.' : 'Avatar updated successfully.',
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تعذر رفع الصورة الشخصية',
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-2 sm:py-4 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-start space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--ydc-text)] leading-snug">
            {isRtl ? 'إعدادات الملف الشخصي' : 'Profile Settings'}
          </h2>
          <p className="text-xs font-mono-tabular text-[var(--ydc-text-muted)]" dir="ltr">
            @{session.user?.username}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isStaffRole(session.user?.role, session.user?.isAdmin) ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => onNavigatePath('/admin')}
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isRtl ? 'لوحة الإدارة' : 'Admin Console'}</span>
            </Button>
          ) : null}
          {session.user?.username ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onNavigatePath(`/u/${session.user!.username}`)}
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isRtl ? 'معاينة ملفي العام' : 'View Public Profile'}</span>
            </Button>
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigatePath('/settings/account')}
          >
            <Shield className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isRtl ? 'إعدادات الحساب' : 'Account Security'}</span>
          </Button>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-xs text-red-700 dark:text-red-300 text-start"
        >
          {error}
        </div>
      ) : null}

      {feedback ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-200 text-start"
        >
          {feedback}
        </div>
      ) : null}

      <Card className="space-y-5">
        <FileUploadZone
          label={isRtl ? 'الصورة الشخصية (تُحوّل إلى WebP آمن)' : 'Avatar (Sanitized WebP)'}
          busy={uploadingAvatar}
          previewUrl={myProfile?.avatarUrl ?? session.user?.avatarUrl ?? null}
          onFileSelected={handleAvatarUpload}
        />

        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <Input
            id="profile-display-name"
            type="text"
            label={isRtl ? 'الاسم الظاهر' : 'Display Name'}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />

          <Textarea
            id="profile-bio"
            label={isRtl ? 'النبذة التعريفية (تحفظ مسودتها محلياً أثناء الكتابة)' : 'Bio (auto-saved draft offline)'}
            rows={4}
            value={bio}
            onChange={(e) => handleBioChange(e.target.value)}
            maxLength={500}
          />

          <Input
            id="profile-location"
            type="text"
            label={isRtl ? 'المدينة / الموقع' : 'Location'}
            placeholder={isRtl ? 'صنعاء، اليمن' : 'Sanaa, Yemen'}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />

          <Input
            id="profile-website"
            type="url"
            label={isRtl ? 'الموقع الشخصي' : 'Website'}
            placeholder="https://example.dev"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="profile-github"
              type="url"
              label="GitHub URL"
              placeholder="https://github.com/username"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
            />
            <Input
              id="profile-linkedin"
              type="url"
              label="LinkedIn URL"
              placeholder="https://linkedin.com/in/username"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[var(--ydc-text)] cursor-pointer select-none pt-1">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="w-4 h-4 accent-[var(--ydc-accent)]"
            />
            <span>
              {isRtl
                ? 'جعل الملف الشخصي عاماً للجميع (/u/username)'
                : 'Make developer profile public'}
            </span>
          </label>

          <div className="pt-2 flex justify-end">
            <Button type="submit" variant="primary" size="lg" disabled={saving}>
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>
                {saving
                  ? isRtl
                    ? 'جاري الحفظ...'
                    : 'Saving...'
                  : isRtl
                    ? 'حفظ التغييرات'
                    : 'Save Changes'}
              </span>
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};
