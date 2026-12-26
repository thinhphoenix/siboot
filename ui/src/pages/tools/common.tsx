import { Children } from "react";
import type { ReactNode } from "react";
import { Glass } from "glisse";
import type { SibootState } from "../../api";
import { ChevronLeftIcon } from "../../icons";

export function obj(value: unknown): Record<string, any> {
  return value && typeof value === "object" ? (value as Record<string, any>) : {};
}

export function lines(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

export function busyOf(state: SibootState | null): boolean {
  return !!(state && ((state.run && state.run.running) || (state.task && (state.task as any).running)));
}

/** A tool page's large title with a blue "‹ Tools" back button. */
export function ToolHeader({
  title,
  subtitle,
  onBack,
  backLabel = "Tools",
}: {
  title: string;
  subtitle?: ReactNode;
  onBack?: () => void;
  backLabel?: string;
}) {
  return (
    <header className="page-title tool-title">
      {onBack ? (
        <button type="button" className="tool-back" onClick={onBack}>
          <ChevronLeftIcon />
          {backLabel}
        </button>
      ) : null}
      <h2>{title}</h2>
      {subtitle ? <p>{subtitle}</p> : null}
    </header>
  );
}

/** A Glisse glass group. */
export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <Glass className={`group ${className}`} style={{ borderRadius: 16 }}>
      {children}
    </Glass>
  );
}

/** A titled section: mono uppercase header (+ optional trailing accessory), a
 * glass card for content (only when there is content), an optional action bar
 * of glass buttons directly on the background, and a footer note. */
export function Section({
  header,
  extra,
  footer,
  className = "",
  leading,
  actions,
  children,
}: {
  header?: string;
  extra?: ReactNode;
  footer?: ReactNode;
  className?: string;
  leading?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const body = Children.toArray(children).length ? children : null;
  return (
    <section className={`section ${className}`.trim()}>
      {header ? (
        <div className="section-head-row">
          <h3 className="section-header">{header}</h3>
          {extra}
        </div>
      ) : null}
      {leading ? <div className="section-actions">{leading}</div> : null}
      {body !== null ? <Card>{body}</Card> : null}
      {actions ? <div className="section-actions">{actions}</div> : null}
      {footer ? <p className="section-footer">{footer}</p> : null}
    </section>
  );
}

/** A key/value line inside a glass group. */
export function KV({ k, v }: { k: string; v?: ReactNode }) {
  if (v === undefined || v === null || v === "") return null;
  return (
    <div className="row kv-row">
      <span className="kv-k">{k}</span>
      <span className="kv-v">{v}</span>
    </div>
  );
}

/** A muted one-line note inside a glass group. */
export function InfoRow({ children }: { children: ReactNode }) {
  return (
    <div className="row row-info">
      <span className="row-label row-desc">{children}</span>
    </div>
  );
}

/** A muted paragraph outside glass groups. */
export function Foot({ children }: { children: ReactNode }) {
  return <p className="section-footer">{children}</p>;
}

/** A horizontal row of action buttons below a group. */
export function Actions({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`section-actions row-actions ${className}`}>{children}</div>;
}
