const VARIANT_CLASSES = {
  success: "badge-success",
  warning: "badge-warning",
  danger: "badge-danger",
  info: "badge-info",
  primary: "badge-primary",
  neutral: "badge-neutral",
};

export function StatusBadge({ label, variant = "neutral" }) {
  const badgeClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral;
  return <span className={`badge ${badgeClass}`}>{label}</span>;
}
