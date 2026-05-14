import { Vibration, Platform, Alert } from 'react-native';

// Pattern de vibration pour les nouvelles factures à approuver
// Android: [pause, vibrate, pause, vibrate, ...]
// iOS: vibration simple (ne supporte pas les patterns personnalisés)
const APPROVAL_VIBRATION_PATTERN = Platform.OS === 'android'
  ? [0, 500, 200, 500, 200, 800] // 3 vibrations croissantes
  : [0, 500]; // iOS: vibration simple

// Intervalle de rappel (1 minute = 60000 ms)
const REMINDER_INTERVAL = 60000;

// Pour suivre les factures/dépenses déjà notifiées (éviter les doublons)
let notifiedInvoiceIds = new Set<string>();
let notifiedExpenseIds = new Set<string>();

// Indique si c'est le premier chargement (on ne notifie pas)
let isInitialized = false;
let isExpenseInitialized = false;

// Timer de rappel
let reminderTimer: ReturnType<typeof setInterval> | null = null;

// Compteur de factures/dépenses en attente pour le rappel
let currentPendingCount = 0;
let currentPendingExpenseCount = 0;

/**
 * Déclenche une vibration de notification pour nouvelles factures
 */
const vibrateForNewInvoice = () => {
  try {
    Vibration.vibrate(APPROVAL_VIBRATION_PATTERN);
  } catch (e) {
    console.warn('Vibration not available:', e);
  }
};

/**
 * Vérifie les nouvelles factures et notifie l'utilisateur
 * @param currentDocuments - Liste actuelle des documents en attente
 * @returns Le nombre de nouvelles factures détectées
 */
const checkForNewInvoices = (currentDocuments: Array<{ id: string; reference?: string; supplier?: string }>): number => {
  const currentIds = new Set(currentDocuments.map(d => d.id));

  // Premier chargement : enregistrer les IDs existants sans notifier
  if (!isInitialized) {
    currentDocuments.forEach(d => notifiedInvoiceIds.add(d.id));
    currentPendingCount = currentDocuments.length;
    isInitialized = true;
    return 0;
  }
  
  // Trouver les nouvelles factures (présentes maintenant mais pas encore notifiées)
  const newInvoices = currentDocuments.filter(d => !notifiedInvoiceIds.has(d.id));
  
  if (newInvoices.length > 0) {
    // Vibrer pour alerter
    vibrateForNewInvoice();

    // Afficher une alerte avec les détails
    const message = newInvoices.length === 1
      ? `Nouvelle facture à approuver :\n${newInvoices[0].reference || 'N/A'} - ${newInvoices[0].supplier || ''}`
      : `${newInvoices.length} nouvelles factures à approuver !`;

    Alert.alert(
      '🔔 Approbation requise',
      message,
      [{ text: 'OK', style: 'default' }],
      { cancelable: true }
    );

    // Marquer comme notifiées
    newInvoices.forEach(d => notifiedInvoiceIds.add(d.id));
  }

  // Nettoyer les IDs qui ne sont plus dans la liste (déjà approuvés/rejetés)
  notifiedInvoiceIds.forEach(id => {
    if (!currentIds.has(id)) {
      notifiedInvoiceIds.delete(id);
    }
  });

  // Mettre à jour le compteur pour le rappel
  currentPendingCount = currentDocuments.length;

  return newInvoices.length;
};

/**
 * Vérifie les nouvelles dépenses en attente et notifie l'utilisateur
 * @param currentExpenses - Liste actuelle des dépenses en attente d'approbation
 * @returns Le nombre de nouvelles dépenses détectées
 */
const checkForNewExpenses = (currentExpenses: Array<{ id: string; reference?: string; description?: string }>): number => {
  const currentIds = new Set(currentExpenses.map(d => d.id));

  // Premier chargement : enregistrer les IDs existants sans notifier
  if (!isExpenseInitialized) {
    currentExpenses.forEach(d => notifiedExpenseIds.add(d.id));
    currentPendingExpenseCount = currentExpenses.length;
    isExpenseInitialized = true;
    return 0;
  }

  // Trouver les nouvelles dépenses (présentes maintenant mais pas encore notifiées)
  const newExpenses = currentExpenses.filter(d => !notifiedExpenseIds.has(d.id));

  if (newExpenses.length > 0) {
    // Vibrer pour alerter
    vibrateForNewInvoice();

    // Afficher une alerte avec les détails
    const message = newExpenses.length === 1
      ? `Nouvelle dépense à approuver :\n${newExpenses[0].reference || 'N/A'} - ${newExpenses[0].description || ''}`
      : `${newExpenses.length} nouvelles dépenses à approuver !`;

    Alert.alert(
      '🔔 Approbation requise',
      message,
      [{ text: 'OK', style: 'default' }],
      { cancelable: true }
    );

    // Marquer comme notifiées
    newExpenses.forEach(d => notifiedExpenseIds.add(d.id));
  }

  // Nettoyer les IDs qui ne sont plus dans la liste
  notifiedExpenseIds.forEach(id => {
    if (!currentIds.has(id)) {
      notifiedExpenseIds.delete(id);
    }
  });

  // Mettre à jour le compteur pour le rappel
  currentPendingExpenseCount = currentExpenses.length;

  return newExpenses.length;
};

/**
 * Démarre le rappel périodique (vibration toutes les 1 minute)
 * tant qu'il y a des factures en attente d'approbation
 */
const startReminder = () => {
  stopReminder(); // Arrêter le précédent s'il existe

  reminderTimer = setInterval(() => {
    const totalPending = currentPendingCount + currentPendingExpenseCount;
    if (totalPending > 0) {
      // Vibration de rappel (plus courte que la notification initiale)
      const reminderPattern = Platform.OS === 'android'
        ? [0, 300, 150, 300] // 2 vibrations courtes
        : [0, 300];

      try {
        Vibration.vibrate(reminderPattern);
      } catch (e) {
        console.warn('Vibration reminder failed:', e);
      }

      console.log(`⏰ Rappel: ${currentPendingCount} facture(s) et ${currentPendingExpenseCount} dépense(s) en attente d'approbation`);
    }
  }, REMINDER_INTERVAL);
};

/**
 * Arrête le rappel périodique
 */
const stopReminder = () => {
  if (reminderTimer) {
    clearInterval(reminderTimer);
    reminderTimer = null;
  }
};

/**
 * Réinitialise le service (à appeler au logout)
 */
const reset = () => {
  stopReminder();
  notifiedInvoiceIds.clear();
  notifiedExpenseIds.clear();
  currentPendingCount = 0;
  currentPendingExpenseCount = 0;
  isInitialized = false;
  isExpenseInitialized = false;
};

/**
 * Met à jour le compteur de factures en attente
 */
const updatePendingCount = (count: number) => {
  currentPendingCount = count;
};

export default {
  checkForNewInvoices,
  checkForNewExpenses,
  vibrateForNewInvoice,
  startReminder,
  stopReminder,
  reset,
  updatePendingCount,
};
