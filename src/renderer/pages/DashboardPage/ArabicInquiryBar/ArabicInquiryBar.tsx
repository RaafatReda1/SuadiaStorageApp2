import { useState } from 'react';
import { Search } from 'lucide-react';
import type { InquiryFilter } from '../../../../shared/types/reports';
import { parseArabicInquiry } from '../../../utils/parseArabicInquiry';
import { Button } from '../../../components/common/Button/Button';
import styles from './ArabicInquiryBar.module.css';

const CHIPS = ['كالاكاتا', 'أبيض', 'أسود', 'بواقي متوفرة', 'أصناف منخفضة', 'أكبر من 2 متر'];

export function ArabicInquiryBar({ onSearch }: { onSearch: (f: InquiryFilter) => void }) {
  const [text, setText] = useState('');

  const submit = (raw: string) => {
    const query = raw.trim();
    if (!query) return;
    onSearch(parseArabicInquiry(query));
  };

  return (
    <div className={styles.wrap}>
      <form
        className={styles.bar}
        onSubmit={(e) => {
          e.preventDefault();
          submit(text);
        }}
      >
        <Search size={19} className={styles.icon} />
        <input
          className={styles.input}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="اسأل عن أي لوح أو مقاس... مثال: ألواح كالاكاتا أكبر من 2 متر"
        />
        <Button type="submit" size="sm">عرض على المخطط</Button>
      </form>
      <div className={styles.chips}>
        {CHIPS.map((c) => (
          <button key={c} type="button" className={styles.chip} onClick={() => submit(c)}>
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}
