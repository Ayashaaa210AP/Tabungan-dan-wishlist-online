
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
  pinned?: boolean;
}

export interface SavingsGoal {
  target: number;
  startDate: string;
  endDate: string;
}