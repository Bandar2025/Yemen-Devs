import type { RouteId, RouteMeta } from '../08-domain';

export const APP_ROUTES: readonly RouteMeta[] = [
  {
    id: 'home',
    path: '/',
    labelAr: 'الرئيسية',
    labelEn: 'Home Feed',
    descriptionAr: 'موجز المنشورات التقنية واكتشاف المشاريع والأدوات',
    descriptionEn: 'Community feed, projects, and technical discovery',
    primaryMobileTab: true,
  },
  {
    id: 'discussions',
    path: '/discussions',
    labelAr: 'النقاشات',
    labelEn: 'Discussions',
    descriptionAr: 'مقترحات معمارية وحوارات هندسية معمقة',
    descriptionEn: 'Engineering debates and architectural RFCs',
  },
  {
    id: 'qa',
    path: '/qa',
    labelAr: 'الأسئلة والمشكلات',
    labelEn: 'Q&A & Issues',
    descriptionAr: 'حلول المشكلات البرمجية وتتبع الأسئلة المفتوحة',
    descriptionEn: 'Technical troubleshooting and verified answers',
  },
  {
    id: 'projects',
    path: '/projects',
    labelAr: 'المشاريع',
    labelEn: 'Projects',
    descriptionAr: 'معرض التطبيقات والمشاريع مفتوحة المصدر للمطورين اليمنيين',
    descriptionEn: 'Showcase of Yemeni developer projects and open source',
    primaryMobileTab: true,
  },
  {
    id: 'tools',
    path: '/tools',
    labelAr: 'مكتبة الأدوات',
    labelEn: 'Tools Library',
    descriptionAr: 'فهرس منتقى للأدوات والخدمات السحابية والمحلية',
    descriptionEn: 'Curated developer tools and infrastructure utilities',
  },
  {
    id: 'lab',
    path: '/lab',
    labelAr: 'مختبر المطور',
    labelEn: 'Developer Lab',
    descriptionAr: 'أدوات تفاعلية سريعة داخل المتصفح للتنسيق والفحص والتحويل بأسلوب مبسط',
    descriptionEn: 'Fast client-side interactive utilities for formatting, encoding, and testing',
    primaryMobileTab: true,
  },
  {
    id: 'ai-updates',
    path: '/ai-updates',
    labelAr: 'الذكاء الاصطناعي والتحديثات',
    labelEn: 'AI & Tech Updates',
    descriptionAr: 'مستجدات النماذج اللغوية وأطر العمل والأبحاث العملية',
    descriptionEn: 'Model releases, Arabic AI benchmarks, and dev tooling',
  },
  {
    id: 'ai-mentor',
    path: '/ai-mentor',
    labelAr: 'المرشد الذكي',
    labelEn: 'AI Mentor',
    descriptionAr: 'استشارات معمارية وهندسية متصلة بنموذج Gemini',
    descriptionEn: 'Gemini-powered technical architecture and PostgreSQL RLS mentor',
  },
  {
    id: 'groups',
    path: '/groups',
    labelAr: 'المجموعات',
    labelEn: 'Groups',
    descriptionAr: 'التجمعات التقنية في المحافظات والمهجر والمسارات التخصصية',
    descriptionEn: 'Regional Yemeni chapters and specialty engineering circles',
  },
  {
    id: 'learning',
    path: '/learning',
    labelAr: 'التعلم والموارد',
    labelEn: 'Learning & Resources',
    descriptionAr: 'مسارات تعلم مهيكلة وشروحات عربية وإنجليزية منتقاة',
    descriptionEn: 'Structured engineering roadmaps and curated tutorials',
  },
  {
    id: 'stacks',
    path: '/stacks',
    labelAr: 'بيئات العمل',
    labelEn: 'Workspace Stacks',
    descriptionAr: 'مختبر بيئات العمل وتكامل Supabase وسياسات الأمان RLS',
    descriptionEn: 'Custom workspace stacks and Supabase RLS provisioning',
  },
  {
    id: 'members',
    path: '/members',
    labelAr: 'الأعضاء',
    labelEn: 'Members',
    descriptionAr: 'دليل المبرمجين والمهندسين وإتاحة التعاون',
    descriptionEn: 'Directory of developers, specialties, and collaboration availability',
  },
  {
    id: 'profile',
    path: '/profile',
    labelAr: 'الملف الشخصي',
    labelEn: 'Profile',
    descriptionAr: 'معاينة الملف المهني والمشاريع والمحفوظات المحلية',
    descriptionEn: 'Demo developer profile, skills matrix, and local session items',
  },
];

export type StandalonePageId =
  | 'login'
  | 'register'
  | 'verify-email'
  | 'forgot-password'
  | 'reset-password'
  | 'public-profile'
  | 'post-detail'
  | 'settings-profile'
  | 'settings-account'
  | 'auth-callback'
  | 'admin-dashboard'
  | 'admin-users'
  | 'admin-reports'
  | 'admin-content'
  | 'admin-audit';

export interface StandaloneRouteMatch {
  readonly id: StandalonePageId;
  readonly path: string;
  readonly labelAr: string;
  readonly labelEn: string;
  readonly descriptionAr: string;
  readonly descriptionEn: string;
  readonly params: Readonly<Record<string, string>>;
}

export function matchRouteByPath(pathname: string): RouteMeta {
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  return APP_ROUTES.find((route) => route.path === normalized) ?? APP_ROUTES[0];
}

export function matchStandalonePath(pathname: string): StandaloneRouteMatch | null {
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');

  if (normalized === '/login') {
    return {
      id: 'login',
      path: '/login',
      labelAr: 'تسجيل الدخول',
      labelEn: 'Sign In',
      descriptionAr: 'الدخول إلى حسابك في ملتقى مبرمجي اليمن',
      descriptionEn: 'Sign in to your Yemen Developers Community account',
      params: {},
    };
  }
  if (normalized === '/register') {
    return {
      id: 'register',
      path: '/register',
      labelAr: 'إنشاء حساب',
      labelEn: 'Create Account',
      descriptionAr: 'انضم إلى مجتمع المطورين والمهندسين اليمنيين',
      descriptionEn: 'Join the Yemen Developers Community',
      params: {},
    };
  }
  if (normalized === '/verify-email') {
    return {
      id: 'verify-email',
      path: '/verify-email',
      labelAr: 'تأكيد البريد الإلكتروني',
      labelEn: 'Verify Email',
      descriptionAr: 'تفعيل حسابك وتأكيد البريد الإلكتروني',
      descriptionEn: 'Confirm your email address to activate your account',
      params: {},
    };
  }
  if (normalized === '/forgot-password') {
    return {
      id: 'forgot-password',
      path: '/forgot-password',
      labelAr: 'استعادة كلمة المرور',
      labelEn: 'Forgot Password',
      descriptionAr: 'إرسال رابط إعادة تعيين كلمة المرور إلى بريدك',
      descriptionEn: 'Request a password reset link',
      params: {},
    };
  }
  if (normalized === '/reset-password') {
    return {
      id: 'reset-password',
      path: '/reset-password',
      labelAr: 'تعيين كلمة مرور جديدة',
      labelEn: 'Reset Password',
      descriptionAr: 'أدخل كلمة المرور الجديدة لحسابك',
      descriptionEn: 'Set a new password for your account',
      params: {},
    };
  }
  if (normalized === '/settings/profile') {
    return {
      id: 'settings-profile',
      path: '/settings/profile',
      labelAr: 'إعدادات الملف الشخصي',
      labelEn: 'Profile Settings',
      descriptionAr: 'تعديل الاسم الظاهر والنبذة والصورة الشخصية والخصوصية',
      descriptionEn: 'Edit display name, bio, avatar, and privacy settings',
      params: {},
    };
  }
  if (normalized === '/settings/account') {
    return {
      id: 'settings-account',
      path: '/settings/account',
      labelAr: 'إعدادات الحساب والأمان',
      labelEn: 'Account & Security Settings',
      descriptionAr: 'إدارة كلمة المرور والبريد الإلكتروني والجلسات النشطة',
      descriptionEn: 'Manage password, email, active sessions, and account deletion',
      params: {},
    };
  }
  if (normalized === '/auth/callback') {
    return {
      id: 'auth-callback',
      path: '/auth/callback',
      labelAr: 'إكمال تسجيل الدخول',
      labelEn: 'Completing Sign In',
      descriptionAr: 'جاري التحقق من جلسة OAuth',
      descriptionEn: 'Completing OAuth sign in',
      params: {},
    };
  }
  if (normalized === '/admin') {
    return {
      id: 'admin-dashboard',
      path: '/admin',
      labelAr: 'لوحة الإدارة',
      labelEn: 'Admin Overview',
      descriptionAr: 'مؤشرات الحوكمة وإدارة المجتمع والمحتوى',
      descriptionEn: 'Governance KPIs, moderation overview, and platform operations',
      params: {},
    };
  }
  if (normalized === '/admin/users') {
    return {
      id: 'admin-users',
      path: '/admin/users',
      labelAr: 'المستخدمون والصلاحيات',
      labelEn: 'Users & Roles',
      descriptionAr: 'إدارة الأدوار وحسابات الأعضاء وحالات الإيقاف',
      descriptionEn: 'Manage user roles, moderation staff, and suspensions',
      params: {},
    };
  }
  if (normalized === '/admin/reports') {
    return {
      id: 'admin-reports',
      path: '/admin/reports',
      labelAr: 'البلاغات والمراجعة',
      labelEn: 'Reports Queue',
      descriptionAr: 'مراجعة البلاغات واتخاذ إجراءات الإشراف',
      descriptionEn: 'Review flagged community content and resolve reports',
      params: {},
    };
  }
  if (normalized === '/admin/content') {
    return {
      id: 'admin-content',
      path: '/admin/content',
      labelAr: 'إدارة المحتوى المنسق',
      labelEn: 'Curated Content',
      descriptionAr: 'نشر مسارات التعلم وتحديثات الذكاء الاصطناعي ومراكز المحافظات',
      descriptionEn: 'Curate learning roadmaps, AI updates, and governorate tech hubs',
      params: {},
    };
  }
  if (normalized === '/admin/audit') {
    return {
      id: 'admin-audit',
      path: '/admin/audit',
      labelAr: 'سجل التدقيق الأمني',
      labelEn: 'Audit Logs',
      descriptionAr: 'متابعة الأحداث الإدارية الحساسة والتغييرات',
      descriptionEn: 'Inspect privileged actions and security events',
      params: {},
    };
  }
  if (normalized.startsWith('/u/')) {
    const username = decodeURIComponent(normalized.slice(3)).trim();
    if (username) {
      return {
        id: 'public-profile',
        path: normalized,
        labelAr: `@${username}`,
        labelEn: `@${username}`,
        descriptionAr: 'الملف الشخصي العام للمطور',
        descriptionEn: 'Public developer profile',
        params: { username },
      };
    }
  }
  if (normalized.startsWith('/posts/')) {
    const postId = decodeURIComponent(normalized.slice(7)).trim();
    if (postId && !postId.includes('/')) {
      return {
        id: 'post-detail',
        path: normalized,
        labelAr: 'تفاصيل المنشور',
        labelEn: 'Post Detail',
        descriptionAr: 'عرض المنشور والنقاش والتعليقات الكاملة',
        descriptionEn: 'Full community post and discussion thread',
        params: { postId },
      };
    }
  }

  return null;
}

export function getRouteById(id: RouteId): RouteMeta {
  return APP_ROUTES.find((route) => route.id === id) ?? APP_ROUTES[0];
}
