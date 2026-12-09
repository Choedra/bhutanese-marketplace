export type CreateListingData = {
  listingTitle: string;
  listingCategory: string;
  suburb: string;
  state: string;
  postcode: string;
  coverageSuburb?: string | null;
  description: string;
  serviceType: string;
  dietaryOptions: string[];
  availability: string;
  pricingType: "PAID" | "FREE";
  rateAmount: number | null;
};

export type CreateListingResponse = {
  id: string;
  listingTitle: string;
  listingCategory: string;
  suburb: string;
  state: string;
  postcode: string;
  coverageSuburb?: string | null;
  description: string;
  serviceType: string;
  dietaryOptions: string[];
  availability: string;
  pricingType: string;
  rateAmount: number | null;
};

export type ListingImage = {
  imageId: string;
  imageUrl: string;
  sortOrder: number;
};

export type Listing = {
  id: string;
  listingTitle: string;
  listingCategory: string;
  suburb: string;
  state: string;
  postcode: string;
  coverageSuburb?: string | null;
  serviceType: string;
  availability: string;
  pricingType: "PAID" | "FREE";
  rateAmount: number | null;
  currencyCode: string;
  views: number;
  status: string;
  images: ListingImage[];
  totalReviewer: number;
  averageRating: number;
  averageRatingStar: number;
  createdAt: string;
  updatedAt: string;
};

export type ListingSearchResult = {
  id: string;
  listingTitle: string;
  listingCategory: string;
  suburb: string;
  state: string;
  serviceType: string;
  availability: string;
  pricingType: "PAID" | "FREE";
  rateAmount: number | null;
  currencyCode: string;
  views: number;
  images: ListingImage[];
  totalReviewer: number;
  averageRating: number;
  averageRatingStar: number;
  listerName: string;
};

export type SearchListingsParams = {
  category?: string;
  /** State code, e.g. "VIC". */
  state?: string;
  q?: string;
  sort?: ListingSort;
  page?: number;
  size?: number;
};

/** Search order. Newest is the default and is left out of the URL. */
export type ListingSort = "newest" | "price_low" | "price_high" | "popular";

export const LISTING_SORTS: Array<{ value: ListingSort; label: string }> = [
  { value: "newest", label: "Newest" },
  { value: "price_low", label: "Price: low to high" },
  { value: "price_high", label: "Price: high to low" },
  { value: "popular", label: "Most viewed" },
];

export function isListingSort(value: string | null | undefined): value is ListingSort {
  return LISTING_SORTS.some((option) => option.value === value);
}

export type ListingsResponse = {
  listings: ListingSearchResult[];
  currentPage: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
};

export type ListingVouch = {
  profileImageUrl?: string | null;
  vouchId: string;
  voucherUserId: string;
  voucherName: string;
  vouchedAt: string;
};

export type ListingLister = {
  userId: string;
  profileImageUrl?: string | null;
  name: string;
  email: string | null;
  emailLink: string | null;
  phoneNumber: string | null;
  whatsappLink: string | null;
  activeVouches: number;
  vouches: ListingVouch[];
};

export type ListingReview = {
  reviewId?: string;
  reviewerUserId?: string;
  reviewer?: string;
  submittedAt?: string;
  profileImageUrl?: string | null;
  id?: string;
  rating?: number;
  comment?: string;
  reviewerName?: string;
  createdAt?: string;
};

export type ListingDetails = {
  id: string;
  listingTitle: string;
  listingCategory: string;
  suburb: string;
  state: string;
  postcode: string;
  coverageSuburb?: string | null;
  description: string;
  serviceType: string;
  dietaryOptions: string[];
  availability: string;
  pricingType: "PAID" | "FREE";
  rateAmount: number | null;
  currencyCode: string;
  views: number;
  images: ListingImage[];
  totalReviewer: number;
  averageRating: number;
  averageRatingStar: number;
  lister: ListingLister;
  reviews: ListingReview[];
  createdAt: string;
};

export type MyListingsResponse = Omit<ListingsResponse, "listings"> & {
  listings: Listing[];
};
