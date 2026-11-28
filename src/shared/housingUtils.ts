import type {
  CollegeCampus,
  ComparisonWeights,
  CostLineItem,
  FoodAvailability,
  PropertyFlag,
  PropertyListing,
  RentalCostBreakdown,
  RentalCostInputs,
  RoomType,
} from './types.ts';

export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return 'Not provided';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function calculateDistanceKm(
  lat1: number | null,
  lon1: number | null,
  lat2: number | null,
  lon2: number | null,
): number | null {
  if (
    lat1 === null ||
    lon1 === null ||
    lat2 === null ||
    lon2 === null ||
    Number.isNaN(lat1) ||
    Number.isNaN(lon1) ||
    Number.isNaN(lat2) ||
    Number.isNaN(lon2)
  ) {
    return null;
  }
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function calculateRentalBudget(
  inputs: RentalCostInputs,
): RentalCostBreakdown {
  const safe = (v: number) => (Number.isFinite(v) && v >= 0 ? v : 0);
  const monthlyRecurring =
    safe(inputs.monthlyRent) +
    safe(inputs.food) +
    safe(inputs.electricity) +
    safe(inputs.maintenance) +
    safe(inputs.internet) +
    safe(inputs.transport) +
    safe(inputs.otherExpenses);

  const oneTimeUpfront =
    safe(inputs.securityDeposit) + safe(inputs.oneTimeMovingCosts);

  const firstMonthBudget = monthlyRecurring + oneTimeUpfront;
  const annualRecurring = monthlyRecurring * 12;

  return {
    monthlyRecurring,
    oneTimeUpfront,
    firstMonthBudget,
    annualRecurring,
  };
}

export function estimatePropertyMonthlyTotal(listing: PropertyListing): {
  total: number | null;
  hasMissingItems: boolean;
  missingCount: number;
} {
  const items: CostLineItem[] = [
    listing.monthlyRent,
    listing.electricityCharges,
    listing.maintenanceCharges,
    listing.foodCharges,
    listing.internetCharges,
  ];
  let total = 0;
  let missingCount = 0;
  for (const item of items) {
    if (item.confidence === 'not_provided' || item.amount === null) {
      missingCount += 1;
    } else {
      total += item.amount;
    }
  }
  if (listing.monthlyRent.amount === null) {
    return { total: null, hasMissingItems: true, missingCount };
  }
  return {
    total,
    hasMissingItems: missingCount > 0,
    missingCount,
  };
}

export interface StructuredCostLine {
  label: string;
  item: CostLineItem;
}

export interface StructuredCostSummary {
  monthlyRecurringItems: StructuredCostLine[];
  oneTimeItems: { label: string; amount: number | null; note: string }[];
  refundableDeposit: CostLineItem;
  unknownOrUnconfirmedItems: { label: string; reason: string }[];
  estimatedMonthlyCost: number | null;
  estimatedFirstMonthCost: number | null;
  hasEstimatedValues: boolean;
  hasUnknownCharges: boolean;
}

export function computeStructuredCostSummary(
  listing: PropertyListing,
): StructuredCostSummary {
  const candidates: StructuredCostLine[] = [
    { label: 'Monthly Base Rent', item: listing.monthlyRent },
    { label: 'Food / Meal Plan', item: listing.foodCharges },
    { label: 'Electricity Charges', item: listing.electricityCharges },
    { label: 'Maintenance Charges', item: listing.maintenanceCharges },
    { label: 'Internet / Wi-Fi', item: listing.internetCharges },
  ];

  const monthlyRecurringItems: StructuredCostLine[] = [];
  const unknownOrUnconfirmedItems: { label: string; reason: string }[] = [];
  let hasEstimatedValues = false;
  let monthlySum = 0;

  for (const entry of candidates) {
    if (entry.item.confidence === 'not_provided' || entry.item.amount === null) {
      unknownOrUnconfirmedItems.push({
        label: entry.label,
        reason:
          entry.item.note ||
          'Not provided by owner — confirm exact charge before paying deposit.',
      });
    } else {
      monthlyRecurringItems.push(entry);
      monthlySum += entry.item.amount;
      if (entry.item.confidence === 'estimated') {
        hasEstimatedValues = true;
      }
    }
  }

  if (
    listing.securityDeposit.confidence === 'not_provided' ||
    listing.securityDeposit.amount === null
  ) {
    unknownOrUnconfirmedItems.push({
      label: 'Refundable Security Deposit',
      reason:
        listing.securityDeposit.note ||
        'Security deposit amount not disclosed.',
    });
  } else if (listing.securityDeposit.confidence === 'estimated') {
    hasEstimatedValues = true;
  }

  const oneTimeItems = [
    {
      label: 'One-Time Moving / Documentation Fee',
      amount: null as number | null,
      note: 'Not charged by RentDirect; confirm any society onboarding fee with owner.',
    },
  ];

  const estimatedMonthlyCost =
    listing.monthlyRent.amount !== null &&
    listing.monthlyRent.confidence !== 'not_provided'
      ? monthlySum
      : null;

  const estimatedFirstMonthCost =
    estimatedMonthlyCost !== null &&
    listing.securityDeposit.amount !== null &&
    listing.securityDeposit.confidence !== 'not_provided'
      ? estimatedMonthlyCost + listing.securityDeposit.amount
      : null;

  return {
    monthlyRecurringItems,
    oneTimeItems,
    refundableDeposit: listing.securityDeposit,
    unknownOrUnconfirmedItems,
    estimatedMonthlyCost,
    estimatedFirstMonthCost,
    hasEstimatedValues,
    hasUnknownCharges: unknownOrUnconfirmedItems.length > 0,
  };
}

export interface CompletenessCheckItem {
  category: string;
  label: string;
  weight: number;
  passed: boolean;
  detail: string;
}

export interface CompletenessReport {
  score: number;
  checks: CompletenessCheckItem[];
  missingItems: CompletenessCheckItem[];
}

export function computeCompletenessDetails(
  listing: Partial<PropertyListing>,
): CompletenessReport {
  const isMaskedContact =
    'contactAccess' in listing &&
    (listing as { contactAccess?: string }).contactAccess === 'masked';
  const hasValidPhone = isMaskedContact
    ? Boolean(listing.ownerPhone && listing.ownerPhone !== 'Sign in to view')
    : Boolean(
        listing.ownerPhone &&
          listing.ownerPhone.replace(/\D/g, '').length >= 10,
      );
  const hasValidEmail = isMaskedContact
    ? Boolean(
        listing.ownerEmail &&
          listing.ownerEmail !== 'Sign in to view' &&
          listing.ownerEmail.includes('@'),
      )
    : Boolean(listing.ownerEmail && listing.ownerEmail.includes('@'));

  const checks: CompletenessCheckItem[] = [
    {
      category: 'Property images',
      label: 'Property photographs',
      weight: 15,
      passed: Boolean(listing.propertyImages && listing.propertyImages.length >= 1),
      detail:
        listing.propertyImages && listing.propertyImages.length >= 1
          ? `${listing.propertyImages.length} photo(s) uploaded`
          : 'No interior or exterior photographs attached',
    },
    {
      category: 'Rent information',
      label: 'Monthly rent & utility disclosures',
      weight: 20,
      passed: Boolean(
        listing.monthlyRent &&
          listing.monthlyRent.amount !== null &&
          listing.monthlyRent.confidence !== 'not_provided',
      ),
      detail:
        listing.monthlyRent &&
        listing.monthlyRent.amount !== null &&
        listing.monthlyRent.confidence !== 'not_provided'
          ? `Rent disclosed (${listing.monthlyRent.confidence})`
          : 'Monthly base rent is missing or unconfirmed',
    },
    {
      category: 'Deposit information',
      label: 'Refundable security deposit',
      weight: 15,
      passed: Boolean(
        listing.securityDeposit &&
          listing.securityDeposit.amount !== null &&
          listing.securityDeposit.confidence !== 'not_provided',
      ),
      detail:
        listing.securityDeposit &&
        listing.securityDeposit.amount !== null &&
        listing.securityDeposit.confidence !== 'not_provided'
          ? `Deposit disclosed (${listing.securityDeposit.confidence})`
          : 'Security deposit amount not provided',
    },
    {
      category: 'Address',
      label: 'Street address & map coordinates',
      weight: 15,
      passed: Boolean(
        listing.address &&
          listing.address.trim().length >= 10 &&
          listing.latitude !== null &&
          listing.longitude !== null &&
          listing.latitude !== undefined &&
          listing.longitude !== undefined,
      ),
      detail:
        listing.address &&
        listing.address.trim().length >= 10 &&
        listing.latitude !== null &&
        listing.longitude !== null
          ? 'Street address and GPS coordinates provided'
          : !listing.address || listing.address.trim().length < 10
            ? 'Full street address is missing or too brief'
            : 'Map coordinates (latitude/longitude) missing',
    },
    {
      category: 'Amenities',
      label: 'Available amenities (3+ listed)',
      weight: 12,
      passed: Boolean(listing.amenities && listing.amenities.length >= 3),
      detail:
        listing.amenities && listing.amenities.length >= 3
          ? `${listing.amenities.length} amenities listed`
          : 'Fewer than 3 amenities listed',
    },
    {
      category: 'Room details',
      label: 'Room type, description, food & rules',
      weight: 13,
      passed: Boolean(
        listing.roomType &&
          listing.description &&
          listing.description.trim().length >= 25 &&
          listing.foodAvailability &&
          listing.rules &&
          listing.rules.length >= 1,
      ),
      detail:
        listing.description &&
        listing.description.trim().length >= 25 &&
        listing.rules &&
        listing.rules.length >= 1
          ? `${listing.roomType}, meal policy, and house rules disclosed`
          : 'Room description or house rules incomplete',
    },
    {
      category: 'Owner contact details',
      label: 'Owner phone & email contact',
      weight: 10,
      passed: hasValidPhone && hasValidEmail,
      detail:
        hasValidPhone && hasValidEmail
          ? 'Phone number and email available (sign in to reveal)'
          : 'Valid 10-digit owner phone number or email missing',
    },
  ];

  const score = checks.reduce(
    (sum, item) => sum + (item.passed ? item.weight : 0),
    0,
  );
  const missingItems = checks.filter((c) => !c.passed);

  return {
    score: Math.min(100, score),
    checks,
    missingItems,
  };
}

export function computeCompletenessScore(
  listing: Partial<PropertyListing>,
): number {
  return computeCompletenessDetails(listing).score;
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '').slice(-10);
}

export function computePropertyFlags(
  listing: PropertyListing,
  allListings: PropertyListing[],
): PropertyFlag[] {
  const flags: PropertyFlag[] = [];

  if (!listing.propertyImages || listing.propertyImages.length === 0) {
    flags.push({
      code: 'MISSING_IMAGES',
      severity: 'high',
      title: 'Missing property images',
      detail: 'No interior or exterior photographs are attached to this listing.',
    });
  }

  const normalizedPhone = normalizePhone(listing.ownerPhone || '');
  if (normalizedPhone.length < 10) {
    flags.push({
      code: 'MISSING_CONTACT',
      severity: 'high',
      title: 'Missing or incomplete contact number',
      detail: 'Owner phone number is absent or shorter than 10 digits.',
    });
  } else {
    const samePhoneOthers = allListings.filter(
      (other) =>
        other.propertyId !== listing.propertyId &&
        normalizePhone(other.ownerPhone || '') === normalizedPhone &&
        other.ownerId !== listing.ownerId,
    );
    if (samePhoneOthers.length > 0) {
      flags.push({
        code: 'DUPLICATE_PHONE',
        severity: 'high',
        title: 'Duplicate phone number across owners',
        detail: `Phone matches ${samePhoneOthers.length} other listing(s) under a different owner account (${samePhoneOthers.map((o) => o.propertyName).join(', ')}).`,
      });
    }
  }

  if (
    listing.monthlyRent.amount === null ||
    listing.monthlyRent.amount <= 0 ||
    listing.monthlyRent.confidence === 'not_provided' ||
    listing.securityDeposit.amount === null ||
    listing.securityDeposit.confidence === 'not_provided'
  ) {
    flags.push({
      code: 'MISSING_RENT_OR_DEPOSIT',
      severity: 'medium',
      title: 'Incomplete rent or deposit disclosure',
      detail: 'Confirmed monthly rent or refundable security deposit amount is missing.',
    });
  }

  if (!listing.address || listing.address.trim().length < 10) {
    flags.push({
      code: 'MISSING_ADDRESS',
      severity: 'medium',
      title: 'Incomplete street address',
      detail: 'Full street address or landmark is missing or too brief for verification.',
    });
  }

  if (listing.propertyImages && listing.propertyImages.length > 0) {
    const sharedImgListings = allListings.filter(
      (other) =>
        other.propertyId !== listing.propertyId &&
        !other.isSampleDemo &&
        !listing.isSampleDemo &&
        other.propertyImages.some((img) => listing.propertyImages.includes(img)),
    );
    if (sharedImgListings.length > 0) {
      flags.push({
        code: 'DUPLICATE_IMAGE',
        severity: 'high',
        title: 'Duplicate image references',
        detail: `One or more uploaded image references also appear in: ${sharedImgListings.map((s) => s.propertyName).join(', ')}.`,
      });
    }
  }

  const completeness = computeCompletenessScore(listing);
  if (completeness < 65) {
    flags.push({
      code: 'INCOMPLETE_INFO',
      severity: 'medium',
      title: 'Incomplete property information',
      detail: `Listing completeness is ${completeness}%, below the 65% standard threshold.`,
    });
  }

  const peerRents = allListings
    .filter(
      (other) =>
        other.propertyId !== listing.propertyId &&
        other.monthlyRent.amount !== null &&
        other.monthlyRent.amount > 0,
    )
    .map((o) => o.monthlyRent.amount as number)
    .sort((a, b) => a - b);

  if (peerRents.length >= 3 && listing.monthlyRent.amount !== null) {
    const mid = Math.floor(peerRents.length / 2);
    const median =
      peerRents.length % 2 === 0
        ? (peerRents[mid - 1] + peerRents[mid]) / 2
        : peerRents[mid];
    if (listing.monthlyRent.amount < median * 0.45) {
      flags.push({
        code: 'RENT_OUTLIER_LOW',
        severity: 'high',
        title: 'Unusually low rent vs. sample baseline',
        detail: `Listed rent (${formatINR(listing.monthlyRent.amount)}) is more than 55% below the platform sample median (${formatINR(median)}).`,
      });
    } else if (listing.monthlyRent.amount > median * 2.2) {
      flags.push({
        code: 'RENT_OUTLIER_HIGH',
        severity: 'low',
        title: 'Unusually high rent vs. sample baseline',
        detail: `Listed rent (${formatINR(listing.monthlyRent.amount)}) is more than 2.2x the platform sample median (${formatINR(median)}).`,
      });
    }
  }

  return flags;
}

export interface ComparisonScoreResult {
  totalScore: number;
  budgetScore: number;
  distanceScore: number;
  amenitiesScore: number;
  completenessScore: number;
  hasMissingDataPenalty: boolean;
  estimatedMonthlyTotal: number | null;
}

export function computeComparisonScore(
  listing: PropertyListing,
  distanceKm: number | null,
  weights: ComparisonWeights,
  comparedListings: PropertyListing[],
): ComparisonScoreResult {
  const totalWeight =
    weights.budget + weights.distance + weights.amenities + weights.completeness || 100;

  const est = estimatePropertyMonthlyTotal(listing);
  let hasMissingDataPenalty = est.hasMissingItems;

  let budgetScore = 25;
  if (est.total !== null) {
    const totals = comparedListings
      .map((l) => estimatePropertyMonthlyTotal(l).total)
      .filter((t): t is number => t !== null);
    const minTotal = totals.length ? Math.min(...totals) : est.total;
    const maxTotal = totals.length ? Math.max(...totals) : est.total;
    if (maxTotal === minTotal) {
      budgetScore = 85;
    } else {
      budgetScore = Math.round(
        95 - ((est.total - minTotal) / (maxTotal - minTotal)) * 50,
      );
    }
    if (est.missingCount > 0) {
      budgetScore = Math.max(25, budgetScore - est.missingCount * 8);
    }
  }

  let distanceScore = 30;
  if (distanceKm !== null) {
    distanceScore = Math.max(20, Math.min(100, Math.round(100 - distanceKm * 12)));
  } else {
    hasMissingDataPenalty = true;
  }

  const amenityTarget = 8;
  const amenitiesScore = Math.min(
    100,
    Math.round((listing.amenities.length / amenityTarget) * 100),
  );

  const completenessScore = listing.informationCompleteness;

  const weighted =
    (budgetScore * weights.budget +
      distanceScore * weights.distance +
      amenitiesScore * weights.amenities +
      completenessScore * weights.completeness) /
    totalWeight;

  return {
    totalScore: Math.round(weighted),
    budgetScore,
    distanceScore,
    amenitiesScore,
    completenessScore,
    hasMissingDataPenalty,
    estimatedMonthlyTotal: est.total,
  };
}

export interface StudentMatchPreferences {
  monthlyBudget: number;
  collegeId: string;
  maxDistanceKm: number;
  foodPreference: FoodAvailability | 'any';
  roomType: RoomType | 'any';
  requiredAmenities: string[];
}

export interface StudentMatchResult {
  matchPercentage: number;
  budgetCompatibility: {
    score: number;
    maxScore: number;
    percentage: number;
    label: 'Within budget' | 'Near budget' | 'Over budget' | 'Rent missing';
    detail: string;
  };
  distanceCompatibility: {
    score: number;
    maxScore: number;
    percentage: number;
    distanceKm: number | null;
    label: 'Within max distance' | 'Slightly beyond limit' | 'Far / other city' | 'Coordinates missing';
    detail: string;
  };
  amenitiesCompatibility: {
    score: number;
    maxScore: number;
    percentage: number;
    matched: string[];
    missing: string[];
    detail: string;
  };
  roomAndFoodCompatibility: {
    score: number;
    maxScore: number;
    percentage: number;
    detail: string;
  };
  missingInformation: string[];
}

export function computeStudentMatch(
  listing: PropertyListing,
  prefs: StudentMatchPreferences,
  colleges: CollegeCampus[],
): StudentMatchResult {
  const missingInformation: string[] = [];
  const costSummary = computeStructuredCostSummary(listing);

  for (const unk of costSummary.unknownOrUnconfirmedItems) {
    missingInformation.push(`${unk.label} not provided`);
  }
  if (listing.latitude === null || listing.longitude === null) {
    missingInformation.push('GPS coordinates missing (distance cannot be verified)');
  }
  if (listing.propertyImages.length === 0) {
    missingInformation.push('Property images missing');
  }
  if (listing.panoramaImages.length === 0) {
    missingInformation.push('360° panorama tour not uploaded');
  }

  // 1. Budget Compatibility (35 points)
  const budgetMax = 35;
  let budgetScore = 8;
  let budgetLabel: StudentMatchResult['budgetCompatibility']['label'] = 'Rent missing';
  let budgetDetail = 'Base rent not provided by owner.';

  const evaluatedMonthly = costSummary.estimatedMonthlyCost;
  if (evaluatedMonthly !== null && prefs.monthlyBudget > 0) {
    const ratio = evaluatedMonthly / prefs.monthlyBudget;
    if (ratio <= 1) {
      budgetScore = budgetMax;
      budgetLabel = 'Within budget';
      budgetDetail = `Known monthly cost (${formatINR(evaluatedMonthly)}) fits within your ${formatINR(prefs.monthlyBudget)} budget.`;
    } else if (ratio <= 1.2) {
      budgetScore = Math.round(budgetMax * (1 - (ratio - 1) * 2.5));
      budgetLabel = 'Near budget';
      budgetDetail = `Known monthly cost (${formatINR(evaluatedMonthly)}) is ${Math.round((ratio - 1) * 100)}% above your ${formatINR(prefs.monthlyBudget)} budget.`;
    } else {
      budgetScore = Math.max(0, Math.round(budgetMax * 0.25 - (ratio - 1.2) * 15));
      budgetLabel = 'Over budget';
      budgetDetail = `Known monthly cost (${formatINR(evaluatedMonthly)}) exceeds your ${formatINR(prefs.monthlyBudget)} budget.`;
    }
    if (costSummary.hasUnknownCharges) {
      budgetScore = Math.max(0, budgetScore - 3);
      budgetDetail += ' Unconfirmed utility/meal charges could increase the real monthly total.';
    }
  }

  // 2. Distance Compatibility (25 points)
  const distMax = 25;
  const targetCollege = colleges.find((c) => c.id === prefs.collegeId);
  const distKm = targetCollege
    ? calculateDistanceKm(
        listing.latitude,
        listing.longitude,
        targetCollege.latitude,
        targetCollege.longitude,
      )
    : null;

  let distScore = 6;
  let distLabel: StudentMatchResult['distanceCompatibility']['label'] = 'Coordinates missing';
  let distDetail = 'Listing coordinates are missing, so campus distance cannot be verified.';

  if (distKm !== null) {
    if (distKm <= prefs.maxDistanceKm) {
      distScore = distMax;
      distLabel = 'Within max distance';
      distDetail = `${distKm} km straight-line to ${targetCollege?.shortName || 'campus'} (within your ${prefs.maxDistanceKm} km limit).`;
    } else if (distKm <= prefs.maxDistanceKm * 1.75 && distKm <= 15) {
      const overRatio = (distKm - prefs.maxDistanceKm) / Math.max(1, prefs.maxDistanceKm);
      distScore = Math.max(8, Math.round(distMax * (1 - overRatio * 0.8)));
      distLabel = 'Slightly beyond limit';
      distDetail = `${distKm} km from campus — slightly above your ${prefs.maxDistanceKm} km limit.`;
    } else {
      distScore = 0;
      distLabel = 'Far / other city';
      distDetail = `${distKm} km away (${listing.city}) — outside your preferred campus radius.`;
    }
  }

  // 3. Amenities Compatibility (20 points)
  const amenMax = 20;
  let matchedAmenities: string[] = [];
  let missingAmenities: string[] = [];
  let amenScore = 0;
  let amenDetail = '';

  if (prefs.requiredAmenities.length > 0) {
    matchedAmenities = prefs.requiredAmenities.filter((a) =>
      listing.amenities.includes(a),
    );
    missingAmenities = prefs.requiredAmenities.filter(
      (a) => !listing.amenities.includes(a),
    );
    amenScore = Math.round(
      (matchedAmenities.length / prefs.requiredAmenities.length) * amenMax,
    );
    amenDetail = `${matchedAmenities.length} of ${prefs.requiredAmenities.length} required amenities matched.`;
  } else {
    matchedAmenities = listing.amenities.slice(0, 6);
    amenScore = Math.min(amenMax, Math.round((listing.amenities.length / 6) * amenMax));
    amenDetail = `No specific amenities required; listing offers ${listing.amenities.length} amenities.`;
  }

  // 4. Room Type & Food Preference Fit (20 points: 10 + 10)
  const prefMax = 20;
  let roomPts = 10;
  if (prefs.roomType !== 'any' && listing.roomType !== prefs.roomType) {
    roomPts = 2;
  }
  let foodPts = 10;
  if (
    prefs.foodPreference !== 'any' &&
    listing.foodAvailability !== prefs.foodPreference
  ) {
    foodPts =
      listing.foodAvailability === 'Optional Meal Plan' ? 6 : 2;
  }
  const prefScore = roomPts + foodPts;
  const prefDetail = `Room: ${listing.roomType} · Food: ${listing.foodAvailability}`;

  const matchPercentage = Math.max(
    0,
    Math.min(100, budgetScore + distScore + amenScore + prefScore),
  );

  return {
    matchPercentage,
    budgetCompatibility: {
      score: budgetScore,
      maxScore: budgetMax,
      percentage: Math.round((budgetScore / budgetMax) * 100),
      label: budgetLabel,
      detail: budgetDetail,
    },
    distanceCompatibility: {
      score: distScore,
      maxScore: distMax,
      percentage: Math.round((distScore / distMax) * 100),
      distanceKm: distKm,
      label: distLabel,
      detail: distDetail,
    },
    amenitiesCompatibility: {
      score: amenScore,
      maxScore: amenMax,
      percentage: Math.round((amenScore / amenMax) * 100),
      matched: matchedAmenities,
      missing: missingAmenities,
      detail: amenDetail,
    },
    roomAndFoodCompatibility: {
      score: prefScore,
      maxScore: prefMax,
      percentage: Math.round((prefScore / prefMax) * 100),
      detail: prefDetail,
    },
    missingInformation,
  };
}
