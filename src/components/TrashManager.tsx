import React from 'react';
import type { DeletedWishlistItem } from '../types';
import { formatCurrency, formatDateWIB } from '../utils/formatters';
import Card from './Card';

interface TrashManagerProps {
  deletedItems: DeletedWishlistItem[];
}

const TrashManager: React.FC<TrashManagerProps> = ({ deletedItems }) => {
  const sortedItems = [...deletedItems].sort((a, b) => new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime());

  return (
    <Card>
      <h2 className="text-xl font-bold mb-4">Tong Sampah Wishlist</h2>
      <div className="max-h-60 overflow-y-auto space-y-3 pr-2">
        {sortedItems.length > 0 ? (
          sortedItems.map((item) => (
            <div key={item.id} className="flex justify-between items-center bg-slate-50 dark:bg-slate-700/50 p-3 rounded-lg">
              <div>
                <p className="font-semibold text-slate-700 dark:text-slate-300">{item.name}</p>
                <p className="text-sm text-red-500 dark:text-red-400">{formatCurrency(item.price)}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Dihapus: {formatDateWIB(new Date(item.deletedAt))}</p>
              </div>
              <i className="fas fa-trash-alt text-slate-400"></i>
            </div>
          ))
        ) : (
          <p className="text-center text-slate-500 dark:text-slate-400 py-4">Tong sampah kosong.</p>
        )}
      </div>
    </Card>
  );
};

export default TrashManager;
