import type { ReactNode } from 'react';

/** Props for the shared empty-state block. */
export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  tone?: 'default' | 'compact';
}

/**
 * Explains why a pane has no content and what the author can do next.
 *
 * @param props - Icon, headline, supporting sentence, and optional action.
 * @param props.icon - Phosphor icon shown above the title.
 * @param props.title - Short headline for the empty state.
 * @param props.description - One or two sentences explaining the next step.
 * @param props.action - Optional primary action rendered below the copy.
 * @param props.tone - Layout density: default or compact.
 * @returns An empty-state block.
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  tone = 'default',
}: EmptyStateProps) {
  return (
    <div className={`ac-empty ac-empty--${tone}`}>
      <span className="ac-empty__icon" aria-hidden="true">
        {icon}
      </span>
      <h2 className="ac-empty__title">{title}</h2>
      <p className="ac-empty__description">{description}</p>
      {action ? <div className="ac-empty__action">{action}</div> : null}
    </div>
  );
}
