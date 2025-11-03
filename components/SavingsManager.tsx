
import React, { useState } from 'react';
import type { Transaction } from '../types';
import { formatCurrency, formatDateWIB } from '../utils/formatters';
import Card from './Card';

interface SavingsManagerProps {
  totalSavings: number;
  transactions: Transaction[];
  onAddSaving: (amount: number) => void;
}

const SavingsManager: React.FC<SavingsManagerProps> = ({ totalSavings, transactions, onAddSaving }) => {
  const [amount, setAmount] = useState('');

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value;
    // Remove non-digit characters to get the pure number
    const numericValue = rawValue.replace(/[^0-9]/g, '');
    if (numericValue) {
      // Format the number with Indonesian thousand separators for display
      const formattedValue = new Intl.NumberFormat('id-ID').format(Number(numericValue));
      setAmount(formattedValue);
    } else {
      setAmount('');
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Remove thousand separators (.) before parsing
    const parsedAmount = parseInt(amount.replace(/\./g, ''), 10);
    if (!isNaN(parsedAmount) && parsedAmount > 0) {
      onAddSaving(parsedAmount);
      setAmount('');
    }
  };
  
  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Tabungan</h2>
        <p className="text-4xl font-bold text-green-500 mt-2">{formatCurrency(totalSavings)}</p>
      </Card>

      <Card>
        <h2 className="text-xl font-bold mb-4">Tambah Tabungan</h2>
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-4">
          <input
            type="text"
            inputMode="numeric"
            value={amount}
            onChange={handleAmountChange}
            placeholder="Masukkan jumlah, cth: 10.000"
            className="flex-grow p-3 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          />
          <button type="submit" className="bg-indigo-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-indigo-700 transition-colors duration-300">
            <i className="fas fa-plus mr-2"></i>Simpan
          </button>
        </form>
      </Card>
      
      <Card>
        <h2 className="text-xl font-bold mb-4">Riwayat Pemasukan Tabungan</h2>
        <div className="max-h-60 overflow-y-auto space-y-3 pr-2">
          {transactions.length > 0 ? (
            transactions.map((tx) => (
              <div key={tx.id} className="flex justify-between items-center bg-slate-50 dark:bg-slate-700/50 p-3 rounded-lg">
                <div>
                    <p className={`font-semibold ${tx.amount >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>{formatCurrency(tx.amount)}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{tx.timestamp}</p>
                </div>
                {tx.amount >= 0 ? (
                    <i className="fas fa-check-circle text-green-500"></i>
                ) : (
                    <i className="fas fa-minus-circle text-red-500"></i>
                )}
              </div>
            ))
          ) : (
            <p className="text-center text-slate-500 dark:text-slate-400 py-4">Belum ada transaksi.</p>
          )}
        </div>
      </Card>
    </div>
  );
};

export default SavingsManager;
