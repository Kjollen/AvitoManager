import React from 'react';
import { ListingStatus } from '../types/listing';

interface StatusBadgeProps {
  status: ListingStatus;
}

const STATUS_CONFIG: Record<ListingStatus, { label: string; bg: string; text: string }> = {
  draft: { label: 'Черновик', bg: 'bg-gray-100', text: 'text-gray-700' },
  ready: { label: 'Готово к публикации', bg: 'bg-green-100', text: 'text-green-700' },
  published: { label: 'Опубликовано', bg: 'bg-blue-100', text: 'text-blue-700' },
  sold: { label: 'Продано', bg: 'bg-purple-100', text: 'text-purple-700' },
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.draft;
  return (
    <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
      {config.label}
    </span>
  );
}
