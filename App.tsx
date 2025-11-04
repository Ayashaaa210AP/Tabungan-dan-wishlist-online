import React, { useState, useCallback, useEffect, useRef } from 'react';
import useLocalStorage from './hooks/useLocalStorage';
import type { Transaction, WishlistItem, SavingsGoal, DeletedWishlistItem } from './types';
import { formatDateWIB, formatCurrency } from './utils/formatters';
import SavingsManager from './components/SavingsManager';
import SavingsGoalTracker from './components/SavingsGoalTracker';
import WishlistManager from './components/WishlistManager';
import Modal from './components/Modal';
import Notification from './components/Notification';

const App: React.FC = () => {
  const [transactions, setTransactions] = useLocalStorage<Transaction[]>('transactions', []);
  const [wishlist, setWishlist] = useLocalStorage<WishlistItem[]>('wishlist', []);
  const [goal, setGoal] = useLocalStorage<SavingsGoal>('savingsGoal', {
    target: 1000000,
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString().split('T')[0],
  });
  const [deletedItems, setDeletedItems] = useLocalStorage<DeletedWishlistItem[]>('deletedWishlistItems', []);

  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'warning' } | null>(null);

  const totalSavings = transactions.reduce((sum, tx) => sum + tx.amount, 0);
  const prevTotalSavings = useRef(totalSavings);

  const [checkoutState, setCheckoutState] = useState<{ mode: 'none' | 'offline' | 'online', item: WishlistItem | null }>({ mode: 'none', item: null });
  const [itemToDelete, setItemToDelete] = useState<WishlistItem | null>(null);
  const [itemToPermanentlyDelete, setItemToPermanentlyDelete] = useState<DeletedWishlistItem | null>(null);


  useEffect(() => {
    if (!goal || !goal.target || goal.target <= 0) {
      return;
    }

    const wasGoalReached = prevTotalSavings.current >= goal.target;
    const isGoalReached = totalSavings >= goal.target;

    if (!wasGoalReached && isGoalReached) {
      setNotification({
        message: `Selamat! Anda telah mencapai target tabungan Anda sebesar ${formatCurrency(goal.target)}!`,
        type: 'success',
      });
    }

    const nearGoalThreshold = goal.target * 0.9;
    const wasNearGoal = prevTotalSavings.current >= nearGoalThreshold && prevTotalSavings.current < goal.target;
    const isNearGoal = totalSavings >= nearGoalThreshold && totalSavings < goal.target;

    if (!wasNearGoal && isNearGoal) {
       setNotification({
        message: `Hampir tercapai! Sisa ${formatCurrency(goal.target - totalSavings)} untuk mencapai target Anda.`,
        type: 'warning',
      });
    }
    
    prevTotalSavings.current = totalSavings;
  }, [totalSavings, goal]);

  const handleAddSaving = useCallback((amount: number) => {
    const newTransaction: Transaction = {
      id: crypto.randomUUID(),
      amount,
      timestamp: formatDateWIB(new Date()),
    };
    setTransactions(prev => [newTransaction, ...prev]);
  }, [setTransactions]);

  const handleAddWishlistItem = useCallback((item: Omit<WishlistItem, 'id' | 'createdAt' | 'pinned'>) => {
    const newWishlistItem: WishlistItem = { 
        ...item, 
        id: crypto.randomUUID(), 
        createdAt: new Date().toISOString(),
        pinned: false 
    };
    setWishlist(prev => [newWishlistItem, ...prev]);
  }, [setWishlist]);

  const handleRemoveWishlistItem = useCallback((id: string) => {
    const itemToRemove = wishlist.find(item => item.id === id);
    if (!itemToRemove) return;

    if (totalSavings >= itemToRemove.price) {
        setItemToDelete(itemToRemove);
    } else {
        const { pinned, ...restOfItem } = itemToRemove;
        const deletedItem: DeletedWishlistItem = {
            ...restOfItem,
            deletedAt: new Date().toISOString(),
        };
        setDeletedItems(prev => [deletedItem, ...prev]);
        setWishlist(prev => prev.filter(item => item.id !== id));
    }
  }, [wishlist, totalSavings, setWishlist, setDeletedItems]);

  const handleConfirmDelete = () => {
    if (!itemToDelete) return;

    const { pinned, ...restOfItem } = itemToDelete;
    const deletedItem: DeletedWishlistItem = {
        ...restOfItem,
        deletedAt: new Date().toISOString(),
    };

    setDeletedItems(prev => [deletedItem, ...prev]);
    setWishlist(prev => prev.filter(item => item.id !== itemToDelete.id));

    setItemToDelete(null);
  };

  const handleRestoreWishlistItem = useCallback((id: string) => {
    const itemToRestore = deletedItems.find(item => item.id === id);
    if (!itemToRestore) return;

    const { deletedAt, ...restOfItem } = itemToRestore;
    const restoredItem: WishlistItem = {
      ...restOfItem,
      pinned: false, // Restored items are not pinned by default
    };

    setWishlist(prev => [restoredItem, ...prev]);
    setDeletedItems(prev => prev.filter(item => item.id !== id));
  }, [deletedItems, setWishlist, setDeletedItems]);

  const handlePermanentlyDeleteWishlistItem = useCallback((id: string) => {
    const itemToDelete = deletedItems.find(item => item.id === id);
    if (!itemToDelete) return;

    if (totalSavings >= itemToDelete.price) {
        setItemToPermanentlyDelete(itemToDelete);
    } else {
        setDeletedItems(prev => prev.filter(item => item.id !== id));
    }
  }, [deletedItems, totalSavings, setDeletedItems]);

  const handleConfirmPermanentDelete = () => {
    if (!itemToPermanentlyDelete) return;
    setDeletedItems(prev => prev.filter(item => item.id !== itemToPermanentlyDelete.id));
    setItemToPermanentlyDelete(null);
  };


  const handleToggleWishlistPin = useCallback((id: string) => {
    setWishlist(prev =>
      prev.map(item =>
        item.id === id ? { ...item, pinned: !item.pinned } : item
      )
    );
  }, [setWishlist]);

  const handleInitiateCheckout = useCallback((id: string) => {
    const item = wishlist.find(i => i.id === id);
    if (item && totalSavings >= item.price) {
        setCheckoutState({ mode: item.category, item: item });
    }
  }, [wishlist, totalSavings]);

  const handleConfirmCheckout = () => {
    if (checkoutState.item) {
        const cost = checkoutState.item.price;
        const buyTransaction: Transaction = {
            id: crypto.randomUUID(),
            amount: -cost,
            timestamp: `Pembelian: ${checkoutState.item.name} - ${formatDateWIB(new Date())}`
        };
        setTransactions(prev => [buyTransaction, ...prev]);
        setWishlist(prev => prev.filter(item => item.id !== checkoutState.item!.id));
    }
    setCheckoutState({ mode: 'none', item: null });
  };
  
  const handleCancelCheckout = () => {
    setCheckoutState({ mode: 'none', item: null });
  };


  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      {notification && (
        <Notification
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification(null)}
        />
      )}
      <header className="text-center mb-8">
        <h1 className="text-4xl font-extrabold text-slate-800 dark:text-slate-100">
          <i className="fas fa-piggy-bank text-indigo-500"></i> Personal Savings Tracker
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-2">Selamat datang! Mari menabung untuk masa depan.</p>
      </header>
      <main className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
           <SavingsManager 
              totalSavings={totalSavings}
              transactions={transactions}
              onAddSaving={handleAddSaving}
           />
        </div>
        <div className="lg:col-span-1 space-y-6">
          <SavingsGoalTracker 
              goal={goal}
              currentSavings={totalSavings}
              onUpdateGoal={setGoal}
          />
        </div>
        <div className="md:col-span-2 lg:col-span-1">
          <WishlistManager 
            wishlist={wishlist}
            deletedItems={deletedItems}
            totalSavings={totalSavings}
            onAddWishlistItem={handleAddWishlistItem}
            onRemoveWishlistItem={handleRemoveWishlistItem}
            onTogglePin={handleToggleWishlistPin}
            onCheckoutWishlistItem={handleInitiateCheckout}
            onRestoreWishlistItem={handleRestoreWishlistItem}
            onPermanentlyDeleteWishlistItem={handlePermanentlyDeleteWishlistItem}
          />
        </div>
      </main>

      {/* Offline Checkout Modal */}
      <Modal isOpen={checkoutState.mode === 'offline'} onClose={handleCancelCheckout} title="Konfirmasi Checkout">
        <p className="text-slate-600 dark:text-slate-300 mb-6">
            Anda akan membeli "{checkoutState.item?.name}" seharga {formatCurrency(checkoutState.item?.price || 0)}. 
            Jumlah ini akan dikurangi dari total tabungan Anda. Lanjutkan?
        </p>
        <div className="flex justify-end gap-4">
          <button onClick={handleCancelCheckout} className="px-4 py-2 bg-slate-200 dark:bg-slate-600 text-slate-800 dark:text-slate-100 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500">
            Batal
          </button>
          <button onClick={handleConfirmCheckout} className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">
            Ya, Beli & Checkout
          </button>
        </div>
      </Modal>

      {/* Online Checkout Modal */}
       <Modal isOpen={checkoutState.mode === 'online'} onClose={handleCancelCheckout} title="Checkout Online">
        <div className="text-slate-600 dark:text-slate-300 mb-6 space-y-4">
            <p>Anda akan diarahkan ke situs eksternal untuk membeli "{checkoutState.item?.name}".</p>
            <a 
                href={checkoutState.item?.url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-full block text-center bg-blue-500 text-white font-bold py-3 px-6 rounded-lg hover:bg-blue-600 transition-colors duration-300"
            >
                <i className="fas fa-external-link-alt mr-2"></i>Kunjungi Situs Web
            </a>
            <p className="text-sm text-center pt-2">Setelah menyelesaikan pembelian di situs tersebut, kembali ke sini dan konfirmasi.</p>
        </div>
        <div className="flex justify-end gap-4">
          <button onClick={handleCancelCheckout} className="px-4 py-2 bg-slate-200 dark:bg-slate-600 text-slate-800 dark:text-slate-100 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500">
            Batal
          </button>
          <button onClick={handleConfirmCheckout} className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">
            <i className="fas fa-check mr-2"></i>Ya, Konfirmasi Pembelian
          </button>
        </div>
      </Modal>

      <Modal isOpen={!!itemToDelete} onClose={() => setItemToDelete(null)} title="Konfirmasi Hapus Wishlist">
        {itemToDelete && (
          <>
            <div className="text-slate-600 dark:text-slate-300 mb-6 space-y-2">
                <p>Apakah Anda yakin ingin menghapus "{itemToDelete.name}"?</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    Dibuat pada: {formatDateWIB(new Date(itemToDelete.createdAt))}<br/>
                    Total Wishlist: {formatCurrency(itemToDelete.price)}<br/>
                    Status: <span className="font-semibold text-green-500">Tercukupi</span>
                </p>
            </div>
            <div className="flex justify-end gap-4">
              <button onClick={() => setItemToDelete(null)} className="px-4 py-2 bg-slate-200 dark:bg-slate-600 text-slate-800 dark:text-slate-100 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500">
                Tidak
              </button>
              <button onClick={handleConfirmDelete} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">
                Iya
              </button>
            </div>
          </>
        )}
      </Modal>

      <Modal isOpen={!!itemToPermanentlyDelete} onClose={() => setItemToPermanentlyDelete(null)} title="Konfirmasi Hapus Permanen">
        {itemToPermanentlyDelete && (
          <>
            <div className="text-slate-600 dark:text-slate-300 mb-6 space-y-2">
                <p>Apakah Anda benar-benar yakin ingin menghapus "{itemToPermanentlyDelete.name}" secara permanen?</p>
                <p className="font-bold text-red-500">Tindakan ini tidak dapat diurungkan.</p>
            </div>
            <div className="flex justify-end gap-4">
              <button onClick={() => setItemToPermanentlyDelete(null)} className="px-4 py-2 bg-slate-200 dark:bg-slate-600 text-slate-800 dark:text-slate-100 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500">
                Tidak, Batalkan
              </button>
              <button onClick={handleConfirmPermanentDelete} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">
                Iya, Hapus Permanen
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
};

export default App;