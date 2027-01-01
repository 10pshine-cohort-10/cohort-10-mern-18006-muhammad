export default function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  fullWidth = true,
  disabled = false,
  className = '',
  onClick,
  form,
}) {
  const widthClass = fullWidth ? 'w-full' : 'w-auto';
  const sizeClass =
    size === 'sm'
      ? 'px-3 py-2 text-xs sm:text-sm'
      : 'px-4 py-3 text-sm sm:text-base';
  const base = `${widthClass} ${sizeClass} rounded-[var(--radius-md)] font-semibold cursor-pointer inline-flex items-center justify-center gap-2`;
  const variantClass =
    variant === 'outline' ? 'glass-btn-outline' : 'glass-btn';

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      form={form}
      className={`${base} ${variantClass} ${className}`}
    >
      {children}
    </button>
  );
}
