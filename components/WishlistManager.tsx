import React, { useState, useMemo } from 'react';
import type { WishlistItem, DeletedWishlistItem } from '../types';
import { formatCurrency, formatDateWIB } from '../utils/formatters';
import Card from './Card';
import Modal from './Modal';

interface WishlistManagerProps {
  wishlist: WishlistItem[];
  deletedItems: DeletedWishlistItem[];
  totalSavings: number;
  onAddWishlistItem: (item: Omit<WishlistItem, 'id' | 'createdAt' | 'pinned'>) => void;
  onRemoveWishlistItem: (id: string) => void;
  onTogglePin: (id: string) => void;
  onCheckoutWishlistItem: (id: string) => void;
  onRestoreWishlistItem: (id: string) => void;
  onPermanentlyDeleteWishlistItem: (id: string) => void;
}

const WishlistItemCard: React.FC<{ 
    item: WishlistItem; 
    canAfford: boolean; 
    onRemove: (id: string) => void; 
    onPinClick: (item: WishlistItem) => void;
    onCheckout: (id: string) => void;
}> = ({ item, canAfford, onRemove, onPinClick, onCheckout }) => {
  return (
    <div className="relative bg-slate-50 dark:bg-slate-700/50 rounded-lg overflow-hidden shadow">
      <img src={item.image} alt={item.name} className="w-full h-40 object-cover"/>
      <div className="p-4">
        <h3 className="font-bold text-lg truncate flex items-center gap-2">
          {item.name}
          {item.category === 'online' && (
            <a href={item.url} target="_blank" rel="noopener noreferrer" title="Kunjungi situs produk" className="text-indigo-500 hover:text-indigo-400">
              <i className="fas fa-external-link-alt fa-xs"></i>
            </a>
          )}
        </h3>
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
        {canAfford && (
            <button onClick={() => onCheckout(item.id)} aria-label="Checkout item" className="bg-green-500 text-white rounded-full h-8 w-8 flex items-center justify-center hover:bg-green-600 transition-colors">
              <i className="fas fa-shopping-cart fa-sm"></i>
            </button>
        )}
        <button onClick={() => onRemove(item.id)} aria-label="Remove item" className="bg-red-500 text-white rounded-full h-8 w-8 flex items-center justify-center hover:bg-red-600 transition-colors">
          <i className="fas fa-trash-alt fa-sm"></i>
        </button>
      </div>
    </div>
  );
};


const WishlistManager: React.FC<WishlistManagerProps> = ({ 
    wishlist, 
    deletedItems, 
    totalSavings, 
    onAddWishlistItem, 
    onRemoveWishlistItem, 
    onTogglePin, 
    onCheckoutWishlistItem,
    onRestoreWishlistItem,
    onPermanentlyDeleteWishlistItem
}) => {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [category, setCategory] = useState<'offline' | 'online'>('offline');
  const [url, setUrl] = useState('');

  const [sortBy, setSortBy] = useState('default');
  const [pinConfirmationItem, setPinConfirmationItem] = useState<WishlistItem | null>(null);
  const [view, setView] = useState<'wishlist' | 'trash'>('wishlist');

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsedPrice = parseInt(price, 10);
    if (name && !isNaN(parsedPrice) && parsedPrice > 0 && image && (category === 'offline' || (category === 'online' && url))) {
      onAddWishlistItem({ name, price: parsedPrice, image, category, url: category === 'online' ? url : undefined });
      setName('');
      setPrice('');
      setImage(null);
      setCategory('offline');
      setUrl('');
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
                  // 'default' is chronological, based on creation time
                  sorted.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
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
  
  const sortedDeletedItems = useMemo(() => 
    [...deletedItems].sort((a, b) => new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime()), 
  [deletedItems]);

  return (
    <Card className="flex flex-col h-full">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-4">
        <h2 className="text-xl font-bold">Wishlist</h2>
         <div className="flex items-center gap-2 self-start sm:self-auto">
            <button 
              onClick={() => setView(view === 'wishlist' ? 'trash' : 'wishlist')} 
              className="p-2 text-sm bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              aria-label={view === 'wishlist' ? 'Buka Tong Sampah' : 'Kembali ke Wishlist'}
            >
              {view === 'wishlist' ? (
                  <><i className="fas fa-trash-alt mr-2"></i>Tong Sampah</>
              ) : (
                  <><i className="fas fa-arrow-left mr-2"></i>Kembali ke Wishlist</>
              )}
            </button>
            {view === 'wishlist' && (
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="p-2 text-sm bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                <option value="default">Urutkan: Terbaru</option>
                <option value="price-asc">Harga Terendah</option>
                <option value="price-desc">Harga Tertinggi</option>
                <option value="name-asc">Nama (A-Z)</option>
                <option value="name-desc">Nama (Z-A)</option>
              </select>
            )}
        </div>
      </div>

      {view === 'wishlist' ? (
        <>
          <form onSubmit={handleSubmit} className="space-y-4 mb-6">
            <input type="text" placeholder="Nama Barang" value={name} onChange={(e) => setName(e.target.value)} required className="w-full p-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg"/>
            <input type="number" placeholder="Nominal Harga" value={price} onChange={(e) => setPrice(e.target.value)} required className="w-full p-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg"/>
            <div className="flex flex-col sm:flex-row gap-y-2 gap-x-4">
                <label className="flex items-center gap-2">
                    <input type="radio" name="category" value="offline" checked={category === 'offline'} onChange={() => setCategory('offline')} className="form-radio text-indigo-600" />
                    Beli Langsung (Offline)
                </label>
                <label className="flex items-center gap-2">
                    <input type="radio" name="category" value="online" checked={category === 'online'} onChange={() => setCategory('online')} className="form-radio text-indigo-600" />
                    Beli Online
                </label>
            </div>
            {category === 'online' && (
                <input type="url" placeholder="URL/Tautan Toko" value={url} onChange={(e) => setUrl(e.target.value)} required className="w-full p-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg"/>
            )}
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
                      onCheckout={onCheckoutWishlistItem}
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
                    onCheckout={onCheckoutWishlistItem}
                  />
                ))}
              </div>
            ) : (
               pinnedItems.length === 0 && <p className="text-center text-slate-500 dark:text-slate-400 pt-10">Wishlist kamu kosong.</p>
            )}
          </div>
        </>
      ) : (
        <div className="flex-grow overflow-y-auto max-h-[calc(100vh-12rem)] pr-2 space-y-3">
            {sortedDeletedItems.length > 0 ? (
              sortedDeletedItems.map((item) => {
                const canAfford = totalSavings >= item.price;
                return (
                  <div key={item.id} className="flex justify-between items-center bg-slate-50 dark:bg-slate-700/50 p-3 rounded-lg">
                    <div className="flex items-center gap-4">
                       <img src={item.image} alt={item.name} className="w-16 h-16 object-cover rounded-md"/>
                        <div>
                          <p className="font-semibold text-slate-700 dark:text-slate-300">{item.name}</p>
                          <p className={`text-sm font-semibold ${canAfford ? 'text-green-500' : 'text-red-500'}`}>{formatCurrency(item.price)}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">Dihapus: {formatDateWIB(new Date(item.deletedAt))}</p>
                        </div>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                         <button 
                            onClick={() => onRestoreWishlistItem(item.id)} 
                            aria-label="Kembalikan item"
                            className="bg-green-500 text-white rounded-full h-8 w-8 flex items-center justify-center hover:bg-green-600 transition-colors"
                          >
                            <i className="fas fa-undo-alt fa-sm"></i>
                          </button>
                          <button 
                            onClick={() => onPermanentlyDeleteWishlistItem(item.id)} 
                            aria-label="Hapus permanen"
                            className="bg-red-500 text-white rounded-full h-8 w-8 flex items-center justify-center hover:bg-red-600 transition-colors"
                          >
                            <i className="fas fa-trash fa-sm"></i>
                          </button>
                    </div>
                  </div>
                )
              })
            ) : (
              <p className="text-center text-slate-500 dark:text-slate-400 py-4">Tong sampah kosong.</p>
            )}
        </div>
      )}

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