import type { ButtonHTMLAttributes, ReactNode } from 'react';

/** Visual weight of a button. */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

/** Props for the shared AuthorCraft button primitive. */
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  icon?: ReactNode;
  children: ReactNode;
}

/**
 * Shared button. Primary actions use ink text on the accent color so contrast
 * stays above WCAG AA. Labels should be three words or fewer.
 *
 * @param props - Button attributes, optional icon, and visual variant.
 * @param props.variant - Visual weight: primary, secondary, or ghost.
 * @param props.icon - Phosphor icon rendered before the label.
 * @param props.children - Button label content.
 * @param props.className - Extra classes merged onto the button.
 * @param props.type - Native button type; defaults to "button".
 * @returns An accessible button element.
 */
export function Button({
  variant = 'secondary',
  icon,
  children,
  className,
  type = 'button',
  ...rest
}: ButtonProps) {
  const classes = ['ac-button', `ac-button--${variant}`, className].filter(Boolean).join(' ');
  return (
    <button type={type} className={classes} {...rest}>
      {icon ? (
        <span className="ac-button__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span>{children}</span>
    </button>
  );
}
