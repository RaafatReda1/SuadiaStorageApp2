import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { ColorSurface, CustomPatternDef, PatternType } from '../../../../shared/types/inventory';
import { Badge } from '../../../components/common/Badge/Badge';
import { SlabSvgSurface } from '../../../components/common/SlabSvgSurface/SlabSvgSurface';
import { BoardPhotoStudioModal, type BoardPhotoStudioResult } from '../../../components/modals/BoardPhotoStudioModal/BoardPhotoStudioModal';
import type { ColorPreset } from '../../../utils/colorPresets';
import { fuzzyMatchArabic } from '../../../utils/normalizeArabic';
import { getPatternLabelAr } from '../../../utils/patternCatalog';
import { ColorStudioForm } from '../ColorStudioForm/ColorStudioForm';
import { CustomPatternModal } from '../CustomPatternModal/CustomPatternModal';
import styles from './ColorsTab.module.css';

interface ColorsTabProps { colors: ColorSurface[]; readOnly: boolean; onChanged: () => void; onToast: (msg: string, tone: 'ok' | 'err') => void; }

export function ColorsTab({ colors, readOnly, onChanged, onToast }: ColorsTabProps) {
  const [name, setName] = useState(''); const [pattern, setPattern] = useState<PatternType>('bold_veins');
  const [customDef, setCustomDef] = useState<CustomPatternDef | null>(null);
  const [baseHex, setBaseHex] = useState('#F4F3EE'); const [secHex, setSecHex] = useState('#7A838E'); const [accHex, setAccHex] = useState('#C59D3C');
  const [imgPath, setImgPath] = useState<string | null>(null); const [customPatterns, setCustomPatterns] = useState<CustomPatternDef[]>([]);
  const [modalOpen, setModalOpen] = useState(false); const [photoOpen, setPhotoOpen] = useState(false); const [query, setQuery] = useState('');
  useEffect(() => { window.sdnApi.inventory.listCustomPatterns?.()?.then((rows) => setCustomPatterns(Array.isArray(rows) ? rows : [])).catch(() => {}); }, []);
  const filtered = useMemo(() => colors.filter((c) => fuzzyMatchArabic(query, `${c.primaryName} ${getPatternLabelAr(c, customPatterns)}`)), [colors, query, customPatterns]);
  const applyPreset = (pr: ColorPreset) => { setName(pr.name); setPattern(pr.patternType); setCustomDef(null); setBaseHex(pr.baseHex); setSecHex(pr.secondaryHex); setAccHex(pr.accentHex); setImgPath(null); };
  const applyPhoto = (r: BoardPhotoStudioResult) => { setImgPath(r.swatchUrl); setPattern('custom_image'); setBaseHex(r.baseHex); setSecHex(r.secondaryHex); setAccHex(r.baseHex); if (!name.trim()) setName(r.colorName); onToast('تمت معالجة الصورة وحفظها في مجلد العينات الخارجي', 'ok'); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await window.sdnApi.inventory.createColor({ primaryName: name, patternType: imgPath ? 'custom_image' : pattern, baseHex, secondaryHex: secHex, accentHex: accHex, variantsJson: customDef ? JSON.stringify({ customPattern: customDef }) : null, swatchImageSourcePath: imgPath });
      setName(''); setImgPath(null); onChanged(); onToast('تم حفظ اللون / الخامة في المكتبة بنجاح', 'ok');
    } catch (err) { onToast(err instanceof Error ? err.message : 'فشل الحفظ', 'err'); }
  };
  return (
    <div className={styles.wrap}>
      {!readOnly && <ColorStudioForm name={name} pattern={pattern} customDef={customDef} baseHex={baseHex} secHex={secHex} accHex={accHex} imgPath={imgPath} customPatterns={customPatterns} onName={setName} onPattern={(pt, def) => { setPattern(pt); setCustomDef(def ?? null); setImgPath(null); }} onBase={setBaseHex} onSec={setSecHex} onAcc={setAccHex} onPickImage={() => setPhotoOpen(true)} onClearImage={() => setImgPath(null)} onPreset={applyPreset} onAddPattern={() => setModalOpen(true)} onSubmit={(e) => void save(e)} />}
      <div className={styles.libHead}><strong>مكتبة الألوان المحفوظة ({filtered.length})</strong><div className={styles.searchWrap}><Search size={14} className={styles.sIc} /><input className={styles.search} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث باسم اللون أو النمط..." /></div></div>
      <div className={styles.grid}>{filtered.map((c) => (
        <article key={c.id} className={styles.item}>
          <SlabSvgSurface color={c} height={66} />
          <strong className={styles.name}>{c.primaryName}</strong>
          <div className={styles.metaRow}><Badge tone="neutral">{getPatternLabelAr(c, customPatterns)}</Badge><div className={styles.dots}><span style={{ background: c.baseHex }} />{c.secondaryHex && <span style={{ background: c.secondaryHex }} />}{c.accentHex && <span style={{ background: c.accentHex }} />}</div></div>
        </article>
      ))}</div>
      <CustomPatternModal open={modalOpen} baseHex={baseHex} secHex={secHex} accHex={accHex} onClose={() => setModalOpen(false)} onSaved={(all, created) => { setCustomPatterns(all); if (created) { setPattern(created.id); setCustomDef(created); } onToast(`تم حفظ النمط: ${created.nameAr}`, 'ok'); }} onError={(m) => onToast(m, 'err')} />
      <BoardPhotoStudioModal open={photoOpen} initialName={name} onClose={() => setPhotoOpen(false)} onConfirm={applyPhoto} />
    </div>
  );
}
