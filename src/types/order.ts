/**
 * @fileoverview TUNCAR.TN Order & Guarantee Type Definitions
 * 
 * Defines order lifecycle, 14-day guarantee system, timeline tracking,
 * and superadmin management types.
 * 
 * @module types/order
 * @version 2.0.0
 */

import type { UUID, Language, Currency } from './vehicle';
import type { PartListing, ShippingOption } from './parts';

// ============================================================================
// Order Lifecycle
// ============================================================================

/** Order status in the lifecycle */
export type OrderStatus = 
  | 'pending-payment'
  | 'payment-confirmed'
  | 'seller-preparing'
  | 'shipped'
  | 'in-transit'
  | 'out-for-delivery'
  | 'delivered'
  | 'guarantee-period'
  | 'guarantee-claimed'
  | 'guarantee-resolved'
  | 'completed'
  | 'cancelled'
  | 'refunded';

/** Order entity */
export interface Order {
  readonly orderId: UUID;
  buyerId: UUID;
  sellerId: UUID;
  items: OrderItem[];
  status: OrderStatus;
  statusHistory: StatusHistoryEntry[];
  shippingAddress: Address;
  billingAddress: Address;
  selectedShipping: ShippingOption;
  subtotal: number;
  shippingCost: number;
  platformFee: number;
  grandTotal: number;
  currency: Currency;
  /** 14-day guarantee expiry timestamp */
  guaranteeExpiry: string | null;
  /** Whether guarantee has been activated */
  guaranteeActivated: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Individual item in an order */
export interface OrderItem {
  readonly orderItemId: UUID;
  listingId: UUID;
  oemPartNumber: string;
  partName: Record<Language, string>;
  condition: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

/** Status history entry for timeline */
export interface StatusHistoryEntry {
  status: OrderStatus;
  timestamp: string;
  note: string;
  actor: 'system' | 'buyer' | 'seller' | 'admin';
}

/** Address structure */
export interface Address {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

// ============================================================================
// 14-Day Guarantee System
// ============================================================================

/** Guarantee claim status */
export type GuaranteeClaimStatus = 
  | 'not-claimed'
  | 'video-uploaded'
  | 'under-review'
  | 'oem-verified'
  | 'accepted'
  | 'rejected'
  | 'refund-issued';

/** Guarantee claim entity */
export interface GuaranteeClaim {
  readonly claimId: UUID;
  orderId: UUID;
  buyerId: UUID;
  sellerId: UUID;
  status: GuaranteeClaimStatus;

  /** Unboxing video uploaded by buyer */
  unboxingVideoUrl: string | null;
  videoUploadedAt: string | null;

  /** Questionnaire responses */
  questionnaire: GuaranteeQuestionnaire;

  /** OEM verification result */
  oemVerification: OEMVerification | null;

  /** Admin review notes */
  adminNotes: string | null;

  /** Refund amount if accepted */
  refundAmount: number | null;

  /** Timeline of claim events */
  claimTimeline: ClaimTimelineEntry[];

  createdAt: string;
  resolvedAt: string | null;
}

/** Guarantee questionnaire responses */
export interface GuaranteeQuestionnaire {
  /** Was the package damaged upon arrival? */
  packageDamaged: boolean;
  packageDamageDescription?: string;

  /** Did the seller include personal/sensitive information in the package? */
  hasPersonalInfo: boolean;
  personalInfoDetails?: string;

  /** Does the part match the ordered OEM reference? */
  oemMatch: boolean;
  oemMismatchDetails?: string;

  /** Is the part condition as described? */
  conditionMatch: boolean;
  conditionMismatchDetails?: string;

  /** Additional comments */
  additionalComments?: string;
}

/** OEM verification result */
export interface OEMVerification {
  verifiedBy: 'system' | 'admin';
  verifiedAt: string;
  isCorrectOEM: boolean;
  notes: string;
  /** 24-hour confirmation window expiry */
  confirmationDeadline: string;
  /** Whether buyer confirmed within 24h */
  buyerConfirmed: boolean | null;
  buyerConfirmedAt: string | null;
}

/** Single entry in the guarantee claim timeline */
export interface ClaimTimelineEntry {
  event: string;
  timestamp: string;
  description: string;
  actor: 'buyer' | 'seller' | 'system' | 'admin';
}

// ============================================================================
// Timeline Display Types
// ============================================================================

/** Visual timeline step for UI rendering */
export interface TimelineStep {
  id: string;
  status: OrderStatus;
  label: Record<Language, string>;
  description: Record<Language, string>;
  icon: string;
  isCompleted: boolean;
  isCurrent: boolean;
  timestamp: string | null;
  estimatedCompletion: string | null;
}

/** Order timeline for buyer/seller dashboard */
export interface OrderTimeline {
  orderId: UUID;
  steps: TimelineStep[];
  currentStepIndex: number;
  overallProgress: number; // 0-100
  estimatedDelivery: string | null;
}

// ============================================================================
// SuperAdmin Dashboard Types
// ============================================================================

/** Platform-wide statistics */
export interface PlatformStats {
  totalUsers: number;
  activeBuyers: number;
  activeSellers: number;
  totalListings: number;
  activeListings: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  guaranteeClaims: number;
  pendingGuaranteeClaims: number;
  averageOrderValue: number;
  platformRevenue: number;
  currency: Currency;
}

/** Employee/Admin user */
export interface Employee {
  readonly employeeId: UUID;
  name: string;
  email: string;
  role: 'superadmin' | 'admin' | 'moderator' | 'support';
  department: string;
  isOnline: boolean;
  lastActive: string;
  permissions: EmployeePermission[];
  assignedTickets: number;
  resolvedTickets: number;
}

/** Employee permission flags */
export type EmployeePermission = 
  | 'users.manage'
  | 'listings.moderate'
  | 'orders.view'
  | 'orders.manage'
  | 'guarantee.review'
  | 'guarantee.resolve'
  | 'payments.view'
  | 'payments.refund'
  | 'reports.view'
  | 'settings.manage'
  | 'employees.manage';

/** System alert for admin dashboard */
export interface SystemAlert {
  readonly alertId: UUID;
  severity: 'critical' | 'warning' | 'info';
  category: 'order' | 'guarantee' | 'listing' | 'user' | 'payment' | 'system';
  title: string;
  description: string;
  entityId: UUID;
  entityType: string;
  isResolved: boolean;
  createdAt: string;
  resolvedAt: string | null;
  resolvedBy: UUID | null;
}

/** Shipping tracking entry */
export interface ShippingTracking {
  readonly trackingId: UUID;
  orderId: UUID;
  carrier: string;
  trackingNumber: string;
  status: 'pending' | 'picked-up' | 'in-transit' | 'at-hub' | 'out-for-delivery' | 'delivered' | 'exception';
  events: TrackingEvent[];
  estimatedDelivery: string;
}

export interface TrackingEvent {
  timestamp: string;
  location: string;
  status: string;
  description: string;
}

/** Client/Buyer profile for admin view */
export interface ClientProfile {
  readonly clientId: UUID;
  name: string;
  email: string;
  phone: string;
  registrationDate: string;
  totalOrders: number;
  totalSpent: number;
  activeGuarantees: number;
  isVerified: boolean;
  riskLevel: 'low' | 'medium' | 'high';
}
