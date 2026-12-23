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
      <span className={styles.label}>تجربة سريعة:</span>
      <div className={styles.links}>
        {DEMO_ACCOUNTS.map((a, i) => (
          <span key={a.u} className={styles.item}>
            <button type="button" className={styles.btn} onClick={() => onPick(a.u, a.p)}>{a.label}</button>
            {i < DEMO_ACCOUNTS.length - 1 && <i className={styles.dot}>•</i>}
          </span>
        ))}
      </div>
    </div>
  );
}
