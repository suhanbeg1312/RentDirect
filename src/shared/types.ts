export type UserRole = 'student' | 'owner' | 'admin';

export type CostConfidence = 'confirmed' | 'estimated' | 'not_provided';

export type ListingStatus =
  | 'pending_review'
  | 'approved'
  | 'changes_requested'
  | 'rejected';

export type RoomType =
  | 'Single Occupancy'
  | 'Twin Sharing'
  | 'Triple Sharing'
  | 'Studio Room';

export type GenderPreference = 'Co-ed' | 'Boys' | 'Girls';

export type FoodAvailability =
  | 'Included (3 Meals)'
  | 'Optional Meal Plan'
  | 'Shared Kitchen Only'
  | 'Not Included';

export interface CostLineItem {
  amount: number | null;
  confidence: CostConfidence;
  note?: string;
}

export interface PanoramaScene {
  id: string;
  title: string;
  imageUrl: string;
  isSampleDemo?: boolean;
}

export interface NearbyFacility {
  id: string;
  name: string;
  category: 'grocery' | 'hospital' | 'transit' | 'pharmacy';
  latitude: number;
  longitude: number;
  isSampleDemo: boolean;
}

export interface CollegeCampus {
  id: string;
  name: string;
  shortName: string;
  city: string;
  locality: string;
  latitude: number;
  longitude: number;
}

export interface PropertyFlag {
  code: string;
  severity: 'high' | 'medium' | 'low';
  title: string;
  detail: string;
}

export interface PropertyListing {
  propertyId: string;
  ownerId: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
  propertyName: string;
  description: string;
  city: string;
  locality: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  monthlyRent: CostLineItem;
  securityDeposit: CostLineItem;
  electricityCharges: CostLineItem;
  maintenanceCharges: CostLineItem;
  foodCharges: CostLineItem;
  internetCharges: CostLineItem;
  foodAvailability: FoodAvailability;
  roomType: RoomType;
  genderPreference: GenderPreference;
  amenities: string[];
  rules: string[];
  propertyImages: string[];
  panoramaImages: PanoramaScene[];
  listingStatus: ListingStatus;
  reviewNote?: string;
  informationCompleteness: number;
  flags: PropertyFlag[];
  isSampleDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicPropertyListing extends PropertyListing {
  contactAccess: 'full' | 'masked';
}

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  phoneNumber: string;
  college?: string;
  isDemoAccount?: boolean;
  createdAt: string;
}

export interface ConditionChecklist {
  wallsAndPaint: string;
  electricalAndLights: string;
  plumbingAndBath: string;
  furnitureAndLocks: string;
}

export interface MoveInPhoto {
  id: string;
  name: string;
  dataUrl: string;
}

export interface MoveInRecord {
  recordId: string;
  studentId: string;
  studentName: string;
  propertyId: string;
  propertyName: string;
  roomDetails: string;
  moveInDate: string;
  agreedRent: number;
  agreedDeposit: number;
  additionalCharges: string;
  conditionChecklist: ConditionChecklist;
  conditionNotes: string;
  photographs: MoveInPhoto[];
  consentShareWithParent: boolean;
  consentShareWithOwner: boolean;
  shareToken: string;
  timestamp: string;
}

export interface ReviewFeedback {
  id: string;
  propertyId: string;
  authorName: string;
  rating: number;
  comment: string;
  stayDuration: string;
  isSampleDemo: boolean;
  createdAt: string;
}

export interface ComparisonWeights {
  budget: number;
  distance: number;
  amenities: number;
  completeness: number;
}

export interface RentalCostInputs {
  monthlyRent: number;
  food: number;
  electricity: number;
  maintenance: number;
  internet: number;
  transport: number;
  otherExpenses: number;
  securityDeposit: number;
  oneTimeMovingCosts: number;
}

export interface RentalCostBreakdown {
  monthlyRecurring: number;
  oneTimeUpfront: number;
  firstMonthBudget: number;
  annualRecurring: number;
}

export interface PlatformActivityItem {
  id: string;
  action: string;
  actor: string;
  target: string;
  timestamp: string;
}
