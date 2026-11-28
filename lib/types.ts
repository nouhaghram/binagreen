export type ListingStatus = 'En attente' | 'Réservé' | 'Collecté';

// Ce que l'API renvoie au navigateur
export interface ListingDTO {
  id: number;
  materialKey: string;
  material: string;   // libellé : 'Plastique'
  quantity: number;
  qty: string;        // '5 kg'
  district: string;
  address: string;
  gain: number;
  slot: string;       // 'Mar, 17:00 - 19:00'
  owner: string;
  phone: string;
  status: ListingStatus;
  lat: number;
  lng: number;
  createdAt: string;
}

// Ce que le formulaire envoie à l'API
export interface NewListingInput {
  materialKey: string;
  quantity: number;
  district: string;
  address: string;
  day: string;
  time: string;
  ownerName: string;
  ownerPhone: string;
}

export const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
export const TIME_SLOTS = ['09:00 - 11:00', '14:00 - 16:00', '16:00 - 18:00', '17:00 - 19:00'];