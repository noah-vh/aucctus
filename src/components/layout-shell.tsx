import { Sidebar } from "./sidebar";

interface LayoutShellProps {
  children: React.ReactNode;
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  /** When true, children fill the entire content area with no padding (used by chat) */
  fullBleed?: boolean;
}

export function LayoutShell({
  children,
  title,
  description,
  actions,
  fullBleed = false,
}: LayoutShellProps) {
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 flex flex-col min-w-0 pl-52 pr-3 py-3 h-screen overflow-hidden">
        {fullBleed ? (
          <div className="flex-1 flex flex-col min-h-0 rounded-2xl bg-card border border-white/[0.04] overflow-hidden">{children}</div>
        ) : (
          <div className="flex-1 overflow-y-auto rounded-2xl bg-card border border-white/[0.04]">
            <div className="mx-auto max-w-6xl px-8 py-8">
              {(title || actions) && (
                <div className="mb-8 flex items-start justify-between gap-4">
                  <div>
                    {title && (
                      <h1 className="text-2xl font-bold tracking-tight font-heading">
                        {title}
                      </h1>
                    )}
                    {description && (
                      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
                    )}
                  </div>
                  {actions && (
                    <div className="flex items-center gap-2">{actions}</div>
                  )}
                </div>
              )}
              {children}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
