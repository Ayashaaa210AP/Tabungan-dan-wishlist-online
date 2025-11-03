
import React from 'react';
import type { SavingsGoal } from '../types';
import { formatCurrency } from '../utils/formatters';
import Card from './Card';

interface SavingsGoalTrackerProps {
  goal: SavingsGoal;
  currentSavings: number;
  onUpdateGoal: (goal: SavingsGoal) => void;
}

const SavingsGoalTracker: React.FC<SavingsGoalTrackerProps> = ({ goal, currentSavings, onUpdateGoal }) => {
  const progress = Math.min((currentSavings / goal.target) * 100, 100);

  const handleGoalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdateGoal({ ...goal, [e.target.name]: e.target.name === 'target' ? Number(e.target.value) : e.target.value });
  };
  
  return (
    <Card className="flex flex-col h-full">
      <h2 className="text-xl font-bold mb-4">Target Tabungan</h2>
      <div className="mb-4">
        <label className="block text-sm font-medium mb-1">Target</label>
        <input type="number" name="target" value={goal.target} onChange={handleGoalChange} className="w-full p-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg"/>
      </div>
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium mb-1">Dari Tanggal</label>
          <input type="date" name="startDate" value={goal.startDate} onChange={handleGoalChange} className="w-full p-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg"/>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Sampai Tanggal</label>
          <input type="date" name="endDate" value={goal.endDate} onChange={handleGoalChange} className="w-full p-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg"/>
        </div>
      </div>
      
      <div className="mt-auto">
        <div className="flex justify-between items-baseline mb-1">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">Progress</span>
            <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">{progress.toFixed(2)}%</span>
        </div>
        <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-4">
          <div
            className="bg-indigo-600 h-4 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
        <p className="text-center mt-2 text-sm text-slate-500 dark:text-slate-400">
            {formatCurrency(currentSavings)} / {formatCurrency(goal.target)}
        </p>
      </div>
    </Card>
  );
};

export default SavingsGoalTracker;
