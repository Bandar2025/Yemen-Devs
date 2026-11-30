import React, { useEffect, useState } from 'react';
import { Globe, MapPin, Pencil } from 'lucide-react';
import { AuthorAvatar, Button, Card, SkeletonBlock } from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';
import type { UserProfile } from '../../../08-domain';

interface PublicProfilePageProps {
  readonly username: string;
  readonly onNavigatePath: (path: string) => void;
}

export const PublicProfilePage: React.FC<PublicProfilePageProps> = ({
  username,
  onNavigatePath,
}) => {
  const { isRtl } = useCommunityState();
  const { session, getPublicProfile } = useAuth();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);

    getPublicProfile(username)
      .then((res) => {
        if (!active) return;
        if (!res) {
          setProfile(null);
          setNotFound(true);
        } else {
          setProfile(res);
          setNotFound(false);
        }
      })
      .catch(() => {
        if (!active) return;
        setProfile(null);
        setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [username, getPublicProfile]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto py-4 sm:py-6">
        <SkeletonBlock lines={5} />
      </div>
    );
  }

  if (notFound || !profile) {
    return (
      <div className="max-w-lg mx-auto py-8">
        <Card className="text-center flex flex-col items-center gap-3.5">
          <span className="text-3xl font-bold font-mono-tabular text-[var(--ydc-text-muted)]">
            404
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-[var(--ydc-text)] leading-snug">
            {isRtl ? 'الملف الشخصي غير موجود' : 'Profile Not Found'}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--ydc-text-muted)] leading-relaxed">
            {isRtl
              ? 'قد يكون الحساب غير موجود أو مضبوطاً كملف شخصي خاص.'
              : 'This profile does not exist or is set to private.'}
          </p>
          <Button variant="secondary" onClick={() => onNavigatePath('/')}>
            {isRtl ? 'العودة إلى الرئيسية' : 'Back Home'}
          </Button>
        </Card>
      </div>
    );
  }

  const isOwner = session.user?.id === profile.id;

  return (
    <div className="max-w-2xl mx-auto py-2 sm:py-4 space-y-6">
      <Card className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.displayName}
                className="w-16 h-16 rounded-2xl object-cover border border-[var(--ydc-border)] shrink-0"
              />
            ) : (
              <AuthorAvatar name={profile.displayName} size="lg" accent />
            )}
            <div className="min-w-0 text-start">
              <h2 className="text-xl font-bold text-[var(--ydc-text)] truncate">
                {profile.displayName}
              </h2>
              <p className="text-sm font-mono-tabular text-[var(--ydc-text-muted)]" dir="ltr">
                @{profile.username}
              </p>
            </div>
          </div>

          {isOwner ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onNavigatePath('/settings/profile')}
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isRtl ? 'تعديل الملف' : 'Edit Profile'}</span>
            </Button>
          ) : null}
        </div>

        {profile.bio ? (
          <p className="text-sm text-[var(--ydc-text-secondary)] leading-relaxed text-start">
            {profile.bio}
          </p>
        ) : (
          <p className="text-xs text-[var(--ydc-text-muted)] text-start">
            {isRtl ? 'لم يضف المطور نبذة تعريفية بعد.' : 'No bio added yet.'}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--ydc-text-muted)] pt-4 border-t border-[var(--ydc-border)]">
          {profile.location ? (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{profile.location}</span>
            </span>
          ) : null}
          {profile.website ? (
            <a
              href={profile.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[var(--ydc-accent)] hover:underline"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{profile.website}</span>
            </a>
          ) : null}
          {profile.githubUrl ? (
            <a
              href={profile.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--ydc-accent)] hover:underline"
            >
              GitHub
            </a>
          ) : null}
          {profile.linkedinUrl ? (
            <a
              href={profile.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--ydc-accent)] hover:underline"
            >
              LinkedIn
            </a>
          ) : null}
        </div>
      </Card>
    </div>
  );
};
