export type Role = {
  id: string;
  name: 'super_admin' | 'campus_admin' | 'tenant_admin' | 'security_staff';
  description: string | null;
  permissions: Record<string, boolean>;
  created_at: string;
};

export type Campus = {
  id: string;
  name: string;
  address: string | null;
  active: boolean;
  created_at: string;
};

export type Building = {
  id: string;
  campus_id: string;
  name: string;
  floors: number;
  main_contact: string | null;
  active: boolean;
  created_at: string;
};

export type Tenant = {
  id: string;
  building_id: string;
  company_name: string;
  floor_number: string | null;
  office_number: string | null;
  contact_person: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  active: boolean;
  created_at: string;
};

export type User = {
  id: string;
  role_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  assigned_campus_ids: string[] | null;
  assigned_building_ids: string[] | null;
  tenant_id: string | null;
  active: boolean;
  created_at: string;
};

export type Visitor = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string;
  from_company: string | null;
  photo_url: string | null;
  qr_code: string | null;
  visit_date: string;
  visit_time: string | null;
  campus_id: string;
  building_id: string;
  tenant_id: string;
  host_employee_name: string;
  host_contact_number: string | null;
  purpose: string | null;
  is_pre_registered: boolean;
  pre_registered_by: string | null;
  invitation_sent: boolean;
  is_blacklisted: boolean;
  blacklist_reason: string | null;
  created_at: string;
};

export type VisitorLog = {
  id: string;
  visitor_id: string;
  campus_id: string;
  building_id: string;
  tenant_id: string;
  check_in_time: string;
  check_out_time: string | null;
  checked_in_by: string;
  checked_out_by: string | null;
  digital_pass_url: string | null;
  pass_printed: boolean;
  pass_validity: string;
  status: 'checked_in' | 'checked_out' | 'overdue';
  created_at: string;
};

export type Blacklist = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  reason: string;
  flagged_by: string;
  created_at: string;
};