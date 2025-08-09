// Database Model Interfaces
export interface User {
  id: number;
  email: string;
  phone?: string;
  first_name: string;
  last_name: string;
  password_hash?: string;
  status: 'active' | 'inactive' | 'suspended';
  email_verified_at?: Date;
  phone_verified_at?: Date;
  preferences?: any;
  created_at: Date;
  updated_at: Date;
}

export interface Kiosk {
  id: number;
  name: string;
  description?: string;
  location: string;
  latitude?: number;
  longitude?: number;
  status: 'active' | 'inactive' | 'maintenance';
  total_umbrellas: number;
  available_umbrellas: number;
  operating_hours?: any;
  contact_info?: any;
  created_at: Date;
  updated_at: Date;
}

export interface Umbrella {
  id: number;
  serial_number: string;
  kiosk_id: number;
  status: 'available' | 'rented' | 'maintenance' | 'lost' | 'damaged';
  model?: string;
  color?: string;
  description?: string;
  purchase_date?: Date;
  last_maintenance_date?: Date;
  rental_count: number;
  specifications?: any;
  created_at: Date;
  updated_at: Date;
}

export interface Rental {
  id: number;
  customer_name: string;
  umbrella_id: number;
  kiosk_id: number;
  rental_start: Date;
  expected_return: Date;
  actual_return?: Date;
  status: 'active' | 'returned' | 'overdue' | 'cancelled';
  total_amount: number;
  hourly_rate: number;
  duration_hours: number;
  payment_method: string;
  amount_paid: number;
  return_condition?: string;
  notes?: string;
  rental_terms?: any;
  created_at: Date;
  updated_at: Date;
}

export interface Payment {
  id: number;
  rental_id: number;
  customer_name: string;
  payment_method: string;
  transaction_id: string;
  amount: number;
  status: 'pending' | 'completed' | 'failed' | 'refunded' | 'cancelled';
  currency: string;
  payment_details?: any;
  processed_at?: Date;
  failure_reason?: string;
  gateway_response?: any;
  created_at: Date;
  updated_at: Date;
}

// Request Body Interfaces
export interface CreateRentalRequest {
  customer_name: string;
  kiosk_id: number;
  duration_hours: number;
  payment_method: 'credit_card' | 'debit_card' | 'cash' | 'mobile_payment' | 'upi';
  amount: number;
}

export interface ReturnRentalRequest {
  return_condition?: 'good' | 'damaged' | 'lost';
  notes?: string;
}

export interface UpdateUmbrellaStatusRequest {
  status: 'available' | 'maintenance' | 'damaged' | 'lost';
  notes?: string;
}

export interface CreateKioskRequest {
  name: string;
  description?: string;
  location: string;
  latitude?: number;
  longitude?: number;
  status?: 'active' | 'inactive' | 'maintenance';
  operating_hours?: any;
  contact_info?: any;
}

export interface CreateUmbrellaRequest {
  serial_number: string;
  kiosk_id: number;
  model?: string;
  color?: string;
  description?: string;
  status?: 'available' | 'maintenance' | 'damaged' | 'lost';
  specifications?: any;
}

// Query Parameter Interfaces
export interface PaginationQuery {
  page?: number;
  limit?: number;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

export interface KioskQuery extends PaginationQuery {
  status?: 'active' | 'inactive' | 'maintenance';
}

export interface UmbrellaQuery extends PaginationQuery {
  status?: 'available' | 'rented' | 'maintenance' | 'damaged' | 'lost';
  kiosk_id?: number;
  model?: string;
}

export interface RentalQuery extends PaginationQuery {
  status?: 'active' | 'returned' | 'overdue' | 'cancelled';
  kiosk_id?: number;
}

export interface PaymentQuery extends PaginationQuery {
  status?: 'pending' | 'completed' | 'failed' | 'refunded' | 'cancelled';
  payment_method?: string;
}

export interface NearbyKioskQuery {
  latitude: number;
  longitude: number;
  radius?: number;
}

// API Response Interfaces
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  timestamp: string;
  errorCode?: string | null;
  details?: any;
  meta?: any;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: {
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  };
}

// Extended interfaces with related data
export interface RentalWithDetails extends Rental {
  umbrella_serial: string;
  kiosk_name: string;
}

export interface UmbrellaWithKiosk extends Umbrella {
  kiosk_name: string;
  kiosk_location: string;
}

export interface PaymentWithDetails extends Payment {
  umbrella_id: number;
  kiosk_name: string;
}

export interface KioskWithUmbrellas extends Kiosk {
  umbrellas: Umbrella[];
  summary: {
    total_umbrellas: number;
    available: number;
    rented: number;
    maintenance: number;
  };
}

// Statistics Interfaces
export interface UmbrellaStats {
  total_umbrellas: number;
  available: number;
  rented: number;
  maintenance: number;
  damaged: number;
  lost: number;
  avg_rental_count: number;
  max_rental_count: number;
}

export interface KioskStats {
  kiosk: Kiosk;
  umbrella_stats: UmbrellaStats;
  today_stats: {
    today_rentals: number;
    today_revenue: number;
  };
  active_rentals: number;
}

export interface PaymentStats {
  total_payments: number;
  total_amount: number;
  avg_amount: number;
  completed_amount: number;
  failed_amount: number;
  upi_count: number;
  credit_card_count: number;
  debit_card_count: number;
  cash_count: number;
  mobile_payment_count: number;
} 