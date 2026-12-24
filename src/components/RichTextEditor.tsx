import React, { useRef, useEffect } from 'react';

interface Props {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
}

export default function RichTextEditor({ value, onChange, placeholder = '', minHeight = 120 }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const composing = useRef(false);

  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) {
      ref.current.innerHTML = value || '';
    }
  }, [value]);

  const emit = () => { if (ref.current) onChange(ref.current.innerHTML); };

  const bold = () => { ref.current?.focus(); document.execCommand('bold', false); emit(); };

  // Вставка из буфера — только чистый текст, без мусорных стилей/шрифтов.
  // Жирный пользователь сам ставит кнопкой B или Ctrl+B.
  const onPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    document.execCommand('insertText', false, text);
    emit();
  };

  return (
    <div className="border border-gray-300 rounded-lg overflow-hidden focus-within:border-primary-500">
      <style>{`
        .rt-editor:empty::before { content: attr(data-ph); color: #9ca3af; pointer-events: none; }
        .rt-editor b, .rt-editor strong { font-weight: 700; }
        .rt-editor div, .rt-editor p { margin: 0 0 4px; }
      `}</style>
      <div className="flex items-center gap-1 px-2 py-1.5 bg-gray-50 border-b border-gray-200">
        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); bold(); }}
          className="w-8 h-8 rounded hover:bg-gray-200 font-bold text-gray-700"
          title="Жирный (Ctrl+B)"
        >B</button>
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={() => { if (!composing.current) emit(); }}
        onCompositionStart={() => { composing.current = true; }}
        onCompositionEnd={() => { composing.current = false; emit(); }}
        onPaste={onPaste}
        data-ph={placeholder}
        style={{ minHeight }}
        className="rt-editor px-3 py-2 text-gray-900 focus:outline-none"
      />
    </div>
  );
}
