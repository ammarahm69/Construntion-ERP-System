import type { ReactNode } from "react";
import Link from "next/link";

export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <main className="auth-page"><div className="auth-brand"><Link href="/" className="brand"><span className="brand-mark"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 24V12l10-6 10 6v12h-6v-7h-8v7H6Z"/><path d="M12 17h8M16 13v8"/></svg></span><span className="brand-copy"><b>BuildFlow</b><small>CONSTRUCTION ERP</small></span></Link></div><div className="auth-card">{children}</div><p className="auth-footer">© 2026 BuildFlow ERP · Built for teams who build</p></main>;
}
