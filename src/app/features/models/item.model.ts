export type ItemType = 'lost' | 'found';
export type ItemStatus = 'open' | 'returned';

export const ITEM_TYPES: ItemType[] = ['lost', 'found'];
export const ITEM_STATUSES: ItemStatus[] = ['open', 'returned'];
export const ITEM_CATEGORIES: string[] = [
  'Electronics',
  'Bags',
  'Clothing',
  'Keys',
  'Wallets & cards',
  'Stationery',
  'Jewellery & Accessories',
  'ID cards',
  'Other',
];

export interface Item {
  _id: string;
  type: ItemType;
  category: string;
  itemName: string;
  colour: string;
  brand?: string | null;
  location?: string | null;
  dateFound: string;
  notes?: string | null;
  status: ItemStatus;
  // The _id of the user who reported it (missing on items made before login existed)
  owner?: string | null;
  // Set by an admin. The API fills in the user's name with populate().
  returnedTo?: { _id: string; name: string } | null; // the original owner
  returnedBy?: { _id: string; name: string } | null; // the admin who handed it back
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateItemDto {
  type: ItemType;
  category: string;
  itemName: string;
  colour: string;
  brand?: string | null;
  location?: string | null;
  dateFound: string;
  notes?: string | null;
  status: ItemStatus;
}

// returnedToEmail is only sent by an admin when returning an item to its owner
export type UpdateItemDto = Partial<CreateItemDto> & { returnedToEmail?: string };
