export interface EbayItem {
  id: number;
  title: string;
  price: string;
  storeName: string;
  sales: string;
  isSponsored: boolean;
  imageUrl: string;
  itemUrl: string;
}

export interface SearchResponse {
  totalResults: number;
  items: EbayItem[];
}
