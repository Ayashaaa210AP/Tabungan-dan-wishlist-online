import React, { useState, useMemo } from 'react';
import type { WishlistItem } from '../types';
import { formatCurrency } from '../utils/formatters';
import Card from './Card';
import Modal from './Modal';

interface WishlistManagerProps {
  wishlist: WishlistItem[];
  totalSavings: number;
  onAddWishlistItem: (item: Omit<WishlistItem, 'id'>) => void;
  onRemoveWishlistItem: (id: string) => void;
  onTogglePin: (id: string) => void;
}

const WishlistItemCard: React.FC<{ item: WishlistItem, canAfford: boolean, onRemove: (id: string) => void, onPinClick: (item: WishlistItem) => void }> = ({ item, canAfford, onRemove, onPinClick }) => {
  return (
    <div className="relative bg-slate-50 dark:bg-slate-700/50 rounded-lg overflow-hidden shadow">
      <img src={item.image} alt={item.name} className="w-full h-40 object-cover"/>
      <div className="p-4">
        <h3 className="font-bold text-lg truncate">{item.name}</h3>
        <p className={`font-semibold text-lg ${canAfford ? 'text-green-500' : 'text-red-500'}`}>
          {formatCurrency(item.price)}
        </p>
      </div>
       <div className="absolute top-2 right-2 flex flex-col gap-2">
         <button 
           onClick={() => onPinClick(item)} 
           aria-label={item.pinned ? 'Unpin item' : 'Pin item'}
           className={`bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm text-slate-600 dark:text-slate-200 rounded-full h-8 w-8 flex items-center justify-center hover:bg-white dark:hover:bg-slate-900 transition-colors ${item.pinned ? 'text-indigo-500' : ''}`}>
            <i className="fas fa-thumbtack fa-sm"></i>
         </button>
        <button onClick={() => onRemove(item.id)} aria-label="Remove item" className="bg-red-500 text-white rounded-full h-8 w-8 flex items-center justify-center hover:bg-red-600 transition-colors">
          <i className="fas fa-trash-alt fa-sm"></i>
        </button>
      </div>
    </div>
  );
};


const WishlistManager: React.FC<WishlistManagerProps> = ({ wishlist, totalSavings, onAddWishlistItem, onRemoveWishlistItem, onTogglePin }) => {
  const [newItem, setNewItem] = useState({
    name: '',
    price: '',
    image: null as string | null,
  });
  const [sortBy, setSortBy] = useState('default');
  const [pinConfirmationItem, setPinConfirmationItem] = useState<WishlistItem | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setNewItem(prev => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewItem(prev => ({ ...prev, image: reader.result as string }));
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsedPrice = parseInt(newItem.price, 10);
    if (newItem.name && !isNaN(parsedPrice) && parsedPrice > 0 && newItem.image) {
      onAddWishlistItem({ name: newItem.name, price: parsedPrice, image: newItem.image });
      setNewItem({ name: '', price: '', image: null });
      (e.target as HTMLFormElement).reset();
    }
  };

  const handlePinClick = (item: WishlistItem) => {
    if (item.pinned) {
      // Unpin directly without confirmation
      onTogglePin(item.id);
    } else {
      // Ask for confirmation to pin
      setPinConfirmationItem(item);
    }
  };

  const confirmPin = () => {
    if (pinConfirmationItem) {
      onTogglePin(pinConfirmationItem.id);
    }
    setPinConfirmationItem(null);
  };

  const cancelPin = () => {
    setPinConfirmationItem(null);
  };

  const { pinnedItems, unpinnedItems } = useMemo(() => {
      const pinned = wishlist.filter(item => item.pinned);
      const unpinned = wishlist.filter(item => !item.pinned);

      // Sorting logic for unpinned items
      const sortFunction = (items: WishlistItem[]) => {
          let sorted = [...items];
          switch (sortBy) {
              case 'name-asc':
                  sorted.sort((a, b) => a.name.localeCompare(b.name));
                  break;
              case 'name-desc':
                  sorted.sort((a, b) => b.name.localeCompare(a.name));
                  break;
              case 'price-asc':
                  sorted.sort((a, b) => a.price - b.price);
                  break;
              case 'price-desc':
                  sorted.sort((a, b) => b.price - a.price);
                  break;
              default:
                  // 'default' is chronological, original order is preserved
                  break;
          }
          return sorted;
      }

      const affordable = unpinned.filter(i => totalSavings >= i.price);
      const unaffordable = unpinned.filter(i => totalSavings < i.price);

      const sortedAffordable = sortFunction(affordable);
      const sortedUnaffordable = sortFunction(unaffordable);
      
      const finalUnpinned = [...sortedAffordable, ...sortedUnaffordable];

      // Sort pinned items as well
      const sortedPinned = sortFunction(pinned);

      return { pinnedItems: sortedPinned, unpinnedItems: finalUnpinned };
  }, [wishlist, sortBy, totalSavings]);

  return (
    <Card className="flex flex-col h-full">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">Wishlist</h2>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="p-2 text-sm bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
        >
          <option value="default">Urutkan: Terbaru</option>
          <option value="price-asc">Urutkan: Harga Terendah</option>
          <option value="price-desc">Urutkan: Harga Tertinggi</option>
          <option value="name-asc">Urutkan: Nama (A-Z)</option>
          <option value="name-desc">Urutkan: Nama (Z-A)</option>
        </select>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 mb-6">
        <input type="text" name="name" placeholder="Nama Barang" value={newItem.name} onChange={handleInputChange} required className="w-full p-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg"/>
        <input type="number" name="price" placeholder="Nominal Harga" value={newItem.price} onChange={handleInputChange} required className="w-full p-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg"/>
        <input type="file" accept="image/*" onChange={handleImageChange} required className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"/>
        <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-indigo-700 transition-colors duration-300">
          <i className="fas fa-plus mr-2"></i>Tambah Wishlist
        </button>
      </form>
      <div className="flex-grow overflow-y-auto max-h-[calc(100vh-20rem)] pr-2">
        {pinnedItems.length > 0 && (
          <div className="mb-6">
            <h3 className="text-lg font-bold mb-3 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-2">
              Wishlist Sematan Mu
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {pinnedItems.map(item => (
                <WishlistItemCard 
                  key={item.id} 
                  item={item} 
                  canAfford={totalSavings >= item.price}
                  onRemove={onRemoveWishlistItem}
                  onPinClick={handlePinClick}
                />
              ))}
            </div>
          </div>
        )}

        {unpinnedItems.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {unpinnedItems.map((item) => (
              <WishlistItemCard 
                key={item.id} 
                item={item} 
                canAfford={totalSavings >= item.price}
                onRemove={onRemoveWishlistItem}
                onPinClick={handlePinClick}
              />
            ))}
          </div>
        ) : (
           pinnedItems.length === 0 && <p className="text-center text-slate-500 dark:text-slate-400 pt-10">Wishlist kamu kosong.</p>
        )}
      </div>

      <Modal isOpen={!!pinConfirmationItem} onClose={cancelPin} title="Konfirmasi Sematkan">
          <p className="text-slate-600 dark:text-slate-300 mb-6">Apakah Anda yakin ingin menyematkan "{pinConfirmationItem?.name}"?</p>
          <div className="flex justify-end gap-4">
            <button onClick={cancelPin} className="px-4 py-2 bg-slate-200 dark:bg-slate-600 text-slate-800 dark:text-slate-100 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500">
              Batal
            </button>
            <button onClick={confirmPin} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
              Ya, Sematkan!
            </button>
          </div>
      </Modal>
    </Card>
  );
};

export default WishlistManager;