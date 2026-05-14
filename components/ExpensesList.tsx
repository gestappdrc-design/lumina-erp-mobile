import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Modal,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExpenseRecord, ExpenseStatus, AppScreen } from '../types';
import { colors, spacing, borderRadius, fontSize, commonStyles } from '../styles';

type StatusFilter = 'ALL' | ExpenseStatus;

interface ExpensesListProps {
  expenses: ExpenseRecord[];
  loading: boolean;
  onRefresh: () => void;
  onOpenExpense: (id: string) => void;
  onCreateExpense: () => void;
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

// ── Quick date presets ──────────────────────────────────────────────
type DatePreset = 'all' | 'today' | 'week' | 'month' | '3months';
const getPresetRange = (preset: DatePreset): { from: Date | null; to: Date | null } => {
  if (preset === 'all') return { from: null, to: null };
  const now = new Date();
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  let from: Date;
  switch (preset) {
    case 'today':
      from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;
    case 'week':
      from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
      break;
    case 'month':
      from = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
      break;
    case '3months':
      from = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
      break;
    default:
      return { from: null, to: null };
  }
  return { from, to };
};

const ExpensesList: React.FC<ExpensesListProps> = ({
  expenses,
  loading,
  onRefresh,
  onOpenExpense,
  onCreateExpense,
  onAction,
}) => {
  // ── Filter state ────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [dateFrom, setDateFrom] = useState<Date | null>(null);
  const [dateTo, setDateTo] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerField, setDatePickerField] = useState<'from' | 'to'>('from');
  const [tempDateInput, setTempDateInput] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // ── Derived filtered list ───────────────────────────────────────
  const filteredExpenses = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return expenses.filter(exp => {
      // Text search
      if (query) {
        const matchesText =
          (exp.reference || '').toLowerCase().includes(query) ||
          (exp.description || '').toLowerCase().includes(query) ||
          (exp.category || '').toLowerCase().includes(query);
        if (!matchesText) return false;
      }
      // Status filter
      if (statusFilter !== 'ALL' && exp.status !== statusFilter) return false;
      // Date range filter
      const expDate = parseDate(exp.date);
      if (expDate) {
        if (dateFrom && expDate < dateFrom) return false;
        if (dateTo && expDate > dateTo) return false;
      }
      return true;
    });
  }, [expenses, searchQuery, statusFilter, dateFrom, dateTo]);

  const activeFilterCount =
    (statusFilter !== 'ALL' ? 1 : 0) +
    (dateFrom || dateTo ? 1 : 0);

  const clearAllFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setDatePreset('all');
    setDateFrom(null);
    setDateTo(null);
  };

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

  // ── Helpers ─────────────────────────────────────────────────────
  const STATUS_OPTIONS: { value: StatusFilter; label: string; color: string; bg: string }[] = [
    { value: 'ALL', label: 'Tous', color: colors.primary, bg: colors.blue50 },
    { value: ExpenseStatus.DRAFT, label: 'Brouillon', color: colors.slate500, bg: colors.slate100 },
    { value: ExpenseStatus.PENDING_APPROVAL, label: 'En attente', color: colors.warning, bg: colors.amber50 },
    { value: ExpenseStatus.VALIDATED, label: 'Validé', color: colors.success, bg: colors.green50 },
    { value: ExpenseStatus.REJECTED, label: 'Rejeté', color: colors.danger, bg: colors.red50 },
  ];

  const DATE_PRESETS: { value: DatePreset; label: string }[] = [
    { value: 'all', label: 'Tout' },
    { value: 'today', label: "Aujourd'hui" },
    { value: 'week', label: '7 jours' },
    { value: 'month', label: '30 jours' },
    { value: '3months', label: '3 mois' },
  ];

  const getStatusConfig = (status: string) => {
    switch (status) {
      case ExpenseStatus.DRAFT:
        return { label: 'Brouillon', color: colors.slate500, bg: colors.slate100 };
      case ExpenseStatus.PENDING_APPROVAL:
        return { label: 'En attente', color: colors.warning, bg: colors.amber50 };
      case ExpenseStatus.VALIDATED:
        return { label: 'Validé', color: colors.success, bg: colors.green50 };
      case ExpenseStatus.REJECTED:
        return { label: 'Rejeté', color: colors.danger, bg: colors.red50 };
      default:
        return { label: status, color: colors.slate500, bg: colors.slate100 };
    }
  };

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

  const formatAmount = (amount: number | undefined | null) => {
    const n = Number(amount) || 0;
    return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  // ── Render item ─────────────────────────────────────────────────
  const renderExpenseItem = ({ item }: { item: ExpenseRecord }) => {
    const statusConfig = getStatusConfig(item.status);
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => onOpenExpense(item.id)}
        activeOpacity={0.7}
      >
        <View style={styles.cardContent}>
          <View style={styles.cardLeft}>
            <View style={[styles.iconContainer, { backgroundColor: colors.blue50 }]}>
              <Text style={styles.iconText}>{getCategoryIcon(item.category)}</Text>
            </View>
            <View style={styles.cardInfo}>
              <Text style={styles.cardReference}>{item.reference || '—'}</Text>
              <Text style={styles.cardDescription} numberOfLines={1}>
                {item.description || item.category}
              </Text>
              <Text style={styles.cardDate}>{item.date}</Text>
            </View>
          </View>
          <View style={styles.cardRight}>
            <Text style={styles.cardAmount}>
              {item.currency || 'USD'} {formatAmount(item.amount)}
            </Text>
            <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
              <Text style={[styles.statusText, { color: statusConfig.color }]}>
                {statusConfig.label}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // ── Main render ─────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Dépenses</Text>
            <Text style={styles.subtitle}>
              {filteredExpenses.length}{expenses.length !== filteredExpenses.length ? `/${expenses.length}` : ''} dépense{filteredExpenses.length !== 1 ? 's' : ''}
            </Text>
          </View>
        </View>

        {/* Search bar + filter toggle */}
        <View style={styles.searchRow}>
          <View style={styles.searchContainer}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Rechercher référence, description..."
              placeholderTextColor={colors.slate400}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearButton}>
                <Text style={styles.clearIcon}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            style={[styles.filterToggle, showFilters && styles.filterToggleActive]}
            onPress={() => setShowFilters(!showFilters)}
            activeOpacity={0.7}
          >
            <Text style={styles.filterToggleIcon}>⚙️</Text>
            {activeFilterCount > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Expandable filters panel */}
        {showFilters && (
          <View style={styles.filtersPanel}>
            {/* Status filter */}
            <Text style={styles.filterSectionLabel}>Statut</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterChipsRow}>
              {STATUS_OPTIONS.map(opt => {
                const isActive = statusFilter === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      styles.filterChip,
                      isActive && { backgroundColor: opt.bg, borderColor: opt.color },
                    ]}
                    onPress={() => setStatusFilter(opt.value)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.filterChipText, isActive && { color: opt.color, fontWeight: '700' }]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Date presets */}
            <Text style={styles.filterSectionLabel}>Période</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterChipsRow}>
              {DATE_PRESETS.map(p => {
                const isActive = datePreset === p.value && !(datePreset === 'all' && (dateFrom || dateTo));
                return (
                  <TouchableOpacity
                    key={p.value}
                    style={[
                      styles.filterChip,
                      isActive && { backgroundColor: colors.blue50, borderColor: colors.primary },
                    ]}
                    onPress={() => applyPreset(p.value)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.filterChipText, isActive && { color: colors.primary, fontWeight: '700' }]}>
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

            {/* Clear filters */}
            {activeFilterCount > 0 && (
              <TouchableOpacity style={styles.clearFiltersButton} onPress={clearAllFilters} activeOpacity={0.7}>
                <Text style={styles.clearFiltersText}>✕ Effacer les filtres</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* List */}
        {loading && expenses.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Chargement des dépenses...</Text>
          </View>
        ) : (
          <FlatList
            data={filteredExpenses}
            renderItem={renderExpenseItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={loading}
                onRefresh={onRefresh}
                colors={[colors.primary]}
                tintColor={colors.primary}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>📋</Text>
                <Text style={styles.emptyTitle}>
                  {activeFilterCount > 0 || searchQuery ? 'Aucun résultat' : 'Aucune dépense'}
                </Text>
                <Text style={styles.emptyText}>
                  {activeFilterCount > 0 || searchQuery
                    ? 'Essayez de modifier vos filtres'
                    : 'Créez votre première dépense'}
                </Text>
              </View>
            }
          />
        )}

        {/* FAB - Create Expense */}
        <TouchableOpacity
          style={styles.fab}
          onPress={onCreateExpense}
          activeOpacity={0.8}
        >
          <Text style={styles.fabIcon}>+</Text>
        </TouchableOpacity>

        {/* Bottom Navigation */}
        <View style={styles.bottomNav}>
          <TouchableOpacity style={styles.navButton} onPress={() => onAction('DASHBOARD')} activeOpacity={0.7}>
            <Text style={styles.navIcon}>🏠</Text>
            <Text style={styles.navLabel}>Home</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navButton} onPress={() => onAction('EXPENSES_LIST')} activeOpacity={0.7}>
            <Text style={[styles.navIcon, styles.navIconActive]}>💰</Text>
            <Text style={[styles.navLabel, styles.navLabelActive]}>Dépenses</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navButton} onPress={() => onAction('HISTORY')} activeOpacity={0.7}>
            <Text style={styles.navIcon}>🕐</Text>
            <Text style={styles.navLabel}>History</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navButton} onPress={() => onAction('SETTINGS')} activeOpacity={0.7}>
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

// ── Styles ────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.white },
  container: { flex: 1, backgroundColor: colors.slate50 },
  header: {
    backgroundColor: colors.white,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  title: { fontSize: fontSize.xxxl, fontWeight: '700', color: colors.slate900, marginBottom: spacing.xs },
  subtitle: { fontSize: fontSize.sm, color: colors.slate500 },

  // ── Search row ──────────────────────────────────
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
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
  searchIcon: { fontSize: fontSize.lg, marginRight: spacing.sm },
  searchInput: { flex: 1, paddingVertical: spacing.md, fontSize: fontSize.base, color: colors.slate900 },
  clearButton: { padding: spacing.sm },
  clearIcon: { fontSize: fontSize.base, color: colors.slate400 },
  filterToggle: {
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
  filterToggleActive: { borderColor: colors.primary, backgroundColor: colors.blue50 },
  filterToggleIcon: { fontSize: fontSize.xl },
  filterBadge: {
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
  filterBadgeText: { fontSize: 10, fontWeight: '700', color: colors.white },

  // ── Filters panel ───────────────────────────────
  filtersPanel: {
    backgroundColor: colors.white,
    marginHorizontal: spacing.xl,
    marginTop: spacing.sm,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.slate200,
    ...commonStyles.shadow,
  },
  filterSectionLabel: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.slate500,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
  },
  filterChipsRow: { marginBottom: spacing.sm },
  filterChip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.slate200,
    backgroundColor: colors.white,
    marginRight: spacing.sm,
  },
  filterChipText: { fontSize: fontSize.sm, color: colors.slate600 },

  // ── Date range ──────────────────────────────────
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
  clearFiltersButton: {
    marginTop: spacing.md,
    alignSelf: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  clearFiltersText: { fontSize: fontSize.sm, color: colors.danger, fontWeight: '600' },

  // ── List ────────────────────────────────────────
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: spacing.md, color: colors.slate500, fontSize: fontSize.sm },
  listContent: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: 100 },
  card: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate200,
    ...commonStyles.shadow,
  },
  cardContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardLeft: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  iconContainer: {
    width: 48, height: 48, borderRadius: borderRadius.md,
    justifyContent: 'center', alignItems: 'center', marginRight: spacing.lg,
  },
  iconText: { fontSize: fontSize.xxxl },
  cardInfo: { flex: 1 },
  cardReference: { fontSize: fontSize.xs, fontWeight: '700', color: colors.slate400, textTransform: 'uppercase', letterSpacing: 0.5 },
  cardDescription: { fontSize: fontSize.base, fontWeight: '700', color: colors.slate900, marginTop: 2 },
  cardDate: { fontSize: fontSize.xs, color: colors.slate400, marginTop: 2 },
  cardRight: { alignItems: 'flex-end' },
  cardAmount: { fontSize: fontSize.base, fontWeight: '700', color: colors.slate900, marginBottom: spacing.xs },
  statusBadge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: borderRadius.full },
  statusText: { fontSize: fontSize.xs, fontWeight: '700', textTransform: 'uppercase' },
  emptyState: { alignItems: 'center', paddingVertical: spacing.xxxl * 2 },
  emptyIcon: { fontSize: 48, marginBottom: spacing.lg },
  emptyTitle: { fontSize: fontSize.lg, fontWeight: '700', color: colors.slate900, marginBottom: spacing.xs },
  emptyText: { fontSize: fontSize.sm, color: colors.slate400 },

  // ── FAB ─────────────────────────────────────────
  fab: {
    position: 'absolute', bottom: 90, right: spacing.xl,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center',
    ...commonStyles.shadow, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, elevation: 8,
  },
  fabIcon: { fontSize: 28, color: colors.white, fontWeight: '300', marginTop: -2 },

  // ── Bottom nav ──────────────────────────────────
  bottomNav: {
    backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.slate100,
    flexDirection: 'row', justifyContent: 'space-around',
    paddingVertical: spacing.md, paddingBottom: spacing.lg,
  },
  navButton: { alignItems: 'center', padding: spacing.sm },
  navIcon: { fontSize: fontSize.xxxl, marginBottom: spacing.xs, opacity: 0.5 },
  navIconActive: { opacity: 1 },
  navLabel: { fontSize: fontSize.xs, fontWeight: '700', color: colors.slate400 },
  navLabelActive: { color: colors.primary },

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
});

export default ExpensesList;
