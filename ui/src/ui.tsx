import type {
  ButtonHTMLAttributes,
  CSSProperties,
  InputHTMLAttributes,
  ReactNode,
} from "react";

/**
 * Flat UI primitives (no Liquid Glass, no effects): buttons, switches,
 * segmented control, tab bar, sheet, dialog, spinner and progress.
 * They keep the prop shapes and DOM hooks (roles/classes) the pages use.
 */

type BtnVariant = "filled" | "glass";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant;
  destructive?: boolean;
  loading?: boolean;
  size?: "sm" | "md" | "lg";
  icon?: ReactNode;
}

export function Button({
  variant,
  destructive = false,
  loading = false,
  size,
  icon,
  className = "",
  children,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  const cls = [
    "lg-button btn",
    variant === "filled" ? "btn-filled" : "",
    destructive ? "btn-destructive" : "",
    size === "sm" ? "btn-sm" : size === "lg" ? "btn-lg" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <button
      type={type}
      className={cls}
      data-variant={variant || undefined}
      data-destructive={destructive || undefined}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <span className="btn-spinner" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
}

export function Glass({
  className = "",
  children,
  style,
}: {
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <div className={className} style={style}>
      {children}
    </div>
  );
}

export function Spinner({
  size = "md",
  className = "",
  "aria-label": ariaLabel,
  "aria-hidden": ariaHidden,
}: {
  size?: "sm" | "md" | "lg";
  className?: string;
  "aria-label"?: string;
  "aria-hidden"?: boolean | "true" | "false";
}) {
  return (
    <span
      className={`spinner ${className}`.trim()}
      data-size={size}
      role={ariaLabel ? "status" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaHidden}
    />
  );
}

export function Progress({
  value,
  max = 100,
  className = "",
  "aria-label": ariaLabel,
}: {
  value?: number;
  max?: number;
  className?: string;
  "aria-label"?: string;
}) {
  const pct = value == null ? undefined : Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div
      className={`progress ${className}`.trim()}
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
    >
      <div
        className={`progress-fill${pct == null ? " indeterminate" : ""}`}
        style={pct == null ? undefined : { width: `${pct}%` }}
      />
    </div>
  );
}

export function Switch({
  checked,
  disabled,
  onCheckedChange,
  "aria-label": ariaLabel,
}: {
  checked?: boolean;
  disabled?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  "aria-label"?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!!checked}
      aria-label={ariaLabel}
      disabled={disabled}
      className={`switch${checked ? " on" : ""}`}
      onClick={() => onCheckedChange?.(!checked)}
    >
      <span className="switch-knob" aria-hidden="true" />
    </button>
  );
}

export function Checkbox({
  checked,
  disabled,
  onCheckedChange,
  "aria-label": ariaLabel,
}: {
  checked?: boolean;
  disabled?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  "aria-label"?: string;
}) {
  return (
    <input
      type="checkbox"
      className="checkbox-flat"
      checked={!!checked}
      disabled={disabled}
      aria-label={ariaLabel}
      onChange={(e) => onCheckedChange?.(e.target.checked)}
    />
  );
}

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value" | "size"> {
  value?: string;
  onValueChange?: (value: string) => void;
  icon?: ReactNode;
  trailing?: ReactNode;
  clearable?: boolean;
  size?: "sm" | "md" | "lg";
}

export function Input({ onValueChange, className = "", icon, trailing, clearable, size, ...props }: InputProps) {
  void icon;
  void trailing;
  void clearable;
  void size;
  return (
    <input
      className={`text-field ${className}`.trim()}
      onChange={(e) => onValueChange?.(e.currentTarget.value)}
      {...props}
    />
  );
}

export interface SegItem {
  value: string;
  label: string;
  disabled?: boolean;
}

export function SegmentedControl({
  items,
  value,
  onValueChange,
  className = "",
  "aria-label": ariaLabel,
}: {
  items: SegItem[];
  value: string | number;
  onValueChange?: (value: string | number) => void;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <div
      className={`lg-segmented segmented ${className}`.trim()}
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          role="radio"
          aria-checked={item.value === value}
          aria-selected={item.value === value}
          data-selected={item.value === value || undefined}
          className="lg-tab segmented-btn"
          disabled={item.disabled}
          onClick={() => onValueChange?.(item.value)}
        >
          <span className="lg-tab-face">{item.label}</span>
        </button>
      ))}
    </div>
  );
}

export interface TabItem {
  value: string;
  label: string;
  icon?: ReactNode;
  href?: string;
}

export function TabBar({
  items,
  value,
  onValueChange,
  className = "",
  "aria-label": ariaLabel,
}: {
  items: TabItem[];
  value: string | number;
  onValueChange?: (value: string | null) => void;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <div className={`lg-tab-bar tabbar ${className}`.trim()} role="tablist" aria-label={ariaLabel}>
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-current={selected ? "page" : undefined}
            data-selected={selected || undefined}
            className="lg-tab tab-btn"
            onClick={() => onValueChange?.(item.value)}
          >
            {item.icon ? (
              <span className="lg-tab-icon tab-icon" aria-hidden="true">
                {item.icon}
              </span>
            ) : null}
            <span className="lg-tab-label tab-label">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Sheet({
  open,
  onOpenChange,
  title,
  closeButton = false,
  className = "",
  children,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: ReactNode;
  closeButton?: boolean;
  snapPoints?: (number | string)[];
  className?: string;
  children?: ReactNode;
}) {
  if (!open) return null;
  const close = () => onOpenChange?.(false);
  return (
    <div
      className={`lg-sheet sheet-root ${className}`.trim()}
      ref={(el) => {
        if (el) el.setAttribute("open", "");
      }}
    >
      <div className="sheet-scrim" onClick={close} aria-hidden="true" />
      <div
        className="lg-sheet-panel sheet-panel"
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : "Sheet"}
      >
        <div className="lg-sheet-bar sheet-bar">
          <span className="sheet-bar-side" aria-hidden="true" />
          {title != null ? <h2 className="lg-sheet-title sheet-title">{title}</h2> : <span />}
          {closeButton ? (
            <button type="button" className="sheet-close" aria-label="Close" onClick={close}>
              <span aria-hidden="true">×</span>
            </button>
          ) : (
            <span className="sheet-bar-side" aria-hidden="true" />
          )}
        </div>
        <div className="lg-sheet-body sheet-scroll">{children}</div>
      </div>
    </div>
  );
}

export function Dialog({
  open,
  onOpenChange,
  title,
  actions,
  dismissible = true,
  className = "",
  children,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: ReactNode;
  actions?: ReactNode;
  dismissible?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  if (!open) return null;
  return (
    <dialog
      open
      className={`lg-dialog ${className}`.trim()}
      aria-modal="true"
      aria-labelledby={title != null ? "dlg-title" : undefined}
      onClick={(e) => {
        if (dismissible && e.target === e.currentTarget) onOpenChange?.(false);
      }}
      onCancel={(e) => {
        if (!dismissible) e.preventDefault();
        else onOpenChange?.(false);
      }}
    >
      <div className="lg-dialog-card">
        {title != null ? (
          <h2 id="dlg-title" className="lg-dialog-title">
            {title}
          </h2>
        ) : null}
        {children}
        {actions != null ? <div className="lg-dialog-actions">{actions}</div> : null}
      </div>
    </dialog>
  );
}
