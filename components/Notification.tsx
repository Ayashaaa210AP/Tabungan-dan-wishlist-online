import React, { useEffect } from 'react';

interface NotificationProps {
  message: string;
  type: 'success' | 'warning';
  onClose: () => void;
}

const Notification: React.FC<NotificationProps> = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 7000); // Auto-dismiss after 7 seconds

    return () => clearTimeout(timer);
  }, [onClose]);

  const baseClasses = "fixed top-5 right-5 z-50 max-w-sm w-full p-4 rounded-lg shadow-lg border-l-4 flex items-start gap-3 animate-fade-in-right";
  
  const typeClasses = {
    success: 'bg-green-100 dark:bg-green-800/60 border-green-500 text-green-800 dark:text-green-100',
    warning: 'bg-yellow-100 dark:bg-yellow-800/60 border-yellow-500 text-yellow-800 dark:text-yellow-100',
  };

  const iconClasses = {
    success: 'fas fa-check-circle text-green-500',
    warning: 'fas fa-exclamation-triangle text-yellow-500',
  }

  return (
    <div className={`${baseClasses} ${typeClasses[type]}`} role="alert">
      <div className="flex-shrink-0">
        <i className={`${iconClasses[type]} text-xl`}></i>
      </div>
      <div className="flex-grow">
        <p className="font-bold">{type === 'success' ? 'Target Tercapai!' : 'Hampir Sampai!'}</p>
        <p className="text-sm">{message}</p>
      </div>
      <button onClick={onClose} aria-label="Tutup" className="ml-auto -mx-1.5 -my-1.5 p-1.5 rounded-full hover:bg-black/10 transition-colors">
        <i className="fas fa-times"></i>
      </button>
    </div>
  );
};

export default Notification;
