export type ListingStatus = 'En attente' | 'Réservé' | 'Collecté';
export type Role = 'foyer' | 'collecteur';

// Utilisateur tel qu'il est envoyé au navigateur (sans mot de passe)
export interface PublicUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: Role;
}

// Ce que l'API renvoie au navigateur
export interface ListingDTO {
  id: number;
  materialKey: string;
  material: string;
  quantity: number;
  qty: string;
  district: string;
  address: string;
  gain: number;
  slot: string;
  owner: string;
  phone: string;
  status: ListingStatus;
  lat: number;
  lng: number;
  createdAt: string;
  isMine: boolean;      // je suis le propriétaire
  bookedByMe: boolean;  // je suis le collecteur qui a réservé
}

// Ce que le formulaire envoie (le propriétaire = l'utilisateur connecté)
export interface NewListingInput {
  materialKey: string;
  quantity: number;
  district: string;
  address: string;
  day: string;
  time: string;
}

export const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
export const TIME_SLOTS = ['09:00 - 11:00', '14:00 - 16:00', '16:00 - 18:00', '17:00 - 19:00'];