
export interface Transaction {
  id: string;
  amount: number;
  timestamp: string;
}

export interface WishlistItem {
  id: string;
  name: string;
  price: number;
  image: string; // Base64 encoded image
  createdAt: string;
  pinned?: boolean;
  category: 'offline' | 'online';
  url?: string;
}

export interface DeletedWishlistItem extends Omit<WishlistItem, 'pinned'> {
  deletedAt: string;
}

export interface SavingsGoal {
  target: number;
  startDate: string;
  endDate: string;
}