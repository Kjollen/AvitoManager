import React from 'react';

interface StatusBadgeProps {
  status: 'draft' | 'ready' | 'published';
}

const statusConfig = {
  draft: { label: 'Черновик', className: 'bg-yellow-100 text-yellow-800' },
  ready: { label: 'Готово', className: 'bg-green-100 text-green-800' },
  published: { label: 'Опубликовано', className: 'bg-blue-100 text-blue-800' },
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status] || statusConfig.draft;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.className}`}>
      {config.label}
    </span>
  );
}
