import styles from './QuickActions.module.css';

/**
 * QuickActions — one-tap shortcut buttons for common needs.
 *
 * Props:
 *   onAction {function} - called with action type: 'emergency'|'restroom'|'food'|'firstaid'
 *   loading  {boolean}  - disables all buttons while AI is responding
 */
export default function QuickActions({ onAction, loading }) {
  const actions = [
    {
      id: 'emergency-btn',
      type: 'emergency',
      emoji: '🚨',
      label: 'Emergency Exit',
      description: 'Fastest safe exit route',
      variant: 'danger',
    },
    {
      id: 'restroom-btn',
      type: 'restroom',
      emoji: '🚻',
      label: 'Find Restroom',
      description: 'Nearest accessible restroom',
      variant: 'primary',
    },
    {
      id: 'food-btn',
      type: 'food',
      emoji: '🍽️',
      label: 'Find Food',
      description: 'Halal & vegan options',
      variant: 'accent',
    },
    {
      id: 'firstaid-btn',
      type: 'firstaid',
      emoji: '🏥',
      label: 'First Aid',
      description: 'Nearest medical station',
      variant: 'warning',
    },
  ];

  return (
    <div className={styles.wrapper} role="group" aria-label="Quick action shortcuts">
      <p className={styles.sectionLabel}>⚡ Quick Actions</p>
      <div className={styles.grid}>
        {actions.map((action) => (
          <button
            key={action.type}
            id={action.id}
            type="button"
            className={`${styles.actionBtn} ${styles[action.variant]}`}
            onClick={() => onAction(action.type)}
            disabled={loading}
            aria-label={`${action.label}: ${action.description}`}
            title={action.description}
          >
            <span className={styles.actionEmoji} aria-hidden="true">
              {action.emoji}
            </span>
            <span className={styles.actionContent}>
              <span className={styles.actionLabel}>{action.label}</span>
              <span className={styles.actionDesc}>{action.description}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
