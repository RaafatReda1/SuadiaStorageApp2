import styles from './QuickRoleHint.module.css';

const DEMO_ACCOUNTS = [
  { label: 'مطور', u: 'dev', p: 'dev1234' },
  { label: 'مدير', u: 'admin', p: 'admin1234' },
  { label: 'مدخل', u: 'entry', p: 'entry1234' },
  { label: 'مشاهد', u: 'viewer', p: 'viewer1234' },
];

export function QuickRoleHint({ onPick }: { onPick: (u: string, p: string) => void }) {
  return (
    <div className={styles.wrap}>
      <span className={styles.label}>حسابات تجريبية جاهزة:</span>
      <div className={styles.grid}>
        {DEMO_ACCOUNTS.map((a) => (
          <button
            key={a.u}
            type="button"
            className={styles.chip}
            onClick={() => onPick(a.u, a.p)}
          >
            {a.label} ({a.u})
          </button>
        ))}
      </div>
    </div>
  );
}
