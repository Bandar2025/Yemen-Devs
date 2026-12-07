import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  FileText,
  Flag,
  LayoutDashboard,
  Lock,
  Menu,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { BrandLockup, Button, Card, SkeletonBlock, StatusLabel } from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';
import { isAdminRole, isStaffRole, resolveEffectiveRole } from '../../../08-domain';

export type AdminSectionId = 'dashboard' | 'reports' | 'content' | 'users' | 'audit';

interface AdminLayoutProps {
  readonly activeSection: AdminSectionId;
  readonly requiredRole?: 'staff' | 'admin';
  readonly titleAr: string;
  readonly titleEn: string;
  readonly subtitleAr: string;
  readonly subtitleEn: string;
  readonly onNavigatePath: (path: string) => void;
  readonly children: React.ReactNode;
}

interface AdminNavItem {
  readonly id: AdminSectionId;
  readonly path: string;
  readonly labelAr: string;
  readonly labelEn: string;
  readonly requiredRole: 'staff' | 'admin';
  readonly icon: React.ComponentType<{ className?: string }>;
}

const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  {
    id: 'dashboard',
    path: '/admin',
    labelAr: 'نظرة عامة',
    labelEn: 'Overview',
    requiredRole: 'staff',
    icon: LayoutDashboard,
  },
  {
    id: 'reports',
    path: '/admin/reports',
    labelAr: 'البلاغات والمراجعة',
    labelEn: 'Reports Queue',
    requiredRole: 'staff',
    icon: Flag,
  },
  {
    id: 'content',
    path: '/admin/content',
    labelAr: 'المحتوى والمنظومة',
    labelEn: 'Curated Content',
    requiredRole: 'staff',
    icon: FileText,
  },
  {
    id: 'users',
    path: '/admin/users',
    labelAr: 'المستخدمون والصلاحيات',
    labelEn: 'Users & Roles',
    requiredRole: 'admin',
    icon: Users,
  },
  {
    id: 'audit',
    path: '/admin/audit',
    labelAr: 'سجل التدقيق الأمني',
    labelEn: 'Audit Logs',
    requiredRole: 'admin',
    icon: Activity,
  },
];

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeSection,
  requiredRole = 'staff',
  titleAr,
  titleEn,
  subtitleAr,
  subtitleEn,
  onNavigatePath,
  children,
}) => {
  const { isRtl } = useCommunityState();
  const { session } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const effectiveRole = resolveEffectiveRole(session.user?.role, session.user?.isAdmin);
  const isStaff = isStaffRole(session.user?.role, session.user?.isAdmin);
  const isAdmin = isAdminRole(session.user?.role, session.user?.isAdmin);
  const hasPermission = requiredRole === 'admin' ? isAdmin : isStaff;

  useEffect(() => {
    if (!session.loading && !session.isAuthenticated) {
      onNavigatePath('/login');
    }
  }, [session.loading, session.isAuthenticated, onNavigatePath]);

  // 1. Auth Loading Gate (prevents flash or unauthorized API calls)
  if (session.loading) {
    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="min-h-screen bg-[var(--ydc-bg)] text-[var(--ydc-text)] flex items-center justify-center p-6"
      >
        <div className="w-full max-w-xl">
          <SkeletonBlock lines={5} />
        </div>
      </div>
    );
  }

  // 2. Unauthenticated Gate
  if (!session.isAuthenticated || !session.user) {
    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="min-h-screen bg-[var(--ydc-bg)] text-[var(--ydc-text)] flex items-center justify-center p-6"
      >
        <Card className="w-full max-w-md text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl mx-auto bg-teal-500/15 border border-teal-500/35 flex items-center justify-center text-[#14b8a6]">
            <Lock className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-bold text-[var(--ydc-text)]">
            {isRtl ? 'يلزم تسجيل الدخول للوصول' : 'Sign In Required'}
          </h1>
          <p className="text-sm text-[var(--ydc-text-secondary)]">
            {isRtl
              ? 'هذه المنطقة مخصصة لحسابات الإدارة والإشراف المصرح لها فقط.'
              : 'This console is restricted to authenticated staff accounts.'}
          </p>
          <div className="flex items-center justify-center gap-2.5 pt-1">
            <Button variant="primary" onClick={() => onNavigatePath('/login')}>
              {isRtl ? 'تسجيل الدخول' : 'Sign In'}
            </Button>
            <Button variant="secondary" onClick={() => onNavigatePath('/')}>
              {isRtl ? 'العودة للمنصة' : 'Back to Platform'}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // 3. Strict 403 Forbidden Wall (Zero URL Bypass)
  if (!hasPermission) {
    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="min-h-screen bg-[var(--ydc-bg)] text-[var(--ydc-text)] flex items-center justify-center p-6"
      >
        <Card className="w-full max-w-lg text-center space-y-4 border-red-500/35">
          <div className="w-14 h-14 rounded-2xl mx-auto bg-[var(--ydc-error-bg)] border border-[var(--ydc-error-border)] flex items-center justify-center text-[var(--ydc-error-text)]">
            <ShieldAlert className="w-7 h-7" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-mono-tabular font-bold tracking-wider uppercase text-[var(--ydc-error-text)]">
              HTTP 403 · ACCESS DENIED
            </p>
            <h1 className="text-xl font-bold text-[var(--ydc-text)]">
              {isRtl ? 'وصول مرفوض — صلاحيات غير كافية' : 'Access Denied — Insufficient Role'}
            </h1>
            <p className="text-sm text-[var(--ydc-text-secondary)] leading-relaxed">
              {isStaff && requiredRole === 'admin'
                ? isRtl
                  ? 'هذا القسم محصور بدور المدير (Admin) فقط ولا يتاح لحسابات المشرفين.'
                  : 'This section requires full Administrator privileges.'
                : isRtl
                  ? 'حسابك الحالي لا يملك صلاحيات الإدارة أو الإشراف للدخول إلى هذه الصفحة.'
                  : 'Your account does not hold Staff or Administrator permissions.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <Button variant="primary" onClick={() => onNavigatePath('/')}>
              {isRtl ? 'العودة للمنصة الرئيسية' : 'Return to Platform'}
            </Button>
            <Button variant="secondary" onClick={() => onNavigatePath('/settings/profile')}>
              {isRtl ? 'إعدادات حسابي' : 'My Account Settings'}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const visibleNavItems = ADMIN_NAV_ITEMS.filter(
    (item) => item.requiredRole === 'staff' || isAdmin,
  );
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  const renderNavList = (closeDrawer?: () => void) => (
    <nav aria-label={isRtl ? 'أقسام لوحة الإدارة' : 'Admin Sections'} className="space-y-1.5">
      {visibleNavItems.map((item) => {
        const Icon = item.icon;
        const active = item.id === activeSection;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              onNavigatePath(item.path);
              closeDrawer?.();
            }}
            aria-current={active ? 'page' : undefined}
            className={`w-full min-h-[42px] flex items-center gap-3 px-3 py-2 rounded-xl text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer ${
              active
                ? 'bg-gradient-to-l from-teal-500/18 via-teal-500/10 to-amber-500/10 text-[#0f766e] dark:text-[#5eead4] border border-teal-500/40'
                : 'text-[var(--ydc-text-secondary)] border border-transparent hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)]'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate text-start flex-1">
              {isRtl ? item.labelAr : item.labelEn}
            </span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="min-h-screen flex bg-[var(--ydc-bg)] text-[var(--ydc-text)] overflow-x-clip"
    >
      {/* Subtle TechAtlas Admin Glow */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-28 start-1/4 w-[480px] h-[320px] rounded-full bg-[#14b8a6]/12 blur-[120px]" />
        <div className="hidden dark:block absolute bottom-0 end-0 w-[360px] h-[360px] rounded-full bg-[#d97706]/10 blur-[130px]" />
      </div>

      {/* Desktop 256px Admin Sidebar */}
      <aside className="hidden md:flex flex-col w-64 shrink-0 sticky top-0 h-screen z-20 ydc-sidebar-glass border-e border-[var(--ydc-border)]">
        <div className="h-16 px-4 border-b border-[var(--ydc-border)] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onNavigatePath('/admin')}
            className="flex items-center gap-2 min-w-0 cursor-pointer text-start"
          >
            <BrandLockup size="sm" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-[var(--ydc-border)] flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[var(--ydc-text-muted)]">
            {isRtl ? 'مستوى الصلاحية' : 'Access Tier'}
          </span>
          <StatusLabel
            tone={effectiveRole === 'admin' ? 'accent' : 'warning'}
            icon={<ShieldCheck className="w-3 h-3" />}
          >
            {effectiveRole === 'admin'
              ? isRtl
                ? 'مدير النظام'
                : 'Admin'
              : isRtl
                ? 'مشرف محتوى'
                : 'Moderator'}
          </StatusLabel>
        </div>

        <div className="flex-1 overflow-y-auto p-3">{renderNavList()}</div>

        <div className="p-3 border-t border-[var(--ydc-border)] space-y-2">
          <div className="rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] px-3 py-2 text-start">
            <p className="text-xs font-semibold text-[var(--ydc-text)] truncate">
              {session.user.displayName}
            </p>
            <p className="text-[11px] font-mono-tabular text-[var(--ydc-text-muted)] truncate" dir="ltr">
              @{session.user.username}
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="w-full"
            onClick={() => onNavigatePath('/')}
          >
            <BackArrow className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isRtl ? 'العودة للمنصة' : 'Back to Platform'}</span>
          </Button>
        </div>
      </aside>

      {/* Mobile Slide-Over Admin Drawer */}
      {mobileNavOpen ? (
        <div
          className="fixed inset-0 z-50 md:hidden bg-[var(--ydc-overlay)] backdrop-blur-xs flex"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="w-72 max-w-[85vw] h-full ydc-elevated-surface p-4 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--ydc-border)]">
              <BrandLockup size="sm" />
              <Button
                variant="ghost"
                size="icon"
                aria-label={isRtl ? 'إغلاق القائمة' : 'Close menu'}
                onClick={() => setMobileNavOpen(false)}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderNavList(() => setMobileNavOpen(false))}</div>
            <Button variant="secondary" size="sm" onClick={() => onNavigatePath('/')}>
              <BackArrow className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isRtl ? 'العودة للمنصة' : 'Back to Platform'}</span>
            </Button>
          </div>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 border-b border-[var(--ydc-border)] bg-[var(--ydc-surface)]/85 backdrop-blur-md flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden shrink-0"
              aria-label={isRtl ? 'فتح قائمة الإدارة' : 'Open admin menu'}
              onClick={() => setMobileNavOpen(true)}
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </Button>
            <div className="min-w-0 text-start">
              <p className="text-[11px] font-mono-tabular text-[var(--ydc-accent-text)] font-semibold truncate">
                {isRtl ? 'مركز الحوكمة والإدارة / ' : 'Admin Console / '}
                {isRtl ? titleAr : titleEn}
              </p>
              <h1 className="text-sm sm:text-base font-bold text-[var(--ydc-text)] truncate">
                {isRtl ? titleAr : titleEn}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              className="hidden sm:inline-flex"
              onClick={() => onNavigatePath('/settings/profile')}
            >
              {isRtl ? 'إعدادات الحساب' : 'Account'}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => onNavigatePath('/')}>
              <BackArrow className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{isRtl ? 'العودة للمنصة' : 'Platform'}</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          <div className="text-start space-y-1">
            <h2 className="text-xl sm:text-2xl font-bold text-[var(--ydc-text)]">
              {isRtl ? titleAr : titleEn}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--ydc-text-secondary)]">
              {isRtl ? subtitleAr : subtitleEn}
            </p>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;

