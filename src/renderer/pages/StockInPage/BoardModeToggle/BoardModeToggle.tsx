import styles from './BoardModeToggle.module.css';

interface BoardModeToggleProps {
  mode: 'existing' | 'new';
  onChange: (mode: 'existing' | 'new') => void;
}

export function BoardModeToggle({ mode, onChange }: BoardModeToggleProps) {
  return (
    <div className={styles.group}>
      <button
        type="button"
        className={`${styles.btn} ${mode === 'existing' ? styles.active : ''}`}
        onClick={() => onChange('existing')}
      >
        اختيار صنف مسجل
      </button>
      <button
        type="button"
        className={`${styles.btn} ${mode === 'new' ? styles.active : ''}`}
        onClick={() => onChange('new')}
      >
        + إنشاء صنف ولون جديد مع الشحنة
      </button>
    </div>
  );
}
