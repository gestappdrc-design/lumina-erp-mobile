import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  FlatList,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { User, UserRole, ApprovalDocument, ExpenseRecord, ExpenseStatus, AppScreen } from '../types';
import { colors, spacing, borderRadius, fontSize, commonStyles } from '../styles';

type HistoryTab = 'invoices' | 'expenses';

interface HistoryScreenProps {
  user: User;
  documents: ApprovalDocument[];
  expenseHistory?: ExpenseRecord[];
  onOpenDoc: (id: string) => void;
  onOpenExpense?: (id: string) => void;
  onAction: (screen: AppScreen) => void;
}

// ── Helper : parse date string robustly ─────────────────────────────
const parseDate = (dateStr: string | undefined | null): Date | null => {
  if (!dateStr) return null;
  const isoMatch = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
  const frMatch = dateStr.match(/^(\d{2})[/\-](\d{2})[/\-](\d{4})/);
  if (frMatch) return new Date(Number(frMatch[3]), Number(frMatch[2]) - 1, Number(frMatch[1]));
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? null : d;
};

const formatDateLabel = (d: Date) =>
  `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

type DatePreset = 'all' | 'today' | 'week' | 'month' | '3months' | '6months';
const getPresetRange = (preset: DatePreset): { from: Date | null; to: Date | null } => {
  if (preset === 'all') return { from: null, to: null };
  const now = new Date();
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  let from: Date;
  switch (preset) {
    case 'today':
      from = new Date(now.getFullYear(), now.getMonth(), now.getDate()); break;
    case 'week':
      from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7); break;
    case 'month':
      from = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate()); break;
    case '3months':
      from = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate()); break;
    case '6months':
      from = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate()); break;
    default:
      return { from: null, to: null };
  }
  return { from, to };
};

const HistoryScreen: React.FC<HistoryScreenProps> = ({ user, documents, expenseHistory = [], onOpenDoc, onOpenExpense, onAction }) => {
  // Les utilisateurs avec le profil "Agents" n'ont pas accès aux factures
  const isAgent = (
    user.role === UserRole.AGENT ||
    (user.role as string)?.toUpperCase() === 'AGENT' ||
    (user.role as string)?.toUpperCase() === 'AGENTS' ||
    (user.roleLabel || '').toLowerCase().includes('agent')
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<HistoryTab>(isAgent ? 'expenses' : 'invoices');

  // ── Date filter state ─────────────────────────────────────────
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [dateFrom, setDateFrom] = useState<Date | null>(null);
  const [dateTo, setDateTo] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerField, setDatePickerField] = useState<'from' | 'to'>('from');
  const [tempDateInput, setTempDateInput] = useState('');
  const [showDateFilters, setShowDateFilters] = useState(false);

  const applyPreset = (preset: DatePreset) => {
    setDatePreset(preset);
    const { from, to } = getPresetRange(preset);
    setDateFrom(from);
    setDateTo(to);
  };

  const openDateInput = (field: 'from' | 'to') => {
    setDatePickerField(field);
    const current = field === 'from' ? dateFrom : dateTo;
    setTempDateInput(current ? formatDateLabel(current) : '');
    setShowDatePicker(true);
  };

  const confirmDateInput = () => {
    const parts = tempDateInput.trim().match(/^(\d{1,2})[/\-](\d{1,2})[/\-](\d{4})$/);
    if (parts) {
      const d = new Date(Number(parts[3]), Number(parts[2]) - 1, Number(parts[1]));
      if (!isNaN(d.getTime())) {
        if (datePickerField === 'from') {
          setDateFrom(d);
        } else {
          setDateTo(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59));
        }
        setDatePreset('all');
      }
    }
    setShowDatePicker(false);
  };

  const clearDateFilters = () => {
    setDatePreset('all');
    setDateFrom(null);
    setDateTo(null);
  };

  const hasDateFilter = !!(dateFrom || dateTo);

  // ── Filtered lists with useMemo ───────────────────────────────
  const filteredDocs = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return documents.filter(doc => {
      // Text search
      if (query) {
        const matchesText =
          (doc.reference || '').toLowerCase().includes(query) ||
          (doc.partnerName || '').toLowerCase().includes(query);
        if (!matchesText) return false;
      }
      // Date range
      const docDate = parseDate(doc.date);
      if (docDate) {
        if (dateFrom && docDate < dateFrom) return false;
        if (dateTo && docDate > dateTo) return false;
      }
      return true;
    });
  }, [documents, searchQuery, dateFrom, dateTo]);

  const filteredExpenses = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return expenseHistory.filter(exp => {
      // Text search
      if (query) {
        const matchesText =
          (exp.reference || '').toLowerCase().includes(query) ||
          (exp.description || '').toLowerCase().includes(query) ||
          (exp.category || '').toLowerCase().includes(query);
        if (!matchesText) return false;
      }
      // Date range
      const expDate = parseDate(exp.date);
      if (expDate) {
        if (dateFrom && expDate < dateFrom) return false;
        if (dateTo && expDate > dateTo) return false;
      }
      return true;
    });
  }, [expenseHistory, searchQuery, dateFrom, dateTo]);

  const totalCount = activeTab === 'invoices' ? filteredDocs.length : filteredExpenses.length;
  const totalRaw = activeTab === 'invoices' ? documents.length : expenseHistory.length;

  const DATE_PRESETS: { value: DatePreset; label: string }[] = [
    { value: 'all', label: 'Tout' },
    { value: 'today', label: "Aujourd'hui" },
    { value: 'week', label: '7 jours' },
    { value: 'month', label: '30 jours' },
    { value: '3months', label: '3 mois' },
    { value: '6months', label: '6 mois' },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'VALIDATED': return colors.success;
      case 'CANCELLED': return colors.danger;
      case 'REJECTED': return colors.danger;
      case 'DRAFT': return colors.slate500;
      default: return colors.warning;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'VALIDATED': return 'Validé';
      case 'CANCELLED': return 'Annulé';
      case 'REJECTED': return 'Rejeté';
      case 'DRAFT': return 'Brouillon';
      case 'PENDING_APPROVAL': return 'En attente';
      default: return status;
    }
  };

  const renderDocumentItem = ({ item }: { item: ApprovalDocument }) => {
    return (
      <TouchableOpacity
        style={styles.docCard}
        onPress={() => onOpenDoc(item.id)}
        activeOpacity={0.7}
      >
        <View style={styles.timelineMarker}>
          <View style={[styles.timelineDot, { backgroundColor: getStatusColor(item.status) }]} />
          <View style={styles.timelineLine} />
        </View>
        
        <View style={styles.docContent}>
          <View style={styles.docHeader}>
            <Text style={styles.docReference}>{item.reference}</Text>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
              <Text style={styles.statusText}>{getStatusLabel(item.status)}</Text>
            </View>
          </View>
          
          <Text style={styles.docPartner}>{item.partnerName}</Text>
          
          <View style={styles.docFooter}>
            <Text style={styles.docAmount}>
              {item.currency || 'USD'}{(item.total ?? 0).toLocaleString()}
            </Text>
            <Text style={styles.docDate}>{item.date}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderExpenseItem = ({ item }: { item: ExpenseRecord }) => {
    const getCategoryIcon = (category: string) => {
      switch (category?.toLowerCase()) {
        case 'transport': return '🚗';
        case 'repas': return '🍽️';
        case 'hébergement': return '🏨';
        case 'fournitures': return '📦';
        case 'communication': return '📱';
        case 'carburant': return '⛽';
        case 'entretien': return '🔧';
        case 'formation': return '📚';
        case 'marketing': return '📢';
        default: return '💰';
      }
    };

    return (
      <TouchableOpacity
        style={styles.docCard}
        onPress={() => onOpenExpense?.(item.id)}
        activeOpacity={0.7}
      >
        <View style={styles.timelineMarker}>
          <View style={[styles.timelineDot, { backgroundColor: getStatusColor(item.status) }]} />
          <View style={styles.timelineLine} />
        </View>
        
        <View style={styles.docContent}>
          <View style={styles.docHeader}>
            <Text style={styles.docReference}>{item.reference || '—'}</Text>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
              <Text style={styles.statusText}>{getStatusLabel(item.status)}</Text>
            </View>
          </View>
          
          <View style={styles.expenseRow}>
            <Text style={styles.expenseIcon}>{getCategoryIcon(item.category)}</Text>
            <Text style={styles.docPartner} numberOfLines={1}>{item.description || item.category}</Text>
          </View>
          
          <View style={styles.docFooter}>
            <Text style={styles.docAmount}>
              {item.currency || 'USD'} {(item.amount ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </Text>
            <Text style={styles.docDate}>{item.date}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Historique</Text>
          <Text style={styles.subtitle}>
            {totalCount}{totalRaw !== totalCount ? `/${totalRaw}` : ''} {activeTab === 'invoices' ? 'documents' : 'dépenses'}
          </Text>
        </View>

        {/* Tabs — masquer l'onglet factures pour les Agents */}
        {isAgent ? (
          <View style={styles.tabContainer}>
            <View style={[styles.tab, styles.tabActive, { flex: 1 }]}>
              <Text style={styles.tabIcon}>💵</Text>
              <Text style={[styles.tabLabel, styles.tabLabelActive]}>
                Mes dépenses ({expenseHistory.length})
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'invoices' && styles.tabActive]}
              onPress={() => setActiveTab('invoices')}
              activeOpacity={0.7}
            >
              <Text style={styles.tabIcon}>📄</Text>
              <Text style={[styles.tabLabel, activeTab === 'invoices' && styles.tabLabelActive]}>
                Factures ({documents.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'expenses' && styles.tabActive]}
              onPress={() => setActiveTab('expenses')}
              activeOpacity={0.7}
            >
              <Text style={styles.tabIcon}>💵</Text>
              <Text style={[styles.tabLabel, activeTab === 'expenses' && styles.tabLabelActive]}>
                Dépenses ({expenseHistory.length})
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Search */}
        <View style={styles.searchRow}>
          <View style={styles.searchContainer}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={activeTab === 'invoices' ? 'Rechercher par référence ou nom...' : 'Rechercher par référence ou description...'}
              placeholderTextColor={colors.slate400}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearButton}>
                <Text style={styles.clearIcon}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            style={[styles.dateToggle, showDateFilters && styles.dateToggleActive]}
            onPress={() => setShowDateFilters(!showDateFilters)}
            activeOpacity={0.7}
          >
            <Text style={styles.dateToggleIcon}>📅</Text>
            {hasDateFilter && (
              <View style={styles.dateBadge}>
                <Text style={styles.dateBadgeText}>1</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Date filter panel */}
        {showDateFilters && (
          <View style={styles.datePanel}>
            <Text style={styles.datePanelLabel}>Période</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateChipsRow}>
              {DATE_PRESETS.map(p => {
                const isActive = datePreset === p.value && !(datePreset === 'all' && hasDateFilter);
                return (
                  <TouchableOpacity
                    key={p.value}
                    style={[
                      styles.dateChip,
                      isActive && { backgroundColor: colors.blue50, borderColor: colors.primary },
                    ]}
                    onPress={() => applyPreset(p.value)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.dateChipText, isActive && { color: colors.primary, fontWeight: '700' }]}>
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Custom date range */}
            <View style={styles.dateRangeRow}>
              <TouchableOpacity style={styles.dateInput} onPress={() => openDateInput('from')} activeOpacity={0.7}>
                <Text style={styles.dateInputIcon}>📅</Text>
                <Text style={[styles.dateInputText, !dateFrom && styles.dateInputPlaceholder]}>
                  {dateFrom ? formatDateLabel(dateFrom) : 'Du'}
                </Text>
              </TouchableOpacity>
              <Text style={styles.dateRangeSeparator}>→</Text>
              <TouchableOpacity style={styles.dateInput} onPress={() => openDateInput('to')} activeOpacity={0.7}>
                <Text style={styles.dateInputIcon}>📅</Text>
                <Text style={[styles.dateInputText, !dateTo && styles.dateInputPlaceholder]}>
                  {dateTo ? formatDateLabel(dateTo) : 'Au'}
                </Text>
              </TouchableOpacity>
            </View>

            {hasDateFilter && (
              <TouchableOpacity style={styles.clearDateButton} onPress={clearDateFilters} activeOpacity={0.7}>
                <Text style={styles.clearDateText}>✕ Effacer le filtre date</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* List */}
        {activeTab === 'invoices' ? (
          <FlatList
            data={filteredDocs}
            renderItem={renderDocumentItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>📄</Text>
                <Text style={styles.emptyTitle}>{searchQuery || hasDateFilter ? 'Aucun résultat' : 'Aucun document'}</Text>
                <Text style={styles.emptyText}>{searchQuery || hasDateFilter ? 'Essayez de modifier vos filtres' : 'Aucun document trouvé'}</Text>
              </View>
            }
          />
        ) : (
          <FlatList
            data={filteredExpenses}
            renderItem={renderExpenseItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>💵</Text>
                <Text style={styles.emptyTitle}>{searchQuery || hasDateFilter ? 'Aucun résultat' : 'Aucune dépense'}</Text>
                <Text style={styles.emptyText}>{searchQuery || hasDateFilter ? 'Essayez de modifier vos filtres' : 'Aucune dépense trouvée'}</Text>
              </View>
            }
          />
        )}

        {/* Bottom Navigation */}
        <View style={styles.bottomNav}>
          <TouchableOpacity
            style={styles.navButton}
            onPress={() => onAction('DASHBOARD')}
            activeOpacity={0.7}
          >
            <Text style={styles.navIcon}>🏠</Text>
            <Text style={styles.navLabel}>Home</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.navButton}
            onPress={() => onAction('EXPENSES_LIST')}
            activeOpacity={0.7}
          >
            <Text style={styles.navIcon}>💰</Text>
            <Text style={styles.navLabel}>Dépenses</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navButton}
            onPress={() => onAction('HISTORY')}
            activeOpacity={0.7}
          >
            <Text style={[styles.navIcon, styles.navIconActive]}>🕐</Text>
            <Text style={[styles.navLabel, styles.navLabelActive]}>History</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.navButton}
            onPress={() => onAction('SETTINGS')}
            activeOpacity={0.7}
          >
            <Text style={styles.navIcon}>👤</Text>
            <Text style={styles.navLabel}>Settings</Text>
          </TouchableOpacity>
        </View>

        {/* Date input modal */}
        <Modal visible={showDatePicker} transparent animationType="fade" onRequestClose={() => setShowDatePicker(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>
                {datePickerField === 'from' ? 'Date de début' : 'Date de fin'}
              </Text>
              <Text style={styles.modalSubtitle}>Format : JJ/MM/AAAA</Text>
              <TextInput
                style={styles.modalInput}
                value={tempDateInput}
                onChangeText={setTempDateInput}
                placeholder="JJ/MM/AAAA"
                placeholderTextColor={colors.slate400}
                keyboardType="numbers-and-punctuation"
                autoFocus
                maxLength={10}
              />
              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.modalCancel} onPress={() => setShowDatePicker(false)}>
                  <Text style={styles.modalCancelText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.modalConfirm} onPress={confirmDateInput}>
                  <Text style={styles.modalConfirmText}>Confirmer</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.white,
  },
  container: {
    flex: 1,
    backgroundColor: colors.slate50,
  },
  header: {
    backgroundColor: colors.white,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  title: {
    fontSize: fontSize.xxxl,
    fontWeight: '700',
    color: colors.slate900,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: fontSize.sm,
    color: colors.slate500,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: spacing.xl,
    marginTop: spacing.lg,
    backgroundColor: colors.slate100,
    borderRadius: borderRadius.lg,
    padding: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  tabActive: {
    backgroundColor: colors.white,
    ...commonStyles.shadow,
  },
  tabIcon: {
    fontSize: fontSize.base,
    marginRight: spacing.xs,
  },
  tabLabel: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.slate500,
  },
  tabLabelActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  expenseIcon: {
    fontSize: fontSize.lg,
    marginRight: spacing.sm,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.xl,
    marginTop: spacing.md,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  searchIcon: {
    fontSize: fontSize.lg,
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing.md,
    fontSize: fontSize.base,
    color: colors.slate900,
  },
  clearButton: {
    padding: spacing.sm,
  },
  clearIcon: {
    fontSize: fontSize.base,
    color: colors.slate400,
  },
  listContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  docCard: {
    flexDirection: 'row',
    marginBottom: spacing.lg,
  },
  timelineMarker: {
    alignItems: 'center',
    marginRight: spacing.lg,
  },
  timelineDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 4,
    borderColor: colors.slate50,
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: colors.slate200,
    marginTop: spacing.xs,
  },
  docContent: {
    flex: 1,
    backgroundColor: colors.white,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.slate100,
    ...commonStyles.shadow,
  },
  docHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  docReference: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.slate400,
    textTransform: 'uppercase',
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  statusText: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.white,
  },
  docPartner: {
    fontSize: fontSize.base,
    fontWeight: '700',
    color: colors.slate900,
    marginBottom: spacing.md,
  },
  docFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
  },
  docAmount: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.slate900,
  },
  docDate: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    color: colors.slate400,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.slate900,
    marginBottom: spacing.xs,
  },
  emptyText: {
    fontSize: fontSize.base,
    color: colors.slate400,
  },

  // ── Date toggle button ──────────────────────────
  dateToggle: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.sm,
  },
  dateToggleActive: { borderColor: colors.primary, backgroundColor: colors.blue50 },
  dateToggleIcon: { fontSize: fontSize.xl },
  dateBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.danger,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dateBadgeText: { fontSize: 10, fontWeight: '700', color: colors.white },

  // ── Date filter panel ───────────────────────────
  datePanel: {
    backgroundColor: colors.white,
    marginHorizontal: spacing.xl,
    marginTop: spacing.sm,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.slate200,
    ...commonStyles.shadow,
  },
  datePanelLabel: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.slate500,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  dateChipsRow: { marginBottom: spacing.sm },
  dateChip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.slate200,
    backgroundColor: colors.white,
    marginRight: spacing.sm,
  },
  dateChipText: { fontSize: fontSize.sm, color: colors.slate600 },
  dateRangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  dateInput: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.slate50,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  dateInputIcon: { fontSize: fontSize.base, marginRight: spacing.xs },
  dateInputText: { fontSize: fontSize.sm, color: colors.slate900 },
  dateInputPlaceholder: { color: colors.slate400 },
  dateRangeSeparator: { marginHorizontal: spacing.sm, color: colors.slate400, fontSize: fontSize.lg },
  clearDateButton: {
    marginTop: spacing.md,
    alignSelf: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  clearDateText: { fontSize: fontSize.sm, color: colors.danger, fontWeight: '600' },

  // ── Modal ───────────────────────────────────────
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center', alignItems: 'center', padding: spacing.xl,
  },
  modalContent: {
    backgroundColor: colors.white, borderRadius: borderRadius.xl,
    padding: spacing.xl, width: '100%', maxWidth: 340,
  },
  modalTitle: { fontSize: fontSize.lg, fontWeight: '700', color: colors.slate900, marginBottom: spacing.xs },
  modalSubtitle: { fontSize: fontSize.sm, color: colors.slate500, marginBottom: spacing.lg },
  modalInput: {
    borderWidth: 1, borderColor: colors.slate200, borderRadius: borderRadius.md,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    fontSize: fontSize.lg, color: colors.slate900, textAlign: 'center',
    letterSpacing: 1,
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: spacing.xl, gap: spacing.md },
  modalCancel: { paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  modalCancelText: { fontSize: fontSize.base, color: colors.slate500, fontWeight: '600' },
  modalConfirm: {
    paddingVertical: spacing.md, paddingHorizontal: spacing.xl,
    backgroundColor: colors.primary, borderRadius: borderRadius.md,
  },
  modalConfirmText: { fontSize: fontSize.base, color: colors.white, fontWeight: '700' },
  bottomNav: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: spacing.md,
    paddingBottom: spacing.lg,
  },
  navButton: {
    alignItems: 'center',
    padding: spacing.sm,
  },
  navIcon: {
    fontSize: fontSize.xxxl,
    marginBottom: spacing.xs,
    opacity: 0.5,
  },
  navIconActive: {
    opacity: 1,
  },
  navLabel: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.slate400,
  },
  navLabelActive: {
    color: colors.primary,
  },
});

export default HistoryScreen;
