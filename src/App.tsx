import React, { useState, useCallback, useEffect, useRef } from 'react';
import useLocalStorage from './hooks/useLocalStorage';
import type { Transaction, WishlistItem, SavingsGoal } from './types';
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

  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'warning' } | null>(null);

  const totalSavings = transactions.reduce((sum, tx) => sum + tx.amount, 0);
  const prevTotalSavings = useRef(totalSavings);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pendingWishlistItem, setPendingWishlistItem] = useState<Omit<WishlistItem, 'id'> | null>(null);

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

  const addWishlistItemFinal = useCallback((item: Omit<WishlistItem, 'id'>) => {
    const newWishlistItem: WishlistItem = { ...item, id: crypto.randomUUID(), pinned: false };
    setWishlist(prev => [...prev, newWishlistItem]);
  }, [setWishlist]);

  const handleAddWishlistItem = useCallback((item: Omit<WishlistItem, 'id'>) => {
    if (totalSavings >= item.price) {
      setPendingWishlistItem(item);
      setIsModalOpen(true);
    } else {
      addWishlistItemFinal(item);
    }
  }, [totalSavings, addWishlistItemFinal]);

  const handleRemoveWishlistItem = useCallback((id: string) => {
    setWishlist(prev => prev.filter(item => item.id !== id));
  }, [setWishlist]);

  const handleToggleWishlistPin = useCallback((id: string) => {
    setWishlist(prev =>
      prev.map(item =>
        item.id === id ? { ...item, pinned: !item.pinned } : item
      )
    );
  }, [setWishlist]);

  const handleModalConfirmBuy = () => {
     if (pendingWishlistItem) {
        const cost = pendingWishlistItem.price;
        const buyTransaction: Transaction = {
            id: crypto.randomUUID(),
            amount: -cost,
            timestamp: `Pembelian: ${pendingWishlistItem.name} - ${formatDateWIB(new Date())}`
        };
        setTransactions(prev => [buyTransaction, ...prev]);
        addWishlistItemFinal(pendingWishlistItem); // Still add to wishlist as a record
     }
    setIsModalOpen(false);
    setPendingWishlistItem(null);
  };
  
  const handleModalKeepSaving = () => {
    if (pendingWishlistItem) {
        addWishlistItemFinal(pendingWishlistItem);
    }
    setIsModalOpen(false);
    setPendingWishlistItem(null);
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
      <main className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
           <SavingsManager 
              totalSavings={totalSavings}
              transactions={transactions}
              onAddSaving={handleAddSaving}
           />
        </div>
        <div className="lg:col-span-1">
          <SavingsGoalTracker 
              goal={goal}
              currentSavings={totalSavings}
              onUpdateGoal={setGoal}
          />
        </div>
        <div className="lg:col-span-1">
          <WishlistManager 
            wishlist={wishlist}
            totalSavings={totalSavings}
            onAddWishlistItem={handleAddWishlistItem}
            onRemoveWishlistItem={handleRemoveWishlistItem}
            onTogglePin={handleToggleWishlistPin}
          />
        </div>
      </main>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Konfirmasi Pembelian">
        <p className="text-slate-600 dark:text-slate-300 mb-6">Tabungan anda tercukupi untuk membeli "{pendingWishlistItem?.name}"! Apakah anda ingin membeli sekarang atau menabung dulu?</p>
        <div className="flex justify-end gap-4">
          <button onClick={handleModalKeepSaving} className="px-4 py-2 bg-slate-200 dark:bg-slate-600 text-slate-800 dark:text-slate-100 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500">
            Menabung Dulu
          </button>
          <button onClick={handleModalConfirmBuy} className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">
            Ya, Beli Sekarang!
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default App;