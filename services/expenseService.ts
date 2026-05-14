import api from './api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ExpenseRecord, ExpenseApprovalEntry, ApprovalNotification, PaymentMethod } from '../types';

export interface CreateExpensePayload {
  description: string;
  amount: number;
  category: string;
  date: string;
  paymentMethod: PaymentMethod;
}

export interface UpdateExpensePayload extends Partial<CreateExpensePayload> {}

// Type interne pour les règles workflow mappées
interface WorkflowRule {
  id: string;
  role: string;
  approverName: string;
  approverId: string;
  threshold: number;
  level: number;
  isActive: boolean;
}

const expenseService = {
  /**
   * Liste toutes les dépenses
   */
  async getExpenses(): Promise<ExpenseRecord[]> {
    const resp = await api.get('/expenses');
    const data = resp.data?.data || [];
    return data.map((item: any) => ({
      id: item.id,
      description: item.description || '',
      amount: Number(item.amount) || 0,
      category: item.category || '',
      date: item.date || '',
      paymentMethod: item.paymentMethod || 'cash',
      status: item.status || 'DRAFT',
      currentApprovalLevel: item.currentApprovalLevel || 0,
      reference: item.reference || '',
      createdBy: item.createdBy || '',
      tenantId: item.tenantId || '',
      currency: item.currency || 'USD',
    }));
  },

  /**
   * Crée une nouvelle dépense
   */
  async createExpense(payload: CreateExpensePayload): Promise<ExpenseRecord> {
    const resp = await api.post('/expenses', payload);
    return resp.data?.data;
  },

  /**
   * Met à jour une dépense existante
   */
  async updateExpense(id: string, payload: UpdateExpensePayload): Promise<ExpenseRecord> {
    const resp = await api.put(`/expenses/${id}`, payload);
    return resp.data?.data;
  },

  /**
   * Supprime une dépense
   */
  async deleteExpense(id: string): Promise<void> {
    await api.delete(`/expenses/${id}`);
  },

  /**
   * Récupère les règles workflow pour les dépenses
   */
  async getExpenseWorkflowRules(): Promise<WorkflowRule[]> {
    const resp = await api.get('/workflow/rules');
    const rules = resp.data?.data || [];
    // Filtrer les règles EXPENSE actives et les mapper comme la version web
    return rules
      .filter((rule: any) => rule.entity_type === 'EXPENSE' && rule.is_active !== false)
      .map((rule: any) => ({
        id: rule.id,
        role: rule.approvers?.[0]?.role || 'Manager',
        approverName: rule.approvers?.[0]?.name || '',
        approverId: rule.approvers?.[0]?.userId || '',
        threshold: rule.condition?.threshold || 0,
        level: rule.priority || 1,
        isActive: rule.is_active !== false,
      }));
  },

  /**
   * Soumet une dépense pour approbation (logique identique à la version web)
   * 1. Récupère les règles workflow
   * 2. Filtre les règles qui matchent le montant
   * 3. Si aucune règle → auto-validation (VALIDATED)
   * 4. Sinon → PENDING_APPROVAL + notification assignée à l'approbateur niveau 1
   */
  async submitForApproval(id: string): Promise<ExpenseRecord> {
    // Récupérer l'utilisateur connecté
    const userStr = await AsyncStorage.getItem('@lumina_user');
    const currentUser = userStr ? JSON.parse(userStr) : null;

    // Récupérer la dépense à jour
    const expenseResp = await api.get(`/expenses/${id}`);
    const expense = expenseResp.data?.data;
    if (!expense) throw new Error('Dépense introuvable');

    const amount = Number(expense.amount) || 0;

    // Récupérer les règles workflow pour les dépenses
    const expenseRules = await this.getExpenseWorkflowRules();

    // Filtrer les règles dont le threshold ≤ montant, triées par niveau
    const matchingRules = expenseRules
      .filter(r => amount >= (r.threshold || 0))
      .sort((a, b) => (a.level || 1) - (b.level || 1));

    if (matchingRules.length === 0) {
      // Aucune règle ne matche → auto-validation
      const resp = await api.put(`/expenses/${id}`, { status: 'VALIDATED' });
      return resp.data?.data;
    }

    // Étape 1 : Mettre à jour le statut en PENDING_APPROVAL
    const updateResp = await api.put(`/expenses/${id}`, {
      status: 'PENDING_APPROVAL',
      current_approval_level: 0,
    });
    const updatedExpense = updateResp.data?.data;

    // Étape 2 : Créer la notification pour l'approbateur de niveau 1
    const firstRule = matchingRules[0];
    const formattedAmount = amount.toLocaleString();
    const currency = expense.currency || 'USD';

    await api.post('/notifications', {
      expenseId: id,
      expenseReference: expense.reference || '',
      entityType: 'EXPENSE',
      amount: amount,
      currency: currency,
      submittedBy: currentUser?.name || expense.createdBy || '',
      submittedAt: new Date().toISOString(),
      message: `Expense approval required (Level 1): ${expense.description || ''} - ${formattedAmount} ${currency}`,
      assignedToUserId: firstRule.approverId,
      assignedToRole: firstRule.role,
      workflowRuleId: firstRule.id,
    });

    return updatedExpense;
  },

  /**
   * Approuve une dépense au niveau courant
   */
  async approveExpense(id: string, comment?: string): Promise<{ expense: ExpenseRecord; message: string }> {
    const userStr = await AsyncStorage.getItem('@lumina_user');
    const user = userStr ? JSON.parse(userStr) : null;
    const userId = user?.id || '';
    
    const resp = await api.post(`/workflow/expenses/${id}/approve`, { 
      userId, 
      comment: comment || '' 
    });
    return {
      expense: resp.data?.data,
      message: resp.data?.message || '',
    };
  },

  /**
   * Rejette une dépense
   */
  async rejectExpense(id: string, comment: string): Promise<ExpenseRecord> {
    const userStr = await AsyncStorage.getItem('@lumina_user');
    const user = userStr ? JSON.parse(userStr) : null;
    const userId = user?.id || '';
    
    const resp = await api.post(`/workflow/expenses/${id}/reject`, { 
      userId, 
      comment 
    });
    return resp.data?.data;
  },

  /**
   * Récupère l'historique d'approbation d'une dépense
   */
  async getApprovalHistory(id: string): Promise<ExpenseApprovalEntry[]> {
    const url = `/workflow/history/expense/${id}`;
    console.log('[getApprovalHistory] GET', url, 'expenseId:', id);
    const resp = await api.get(url);
    console.log('[getApprovalHistory] Response status:', resp.status, 'data:', JSON.stringify(resp.data).substring(0, 200));
    const raw = resp.data?.data || resp.data || [];
    if (!Array.isArray(raw)) {
      console.warn('[getApprovalHistory] Response data is not an array:', typeof raw);
      return [];
    }
    const mapped: ExpenseApprovalEntry[] = raw.map((item: any) => ({
      id: item.id,
      level: item.level ?? 0,
      approvedBy: item.approvedBy || '',
      approvedById: item.approvedById || '',
      userName: item.userName || '',
      userEmail: item.userEmail || '',
      userRole: item.userRole || '',
      approvedAt: item.approvedAt || '',
      ruleId: item.ruleId || '',
      entityType: item.entityType || 'EXPENSE',
      isRejection: !!item.isRejection || (item.approvedBy && String(item.approvedBy).startsWith('REJECTED:')),
      rejectionComment: item.rejectionComment || null,
      action: (item.isRejection || (item.approvedBy && String(item.approvedBy).startsWith('REJECTED:'))) ? 'REJECTED' : 'APPROVED',
      comment: (item.isRejection || (item.approvedBy && String(item.approvedBy).startsWith('REJECTED:')))
        ? (item.rejectionComment || null)
        : null,
      createdAt: item.approvedAt || '',
    }));
    // Tri par niveau ASC puis par date ASC
    mapped.sort((a, b) => {
      if (a.level !== b.level) return a.level - b.level;
      return new Date(a.approvedAt).getTime() - new Date(b.approvedAt).getTime();
    });
    return mapped;
  },

  /**
   * Récupère les notifications d'approbation
   */
  async getApprovalNotifications(): Promise<ApprovalNotification[]> {
    const resp = await api.get('/notifications');
    const raw = resp.data?.data || [];
    return raw.map((n: any) => ({
      id: n.id,
      type: n.type || '',
      message: n.message || '',
      expenseId: n.expenseId || n.expense_id || null,
      expenseReference: n.expenseReference || n.expense_reference || null,
      entityType: n.entityType || n.entity_type || null,
      invoiceId: n.invoiceId || n.invoice_id || null,
      invoiceNumber: n.invoiceNumber || n.invoice_number || null,
      assignedToUserId: n.assignedToUserId || n.assigned_to_user_id || null,
      createdAt: n.createdAt || n.created_at || '',
    }));
  },

  /**
   * Supprime une notification (tolérant aux 404)
   */
  async deleteNotification(notificationId: string): Promise<void> {
    try {
      await api.delete(`/notifications/${notificationId}`);
    } catch (e: any) {
      if (e?.response?.status !== 404) {
        throw e;
      }
      console.log('Notification déjà supprimée (404 ignoré)');
    }
  },
};

export default expenseService;
