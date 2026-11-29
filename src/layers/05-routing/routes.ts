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
    primaryMobileTab: true,
  },
  {
    id: 'qa',
    path: '/qa',
    labelAr: 'الأسئلة والمشكلات',
    labelEn: 'Q&A & Issues',
    descriptionAr: 'حلول المشكلات البرمجية وتتبع الأسئلة المفتوحة',
    descriptionEn: 'Technical troubleshooting and verified answers',
    primaryMobileTab: true,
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
    id: 'ai-updates',
    path: '/ai-updates',
    labelAr: 'الذكاء الاصطناعي والتحديثات',
    labelEn: 'AI & Tech Updates',
    descriptionAr: 'مستجدات النماذج اللغوية وأطر العمل والأبحاث العملية',
    descriptionEn: 'Model releases, Arabic AI benchmarks, and dev tooling',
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

export function matchRouteByPath(pathname: string): RouteMeta {
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  return APP_ROUTES.find((route) => route.path === normalized) ?? APP_ROUTES[0];
}

export function getRouteById(id: RouteId): RouteMeta {
  return APP_ROUTES.find((route) => route.id === id) ?? APP_ROUTES[0];
}
