import React, { useState, useRef } from 'react';
import { compressImage, createPreview } from '../lib/imageUtils';

interface PhotoUploaderProps {
  value: File[];
  onChange: (files: File[]) => void;
  existingPhotos?: string[];
  listingId?: string;
  onRemoveExisting?: (index: number) => void;
}

export default function PhotoUploader({
  value,
  onChange,
  existingPhotos = [],
  listingId,
  onRemoveExisting,
}: PhotoUploaderProps) {
  const [previews, setPreviews] = useState<string[]>([]);
  const [isCompressing, setIsCompressing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsCompressing(true);
    try {
      const newPreviews: string[] = [];
      const compressedFiles: File[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) continue;
        const preview = await createPreview(file);
        newPreviews.push(preview);
        const compressed = await compressImage(file);
        const compressedFile = new File([compressed], file.name.replace(/\.[^.]+$/, '.jpg'), {
          type: 'image/jpeg',
        });
        compressedFiles.push(compressedFile);
      }
      setPreviews([...previews, ...newPreviews]);
      onChange([...value, ...compressedFiles]);
    } catch (error) {
      console.error('Error compressing images:', error);
      alert('Ошибка при обработке изображений');
    } finally {
      setIsCompressing(false);
    }
  };

  const removeFile = (index: number) => {
    const newFiles = value.filter((_, i) => i !== index);
    const newPreviews = previews.filter((_, i) => i !== index);
    onChange(newFiles);
    setPreviews(newPreviews);
  };

  const getExistingPhotoUrl = (filename: string) =>
    listingId
      ? `https://avitomanager.duckdns.org/api/files/listings/${listingId}/${filename}`
      : '';

  return (
    <div>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
        {/* Существующие фото */}
        {existingPhotos.map((photo, idx) => (
          <div
            key={`existing-${idx}`}
            className="relative aspect-square rounded-lg overflow-hidden border border-gray-200"
          >
            <img
              src={getExistingPhotoUrl(photo)}
              alt={`Фото ${idx + 1}`}
              className="w-full h-full object-cover"
            />
            {onRemoveExisting && (
              <button
                type="button"
                onClick={() => onRemoveExisting(idx)}
                className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600 transition-colors shadow"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        ))}

        {/* Новые фото (превью) */}
        {previews.map((preview, idx) => (
          <div
            key={`preview-${idx}`}
            className="relative aspect-square rounded-lg overflow-hidden border-2 border-primary-300"
          >
            <img
              src={preview}
              alt={`Новое фото ${idx + 1}`}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => removeFile(idx)}
              className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600 transition-colors shadow"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <div className="absolute bottom-0 left-0 right-0 bg-primary-500/80 text-white text-xs text-center py-0.5">
              Новое
            </div>
          </div>
        ))}

        {/* Кнопка загрузки */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isCompressing}
          className="aspect-square rounded-lg border-2 border-dashed border-gray-300 hover:border-primary-400 flex flex-col items-center justify-center gap-1 text-gray-400 hover:text-primary-500 transition-colors"
        >
          {isCompressing ? (
            <svg className="w-8 h-8 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : (
            <>
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
              </svg>
              <span className="text-xs">Добавить</span>
            </>
          )}
        </button>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => handleFiles(e.target.files)}
        className="hidden"
      />
      <p className="text-xs text-gray-400 mt-2">
        Фото автоматически сжимаются до 1200px. Поддерживаются JPEG, PNG, WebP.
      </p>
    </div>
  );
}
