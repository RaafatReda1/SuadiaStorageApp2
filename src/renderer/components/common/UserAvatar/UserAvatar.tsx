import type { CSSProperties } from 'react';
import { Camera, Code2, Eye, Keyboard, ShieldCheck } from 'lucide-react';
import type { StaffRole } from '../../../../shared/types/auth';
import { ROLE_META } from '../../../utils/roleMeta';
import styles from './UserAvatar.module.css';

export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

interface UserAvatarProps {
  name: string;
  role: StaffRole;
  avatarData?: string | null;
  size?: AvatarSize;
  editable?: boolean;
  onClick?: () => void;
  title?: string;
}

const ROLE_ICON = { developer: Code2, admin: ShieldCheck, data_entry: Keyboard, viewer: Eye };
const ICON_PX: Record<AvatarSize, number> = { sm: 16, md: 20, lg: 26, xl: 36 };

export function UserAvatar({ name, role, avatarData, size = 'md', editable, onClick, title }: UserAvatarProps) {
  const meta = ROLE_META[role];
  const Icon = ROLE_ICON[role];
  const style = { '--av-accent': meta.accent, '--av-bg': meta.avatarBg, '--av-fg': meta.avatarFg } as CSSProperties;
  const cls = `${styles.avatar} ${styles[size]} ${avatarData ? styles.hasImg : styles.emblem} ${editable || onClick ? styles.interactive : ''}`;
  const inner = (
    <>
      {avatarData ? (
        <img src={avatarData} alt={name} className={styles.img} />
      ) : (
        <span className={styles.iconWrap} aria-hidden="true">
          <Icon size={ICON_PX[size]} strokeWidth={1.9} />
        </span>
      )}
      {editable && (
        <span className={styles.camOverlay} aria-hidden="true">
          <Camera size={size === 'sm' ? 12 : 16} />
        </span>
      )}
    </>
  );

  if (onClick) {
    return (
      <button type="button" className={cls} style={style} onClick={onClick} title={title} aria-label={title ?? name}>
        {inner}
      </button>
    );
  }
  return <div className={cls} style={style} title={title} aria-label={name}>{inner}</div>;
}
