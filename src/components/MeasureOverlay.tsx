import React, { useState, useRef, useEffect, useCallback } from 'react';
import { pb } from '../lib/pocketbase';

interface Measure { x1: number; y1: number; x2: number; y2: number; value: string; }

interface Props {
  photos: string[];
  listingId: string;
  onClose: () => void;
  onSaved: () => void;
}

const BASE_W = 1000;
const YELLOW = '#FFD700';

export default function MeasureOverlay({ photos, listingId, onClose, onSaved }: Props) {
  const [selected, setSelected] = useState(0);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [measures, setMeasures] = useState<Measure[]>([]);
  const [pending, setPending] = useState<{ x: number; y: number } | null>(null);
  const [second, setSecond] = useState<{ x: number; y: number } | null>(null);
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const name = photos[selected];
    if (!name) return;
    const image = new Image();
    image.onload = () => { setImg(image); setMeasures([]); setPending(null); setSecond(null); setValue(''); };
    image.src = `https://avitomanager.duckdns.org/api/files/listings/${listingId}/${name}`;
  }, [selected, photos, listingId]);

  const dims = img
    ? { w: Math.round(img.width * Math.min(1, BASE_W / img.width)), h: Math.round(img.height * Math.min(1, BASE_W / img.width)) }
    : { w: 0, h: 0 };

  const drawArrow = (ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) => {
    ctx.save();
    ctx.strokeStyle = YELLOW; ctx.fillStyle = YELLOW; ctx.lineWidth = 3;
    ctx.setLineDash([12, 9]);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.setLineDash([]);
    const a = Math.atan2(y2 - y1, x2 - x1); const h = 20;
    [[x2, y2, a], [x1, y1, a + Math.PI]].forEach(([px, py, ang]) => {
      ctx.beginPath(); ctx.moveTo(px, py);
      ctx.lineTo(px - h * Math.cos(ang - Math.PI / 7), py - h * Math.sin(ang - Math.PI / 7));
      ctx.lineTo(px - h * Math.cos(ang + Math.PI / 7), py - h * Math.sin(ang + Math.PI / 7));
      ctx.closePath(); ctx.fill();
    });
    ctx.restore();
  };

  const draw = useCallback(() => {
    const canvas = canvasRef.current; if (!canvas || !img) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    ctx.fillStyle = YELLOW; ctx.font = 'bold 36px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const live: Measure[] = pending && second ? [...measures, { x1: pending.x, y1: pending.y, x2: second.x, y2: second.y, value }] : measures;
    live.forEach((m) => {
      drawArrow(ctx, m.x1, m.y1, m.x2, m.y2);
      if (m.value) {
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 8;
        ctx.fillText(m.value, (m.x1 + m.x2) / 2, (m.y1 + m.y2) / 2);
        ctx.restore();
      }
    });
  }, [img, measures, pending, second, value]);

  useEffect(() => { draw(); }, [draw]);

  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current; if (!canvas || !img) return;
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (canvas.width / r.width);
    const y = (e.clientY - r.top) * (canvas.height / r.height);
    if (!pending) setPending({ x, y });
    else if (!second) setSecond({ x, y });
  };

  const confirm = () => {
    if (!pending || !second) return;
    setMeasures([...measures, { x1: pending.x, y1: pending.y, x2: second.x, y2: second.y, value: value.trim() || '—' }]);
    setPending(null); setSecond(null); setValue('');
  };

  const save = async () => {
  const canvas = canvasRef.current; if (!canvas) return;
  setSaving(true);
  try {
    // Получаем текущую запись, чтобы сохранить существующие фото
    const record = await pb.collection('listings').getOne(listingId);
    const existingPhotos = record.photos || [];
    
    // Создаём файл из canvas
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/png');
    });
    if (!blob) { setSaving(false); return; }
    
    const file = new File([blob], `measure-${Date.now()}.png`, { type: 'image/png' });
    
    // Создаём FormData со всеми существующими фото + новое
    const fd = new FormData();
    existingPhotos.forEach((photo: string) => {
      fd.append('photos', photo);
    });
    fd.append('photos', file);
    
    await pb.collection('listings').update(listingId, fd);
    onSaved();
  } catch (err) {
    console.error(err);
    alert('Не удалось сохранить');
  } finally {
    setSaving(false);
  }
};

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-2" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[95vh] overflow-auto p-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-bold">📐 Разметка замеров</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-2xl leading-none">×</button>
        </div>

        {/* выбор фото */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-2">
          {photos.map((p, i) => (
            <img key={p} src={`https://avitomanager.duckdns.org/api/files/listings/${listingId}/${p}`}
              onClick={() => setSelected(i)}
              className={`h-14 w-14 object-cover rounded-lg cursor-pointer border-2 ${i === selected ? 'border-primary-600' : 'border-transparent opacity-60'}`} />
          ))}
        </div>

        <canvas ref={canvasRef} width={dims.w} height={dims.h} onClick={onClick}
          className="w-full rounded-lg bg-gray-100 cursor-crosshair" style={{ maxHeight: '55vh' }} />

        {/* подсказка */}
        <p className="text-sm text-gray-500 mt-2">
          {!pending ? 'Кликни НАЧАЛО замера на фото'
            : !second ? 'Кликни КОНЕЦ замера'
            : 'Введи значение и нажми «Добавить»'}
        </p>

        {/* панель ввода */}
        <div className="flex flex-wrap items-center gap-2 mt-2">
          <input type="text" value={value} onChange={(e) => setValue(e.target.value)}
            disabled={!pending || !second} placeholder="напр. 67 см"
            className="input-field flex-1 min-w-[120px] disabled:opacity-40" />
          <button onClick={confirm} disabled={!pending || !second} className="btn-primary text-sm">➕ Добавить</button>
          <button onClick={() => setMeasures(measures.slice(0, -1))} disabled={!measures.length} className="btn-secondary text-sm">↩️ Отменить</button>
          <button onClick={() => { setMeasures([]); setPending(null); setSecond(null); }} disabled={!measures.length} className="btn-secondary text-sm">🗑️ Очистить</button>
        </div>

        <div className="flex justify-end gap-2 mt-4 pt-3 border-t">
          <button onClick={onClose} className="btn-secondary">Отмена</button>
          <button onClick={save} disabled={!measures.length || saving} className="btn-primary">
            {saving ? '⏳ Сохранение...' : '💾 Сохранить в галерею'}
          </button>
        </div>
      </div>
    </div>
  );
}
