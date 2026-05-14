import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { User, UserRole, AppScreen, ApprovalDocument, DocumentType, DocumentStatus, ExpenseRecord, ExpenseStatus, ApprovalNotification } from './types';
import SplashScreen from './components/SplashScreen';
import LoginScreen from './components/LoginScreen';
import ChangePasswordScreen from './components/ChangePasswordScreen';
import Dashboard from './components/Dashboard';
import ApprovalDetail from './components/ApprovalDetail';
import InvoiceHistory from './components/InvoiceHistory';
import HistoryScreen from './components/HistoryScreen';
import SettingsScreen from './components/SettingsScreen';
import ExpensesList from './components/ExpensesList';
import ExpenseFormNative from './components/ExpenseFormNative';
import ExpenseDetail from './components/ExpenseDetail';
import api from './services/api';
import authService from './services/authService';
import notificationService from './services/notificationService';
import expenseService from './services/expenseService';
import { colors } from './styles';

const App: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<AppScreen>('SPLASH');
  const [user, setUser] = useState<User | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [selectedHistoryDocId, setSelectedHistoryDocId] = useState<string | null>(null);
  const [selectedHistoryExpenseId, setSelectedHistoryExpenseId] = useState<string | null>(null);
  const [documents, setDocuments] = useState<ApprovalDocument[]>([]);
  const [historyDocuments, setHistoryDocuments] = useState<ApprovalDocument[]>([]);
  const [loadingDocuments, setLoadingDocuments] = useState(false);
  const [documentsError, setDocumentsError] = useState<string | null>(null);

  // Expenses state
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [loadingExpenses, setLoadingExpenses] = useState(false);
  const [selectedExpenseId, setSelectedExpenseId] = useState<string | null>(null);
  const [editExpense, setEditExpense] = useState<ExpenseRecord | null>(null);

  // Approval notifications state (determines who can approve what)
  const [approvalNotifications, setApprovalNotifications] = useState<ApprovalNotification[]>([]);

  // Track which screens should auto-refresh (pause when in detail/form views)
  const autoRefreshScreens = ['DASHBOARD', 'EXPENSES_LIST', 'HISTORY'];
  const shouldAutoRefresh = autoRefreshScreens.includes(currentScreen);

  useEffect(() => {
    if (currentScreen === 'SPLASH') {
      const timer = setTimeout(() => {
        setCurrentScreen('LOGIN');
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [currentScreen]);

  useEffect(() => {
    if (!user) return;
    loadInvoices();
    loadExpenses();
    loadNotifications();

    // Rafraîchissement automatique toutes les 5 secondes
    const interval = setInterval(() => {
      if (shouldAutoRefresh) {
        loadInvoices();
        loadExpenses();
        loadNotifications();
      }
    }, 5000);

    // Démarrer le rappel par vibration toutes les 1 minute
    notificationService.startReminder();

    return () => {
      clearInterval(interval);
      notificationService.stopReminder();
    };
  }, [user, shouldAutoRefresh]);

  const loadInvoices = async () => {
    try {
      setLoadingDocuments(true);
      setDocumentsError(null);
      const resp = await api.get('/invoices');
      const allDocs = (resp.data?.data || []) as ApprovalDocument[];
      const mapped = allDocs.map((doc) => ({
        ...doc,
        type: 'Invoice',
        amount: doc.total,
        currency: 'USD',
        requestor: doc.createdBy,
        supplier: doc.partnerName,
        description: '',
      }));
      const pending = mapped.filter(d => d.status === DocumentStatus.PENDING);
      setDocuments(pending);
      const history = mapped.filter(d => d.status !== DocumentStatus.PENDING);
      setHistoryDocuments(history);

      // Vérifier les nouvelles factures et notifier
      // (le service gère automatiquement le premier chargement sans alerter)
      notificationService.checkForNewInvoices(pending);
    } catch (e) {
      console.error('Failed to load invoices', e);
      setDocumentsError('Failed to load invoices');
    } finally {
      setLoadingDocuments(false);
    }
  };

  const loadExpenses = async () => {
    try {
      setLoadingExpenses(true);
      const data = await expenseService.getExpenses();
      setExpenses(data);
    } catch (e) {
      console.error('Failed to load expenses', e);
    } finally {
      setLoadingExpenses(false);
    }
  };

  const loadNotifications = async () => {
    try {
      const notifications = await expenseService.getApprovalNotifications();
      setApprovalNotifications(notifications);

      // Notifier uniquement pour les dépenses assignées à l'utilisateur connecté
      const myExpenseNotifications = notifications.filter(
        n => n.entityType === 'EXPENSE' && n.expenseId && n.assignedToUserId === user?.id
      );
      // Trouver les dépenses correspondantes
      const myPendingExpenses = expenses.filter(e =>
        myExpenseNotifications.some(n => n.expenseId === e.id)
      );
      notificationService.checkForNewExpenses(myPendingExpenses);
    } catch (e) {
      console.error('Failed to load notifications', e);
    }
  };

  const handleLogin = (loggedUser: User) => {
    setUser(loggedUser);
    // Si le backend exige un changement de mot de passe, afficher l'écran dédié
    if (loggedUser.requirePasswordChange) {
      setCurrentScreen('CHANGE_PASSWORD');
    } else {
      setCurrentScreen('DASHBOARD');
      loadInvoices();
      loadExpenses();
    }
  };

  const handlePasswordChanged = () => {
    // Après changement réussi, marquer le flag à false et aller au dashboard
    if (user) {
      setUser({ ...user, requirePasswordChange: false });
    }
    setCurrentScreen('DASHBOARD');
    loadInvoices();
    loadExpenses();
  };

  const handleLogout = async () => {
    await authService.logout();
    notificationService.reset();
    setUser(null);
    setExpenses([]);
    setApprovalNotifications([]);
    setCurrentScreen('LOGIN');
  };

  const handleOpenDoc = (id: string) => {
    setSelectedDocId(id);
    setCurrentScreen('APPROVAL_DETAIL');
  };
  
  const handleOpenHistoryDoc = (id: string) => {
    setSelectedHistoryDocId(id);
    setCurrentScreen('HISTORY_DETAIL');
  };

  const handleOpenHistoryExpense = (id: string) => {
    setSelectedHistoryExpenseId(id);
    setCurrentScreen('EXPENSE_HISTORY_DETAIL');
  };

  const handleUpdateDocStatus = async (id: string, status: DocumentStatus, extraData?: any) => {
    try {
      const resp = await api.get(`/invoices/${id}`);
      const updatedDoc = resp.data?.data;
      if (updatedDoc) {
        const mapped = {
          ...updatedDoc,
          type: 'Invoice',
          amount: updatedDoc.total,
          currency: 'USD',
          requestor: updatedDoc.createdBy,
          supplier: updatedDoc.partnerName,
          description: '',
        };
        
        if (mapped.status === DocumentStatus.PENDING) {
          setDocuments(prev => prev.map(doc => doc.id === id ? mapped : doc));
        } else {
          setDocuments(prev => prev.filter(doc => doc.id !== id));
          setHistoryDocuments(prev => [mapped, ...prev]);
        }
      }
    } catch (e) {
      console.error('Failed to reload document', e);
      setDocuments(prev => prev.map(doc => {
        if (doc.id !== id) return doc;
        return { ...doc, status, ...extraData };
      }));
    }
    setCurrentScreen('DASHBOARD');
  };

  // --- Expense handlers ---
  const handleOpenExpense = (id: string) => {
    setSelectedExpenseId(id);
    setCurrentScreen('EXPENSE_DETAIL');
  };

  const handleCreateExpense = () => {
    setEditExpense(null);
    setCurrentScreen('EXPENSE_FORM');
  };

  const handleExpenseCreated = () => {
    loadExpenses();
    setCurrentScreen('EXPENSES_LIST');
  };

  const handleExpenseUpdated = (updatedExpense?: ExpenseRecord) => {
    if (updatedExpense) {
      // Mise à jour locale immédiate
      setExpenses(prev => prev.map(e => e.id === updatedExpense.id ? updatedExpense : e));
    } else {
      loadExpenses();
    }
  };

  const handleExpenseDeleted = () => {
    loadExpenses();
    setCurrentScreen('EXPENSES_LIST');
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'SPLASH':
        return <SplashScreen />;
      case 'LOGIN':
        return <LoginScreen onLogin={handleLogin} />;
      case 'CHANGE_PASSWORD':
        return user ? (
          <ChangePasswordScreen
            user={user}
            onPasswordChanged={handlePasswordChanged}
            onLogout={handleLogout}
          />
        ) : <LoginScreen onLogin={handleLogin} />;
      case 'DASHBOARD':
        if (!user) return <LoginScreen onLogin={handleLogin} />;
        // Filtrer les dépenses pour lesquelles une notification est assignée à l'utilisateur
        const myExpenseIds = new Set(
          approvalNotifications
            .filter(n => n.entityType === 'EXPENSE' && n.expenseId && n.assignedToUserId === user.id)
            .map(n => n.expenseId)
        );
        const pendingExpenses = expenses.filter(e =>
          e.status === ExpenseStatus.PENDING_APPROVAL && myExpenseIds.has(e.id)
        );
        return (
          <Dashboard 
            user={user} 
            documents={documents}
            pendingExpenses={pendingExpenses}
            onOpenDoc={handleOpenDoc}
            onOpenExpense={handleOpenExpense}
            onAction={(screen) => setCurrentScreen(screen)}
          />
        );
      case 'APPROVAL_DETAIL':
        const doc = documents.find(d => d.id === selectedDocId);
        return doc ? (
          <ApprovalDetail 
            document={doc} 
            onBack={() => setCurrentScreen('DASHBOARD')} 
            onAction={async (status, extraData) => await handleUpdateDocStatus(doc.id, status, extraData)}
          />
        ) : null;
      case 'HISTORY':
        // Dépenses avec historique (non-DRAFT = validées, rejetées, en attente)
        const historyExpenses = expenses.filter(e => 
          e.status === ExpenseStatus.VALIDATED || e.status === ExpenseStatus.REJECTED
        );
        return (
          <HistoryScreen 
            user={user!} 
            documents={historyDocuments}
            expenseHistory={historyExpenses}
            onOpenDoc={handleOpenHistoryDoc}
            onOpenExpense={handleOpenHistoryExpense}
            onAction={(screen) => setCurrentScreen(screen)}
          />
        );
      case 'HISTORY_DETAIL':
        const historyDoc = historyDocuments.find(d => d.id === selectedHistoryDocId);
        return historyDoc ? (
          <InvoiceHistory 
            document={historyDoc} 
            onBack={() => setCurrentScreen('HISTORY')} 
          />
        ) : null;
      case 'EXPENSE_HISTORY_DETAIL':
        const historyExpense = expenses.find(e => e.id === selectedHistoryExpenseId);
        return historyExpense ? (
          <ExpenseDetail
            expense={historyExpense}
            user={user}
            approvalNotifications={approvalNotifications}
            onBack={() => setCurrentScreen('HISTORY')}
            onUpdated={handleExpenseUpdated}
            onDeleted={handleExpenseDeleted}
          />
        ) : null;
      case 'SETTINGS':
        return (
          <SettingsScreen 
            user={user!} 
            onAction={(screen) => setCurrentScreen(screen)}
            onLogout={handleLogout}
          />
        );
      case 'EXPENSES_LIST':
        return (
          <ExpensesList
            expenses={expenses}
            loading={loadingExpenses}
            onRefresh={loadExpenses}
            onOpenExpense={handleOpenExpense}
            onCreateExpense={handleCreateExpense}
            onAction={(screen) => setCurrentScreen(screen)}
          />
        );
      case 'EXPENSE_FORM':
        return (
          <ExpenseFormNative
            onBack={() => setCurrentScreen('EXPENSES_LIST')}
            onCreated={handleExpenseCreated}
            editExpense={editExpense}
          />
        );
      case 'EXPENSE_DETAIL':
        const expense = expenses.find(e => e.id === selectedExpenseId);
        return expense ? (
          <ExpenseDetail
            expense={expense}
            user={user}
            approvalNotifications={approvalNotifications}
            onBack={() => setCurrentScreen('EXPENSES_LIST')}
            onUpdated={handleExpenseUpdated}
            onDeleted={handleExpenseDeleted}
          />
        ) : null;
      default:
        return <SplashScreen />;
    }
  };

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />
      <View style={styles.container}>
        {renderScreen()}
      </View>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
});

export default App;
