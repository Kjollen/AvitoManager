import React from 'react';
import { Listing } from '../types/listing';
import StatusBadge from './StatusBadge';
import { formatPrice, formatDate } from '../lib/utils';

interface ListingCardProps {
  listing: Listing;
  onClick: () => void;
}

export default function ListingCard({ listing, onClick }: ListingCardProps) {
  const photoUrl = listing.photos?.[0]
    ? `https://avitomanager.duckdns.org/api/files/listings/${listing.id}/${listing.photos[0]}`
    : null;

  return (
    <div
      className="card cursor-pointer hover:shadow-md transition-shadow duration-200 active:scale-[0.98]"
      onClick={onClick}
    >
      {/* Фото */}
      <div className="aspect-[4/3] bg-gray-100 relative overflow-hidden">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={listing.title}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}
        <div className="absolute top-2 right-2">
          <StatusBadge status={listing.status} />
        </div>
        {(listing.photos?.length ?? 0) > 1 && (
          <div className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-0.5 rounded">
            {listing.photos?.length ?? 0} фото
          </div>
        )}
      </div>

      {/* Контент */}
      <div className="p-3">
        <h3 className="font-medium text-gray-900 truncate">{listing.title}</h3>
        <p className="text-lg font-bold text-gray-900 mt-1">{formatPrice(listing.price)}</p>
        <div className="flex items-center justify-between mt-2">
          <span className="text-xs text-gray-500">{listing.category}</span>
          <span className="text-xs text-gray-400">{formatDate(listing.updated)}</span>
        </div>
      </div>
    </div>
  );
}
