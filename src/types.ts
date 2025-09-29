export type SupplierHotel = {
  hotelId: string;
  name: string;
  price: number;
  city: string;
  commissionPct: number;
  supplier?: string;
};

export type HotelResponse = {
  name: string;
  price: number;
  supplier: string;
  commissionPct: number;
};