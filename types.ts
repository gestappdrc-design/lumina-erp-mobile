
export enum UserRole {
  MANAGER = 'MANAGER',
  EMPLOYEE = 'EMPLOYEE',
  AGENT = 'AGENT'
}

export type User = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  companyName?: string;
  roleLabel?: string;
  requirePasswordChange?: boolean;
};

/** Mapping lisible des rôles backend */
export const ROLE_LABELS: Record<string, string> = {
  MANAGER: 'Manager',
  EMPLOYEE: 'Employé',
  AGENT: 'Agent',
  AGENTS: 'Agent',
  ADMIN: 'Administrateur',
  SALES_MANAGER: 'Sales Manager',
  FINANCE_MANAGER: 'Finance Manager',
  HR_MANAGER: 'RH Manager',
  CEO: 'Directeur Général',
  CFO: 'Directeur Financier',
  ACCOUNTANT: 'Comptable',
  PURCHASING: 'Responsable Achats',
};

export enum DocumentType {
  INVOICE = 'Invoice',
  PURCHASE_ORDER = 'Purchase Order',
  CASH_REQUEST = 'Cash Request'
}

export enum DocumentStatus {
  DRAFT = 'DRAFT',
  PENDING = 'PENDING_APPROVAL',
  VALIDATED = 'VALIDATED',
  PAID = 'PAID',
  CANCELLED = 'CANCELLED',
  REJECTED = 'REJECTED',
}

export enum ExpenseStatus {
  DRAFT = 'DRAFT',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  VALIDATED = 'VALIDATED',
  REJECTED = 'REJECTED',
}

export type PaymentMethod = 'cash' | 'bank_transfer' | 'mobile_money' | 'card' | 'check' | 'other';

export const EXPENSE_CATEGORIES = [
  'Transport', 'Repas', 'Hébergement', 'Fournitures', 'Communication',
  'Carburant', 'Entretien', 'Formation', 'Marketing', 'Autres',
] as const;

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Espèces' },
  { value: 'bank_transfer', label: 'Virement bancaire' },
  { value: 'mobile_money', label: 'Mobile Money' },
  { value: 'card', label: 'Carte bancaire' },
  { value: 'check', label: 'Chèque' },
  { value: 'other', label: 'Autre' },
];

export interface ApprovalDocument {
  id: string;
  reference: string;
  date: string;
  partnerName: string;
  total: number;
  status: DocumentStatus;
  createdBy: string;
  // Champs optionnels pour compatibilité UI
  type?: string;
  amount?: number;
  currency?: string;
  requestor?: string;
  supplier?: string;
  description?: string;
  dueDate?: string;
  items?: Array<{
    description: string;
    quantity: number;
    price: number;
  }>;
  currentApprovalLevel?: number;
  approvalHistory?: Array<{
    level: number;
    approvedBy: string;
    approvedById: string;
    approvedAt: string;
    isRejection: boolean;
    rejectionComment: string | null;
  }>;
}

export interface ExpenseRecord {
  id: string;
  description: string;
  amount: number;
  category: string;
  date: string;
  paymentMethod: PaymentMethod;
  status: ExpenseStatus;
  currentApprovalLevel: number;
  reference: string;
  createdBy: string;
  tenantId?: string;
  receiptUrl?: string;
  currency?: string;
  approvalHistory?: ExpenseApprovalEntry[];
}

export interface ExpenseApprovalEntry {
  id: string;
  level: number;
  approvedBy: string;
  approvedById: string;
  userName: string;
  userEmail: string;
  userRole: string;
  approvedAt: string;
  ruleId?: string;
  entityType: 'EXPENSE';
  isRejection: boolean;
  rejectionComment: string | null;
  // Champs dérivés pour l'UI
  action: 'APPROVED' | 'REJECTED';
  comment: string | null;
  createdAt: string;
}

export interface ApprovalNotification {
  id: string;
  type: string;
  message: string;
  expenseId?: string | null;
  expenseReference?: string | null;
  entityType?: 'EXPENSE' | 'INVOICE' | 'ORDER' | null;
  invoiceId?: string | null;
  invoiceNumber?: string | null;
  assignedToUserId?: string | null;
  createdAt: string;
}

export type AppScreen = 
  | 'SPLASH' 
  | 'LOGIN' 
  | 'CHANGE_PASSWORD'
  | 'DASHBOARD' 
  | 'APPROVAL_DETAIL'
  | 'HISTORY_DETAIL'
  | 'EXPENSE_HISTORY_DETAIL'
  | 'RECORD_EXPENSE' 
  | 'CASH_REQUEST_FORM' 
  | 'HISTORY'
  | 'SETTINGS'
  | 'EXPENSES_LIST'
  | 'EXPENSE_DETAIL'
  | 'EXPENSE_FORM';
