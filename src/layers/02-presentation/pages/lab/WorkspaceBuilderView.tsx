import React, { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { Button, Card, Input, SegmentedTabs } from '../../../03-design-system';
import { useCommunityState } from '../../../04-ui-state';

export const WorkspaceBuilderView: React.FC = () => {
  const { isRtl } = useCommunityState();

  const [projectName, setProjectName] = useState('yemen-resilient-app');
  const [description, setDescription] = useState(
    'تطبيق ويب عربي مرن يراعي الاتصال المتقطع مع أمان PostgreSQL RLS',
  );
  const [frontend, setFrontend] = useState<'react-vite' | 'nextjs' | 'flutter' | 'vue'>('react-vite');
  const [backend, setBackend] = useState<'express' | 'fastapi' | 'go-gin' | 'rust'>('express');
  const [database, setDatabase] = useState<'postgres' | 'supabase' | 'sqlite' | 'redis'>('postgres');
  const [devops, setDevops] = useState<'docker' | 'nginx' | 'ci-cd'>('docker');
  const [packageManager, setPackageManager] = useState<'pnpm' | 'npm' | 'bun' | 'yarn'>('pnpm');

  const [activeTab, setActiveTab] = useState<'readme' | 'docker' | 'env' | 'cli'>('readme');
  const [copiedTab, setCopiedTab] = useState<string | null>(null);

  const copyToClipboard = (text: string, tabName: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedTab(tabName);
      window.setTimeout(() => setCopiedTab(null), 2000);
    });
  };

  const generatedReadme = useMemo(() => {
    return `# ${projectName}

> ${description}

---

## 🛠️ Stack Architecture

- **Frontend:** ${frontend === 'react-vite' ? 'React 19 + Vite + Tailwind CSS 4' : frontend}
- **Backend:** ${backend === 'express' ? 'Express BFF (Modular 14-Layers)' : backend}
- **Database:** ${database === 'postgres' ? 'PostgreSQL 17 with Row Level Security (RLS)' : database}
- **DevOps:** ${devops === 'docker' ? 'Docker Compose Multi-Stage Builds' : devops}
- **Package Manager:** ${packageManager}

## 🚀 Quick Setup

\`\`\`bash
# 1. Clone repository
git clone https://github.com/your-org/${projectName}.git
cd ${projectName}

# 2. Install dependencies
${packageManager} install

# 3. Environment configuration
cp .env.example .env

# 4. Start local development environment
${packageManager} run dev
\`\`\`

## 🛡️ Security & Reliability

- **HttpOnly Cookies** for secure session tokens.
- **Client-Side Storage Fallback** for intermittent internet connections.
- **Strict Architecture Boundaries** enforcing layer contracts.

---
Built with pride for the **Yemen Devs** community.
`;
  }, [projectName, description, frontend, backend, database, devops, packageManager]);

  const generatedDockerCompose = useMemo(() => {
    return `version: '3.8'

services:
  web:
    build:
      context: .
      dockerfile: Dockerfile
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=development
      - PORT=3000
      - DATABASE_URL=postgresql://postgres:postgres@db:5432/${projectName.replace(/-/g, '_')}
    depends_on:
      - db
    restart: unless-stopped

  db:
    image: postgres:17-alpine
    restart: always
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: local_dev_password_2026
      POSTGRES_DB: ${projectName.replace(/-/g, '_')}
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

volumes:
  pgdata:
`;
  }, [projectName]);

  const generatedEnv = useMemo(() => {
    return `# ${projectName} - Environment Template
PORT=3000
NODE_ENV=development
VITE_APP_MODE=demo

# Supabase / PostgreSQL Credentials
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Security & Sessions
SESSION_SECRET=dev_secret_please_change_in_production_2026
IP_HASH_SALT=salt_local_dev_123
`;
  }, [projectName]);

  const generatedCli = useMemo(() => {
    return `# Project Initialization CLI Commands
mkdir -p ${projectName} && cd ${projectName}

# Initialize Git & Package Manager
git init
${packageManager} init -y

# Recommended project structure
mkdir -p src/layers/{01-device,02-presentation,08-domain,10-validation,12-adapters}

echo "Created ${projectName} workspace scaffold successfully!"
`;
  }, [projectName, packageManager]);

  const currentContent = useMemo(() => {
    if (activeTab === 'readme') return generatedReadme;
    if (activeTab === 'docker') return generatedDockerCompose;
    if (activeTab === 'env') return generatedEnv;
    return generatedCli;
  }, [activeTab, generatedReadme, generatedDockerCompose, generatedEnv, generatedCli]);

  const downloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h3 className="text-lg sm:text-xl font-bold text-[var(--ydc-text)]">
          {isRtl ? 'بناء بيئة العمل التقنية (Workspace Builder)' : 'Technical Workspace Composer'}
        </h3>
        <p className="text-xs sm:text-sm text-[var(--ydc-text-secondary)]">
          {isRtl
            ? 'حدد معمارية مشروعك وحزمتك التقنية واحصل على ملفات التكوين وDocker وREADME جاهزة للتحميل.'
            : 'Configure your architecture stack and instantly export production-ready README, Docker, and .env files.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Stack Configuration Controls */}
        <Card className="lg:col-span-5 space-y-4">
          <h4 className="text-sm font-bold text-[var(--ydc-text)] pb-2 border-b border-[var(--ydc-border)]">
            {isRtl ? 'إعدادات الحزمة والمشروع' : 'Project Architecture Settings'}
          </h4>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--ydc-text)]">
              {isRtl ? 'اسم المشروع البرمجي:' : 'Project Slug:'}
            </label>
            <Input
              value={projectName}
              onChange={(e) => setProjectName(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
              dir="ltr"
              placeholder="my-yemen-project"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--ydc-text)]">
              {isRtl ? 'نبذة عن المشروع:' : 'Summary:'}
            </label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="وصف مختصر لمهمة المشروع..."
            />
          </div>

          {/* Frontend selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--ydc-text)]">
              {isRtl ? 'واجهة المستخدم (Frontend):' : 'Frontend Framework:'}
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { id: 'react-vite', label: 'React 19 + Vite' },
                { id: 'nextjs', label: 'Next.js 15' },
                { id: 'flutter', label: 'Flutter Mobile' },
                { id: 'vue', label: 'Vue 3 + Vite' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFrontend(f.id as typeof frontend)}
                  className={`p-2 rounded-lg border text-start font-medium cursor-pointer transition-colors ${
                    frontend === f.id
                      ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] border-transparent'
                      : 'bg-[var(--ydc-surface)] text-[var(--ydc-text-secondary)] border-[var(--ydc-border)] hover:bg-[var(--ydc-surface-muted)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Backend selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--ydc-text)]">
              {isRtl ? 'الخدمة الخلفية (Backend):' : 'Backend Stack:'}
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { id: 'express', label: 'Node.js Express BFF' },
                { id: 'fastapi', label: 'Python FastAPI' },
                { id: 'go-gin', label: 'Go (Gin)' },
                { id: 'rust', label: 'Rust (Axum)' },
              ].map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBackend(b.id as typeof backend)}
                  className={`p-2 rounded-lg border text-start font-medium cursor-pointer transition-colors ${
                    backend === b.id
                      ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] border-transparent'
                      : 'bg-[var(--ydc-surface)] text-[var(--ydc-text-secondary)] border-[var(--ydc-border)] hover:bg-[var(--ydc-surface-muted)]'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          {/* Database selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--ydc-text)]">
              {isRtl ? 'قاعدة البيانات (Database):' : 'Database & Storage:'}
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { id: 'postgres', label: 'PostgreSQL + RLS' },
                { id: 'supabase', label: 'Supabase BaaS' },
                { id: 'sqlite', label: 'SQLite / Turso' },
                { id: 'redis', label: 'Redis Key-Value' },
              ].map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDatabase(d.id as typeof database)}
                  className={`p-2 rounded-lg border text-start font-medium cursor-pointer transition-colors ${
                    database === d.id
                      ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] border-transparent'
                      : 'bg-[var(--ydc-surface)] text-[var(--ydc-text-secondary)] border-[var(--ydc-border)] hover:bg-[var(--ydc-surface-muted)]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* DevOps selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--ydc-text)]">
              {isRtl ? 'البنية والتشغيل (DevOps):' : 'Deployment & DevOps:'}
            </label>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {[
                { id: 'docker', label: 'Docker Compose' },
                { id: 'nginx', label: 'Nginx Reverse Proxy' },
                { id: 'ci-cd', label: 'GitHub Actions' },
              ].map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setDevops(op.id as typeof devops)}
                  className={`p-2 rounded-lg border text-center font-medium cursor-pointer transition-colors ${
                    devops === op.id
                      ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] border-transparent'
                      : 'bg-[var(--ydc-surface)] text-[var(--ydc-text-secondary)] border-[var(--ydc-border)] hover:bg-[var(--ydc-surface-muted)]'
                  }`}
                >
                  {op.label}
                </button>
              ))}
            </div>
          </div>

          {/* Package Manager */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--ydc-text)]">
              {isRtl ? 'مدير الحزم:' : 'Package Manager:'}
            </label>
            <div className="grid grid-cols-4 gap-1.5 text-xs font-mono">
              {(['pnpm', 'npm', 'bun', 'yarn'] as const).map((pm) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setPackageManager(pm)}
                  className={`p-1.5 rounded-lg border text-center font-medium cursor-pointer transition-colors ${
                    packageManager === pm
                      ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] border-transparent'
                      : 'bg-[var(--ydc-surface)] text-[var(--ydc-text-secondary)] border-[var(--ydc-border)] hover:bg-[var(--ydc-surface-muted)]'
                  }`}
                >
                  {pm}
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Generated Workspace Artifacts Viewer */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <SegmentedTabs<'readme' | 'docker' | 'env' | 'cli'>
              ariaLabel="Workspace Artifacts"
              value={activeTab}
              onChange={setActiveTab}
              options={[
                { id: 'readme', label: 'README.md' },
                { id: 'docker', label: 'docker-compose.yml' },
                { id: 'env', label: '.env.example' },
                { id: 'cli', label: 'setup.sh' },
              ]}
            />

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => copyToClipboard(currentContent, activeTab)}
              >
                {copiedTab === activeTab ? (
                  <Check className="w-3.5 h-3.5 text-[var(--ydc-success-text)]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {copiedTab === activeTab ? (isRtl ? 'تم النسخ' : 'Copied') : isRtl ? 'نسخ' : 'Copy'}
                </span>
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={() =>
                  downloadFile(
                    activeTab === 'readme'
                      ? 'README.md'
                      : activeTab === 'docker'
                      ? 'docker-compose.yml'
                      : activeTab === 'env'
                      ? '.env.example'
                      : 'setup.sh',
                    currentContent,
                  )
                }
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isRtl ? 'تحميل' : 'Export'}</span>
              </Button>
            </div>
          </div>

          <Card padded={false} className="overflow-hidden border border-[var(--ydc-border)]">
            <div className="bg-[var(--ydc-surface-muted)] px-4 py-2 border-b border-[var(--ydc-border)] flex items-center justify-between text-xs font-mono text-[var(--ydc-text-muted)]">
              <span>{activeTab === 'readme' ? 'README.md' : activeTab === 'docker' ? 'docker-compose.yml' : activeTab === 'env' ? '.env.example' : 'setup.sh'}</span>
              <span>{currentContent.split('\n').length} lines</span>
            </div>
            <pre
              dir="ltr"
              className="p-4 bg-[var(--ydc-bg)] font-mono text-xs text-[var(--ydc-text)] overflow-x-auto max-h-[500px] leading-relaxed"
            >
              {currentContent}
            </pre>
          </Card>
        </div>
      </div>
    </div>
  );
};
