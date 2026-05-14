import React from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { User, UserRole, ApprovalDocument, AppScreen, DocumentStatus, ExpenseRecord, ExpenseStatus, ROLE_LABELS } from '../types';
import { colors, spacing, borderRadius, fontSize, commonStyles } from '../styles';

interface DashboardProps {
  user: User;
  documents: ApprovalDocument[];
  pendingExpenses?: ExpenseRecord[];
  onOpenDoc: (id: string) => void;
  onOpenExpense?: (id: string) => void;
  onAction: (screen: AppScreen) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, documents, pendingExpenses = [], onOpenDoc, onOpenExpense, onAction }) => {
  const pendingDocs = documents.filter(d => d.status === DocumentStatus.PENDING);
  const totalPending = pendingDocs.length + pendingExpenses.length;

  const getDocIcon = (type: string) => {
    // Pour simplifier, retourner des emoji. En production, utiliser react-native-vector-icons
    if (type === 'Invoice') return '📄';
    if (type === 'Purchase Order') return '📋';
    return '💵';
  };

  const renderDocumentItem = ({ item }: { item: ApprovalDocument }) => {
    const iconBgColor = item.type === 'Invoice' ? colors.amber50 : 
                        item.type === 'Purchase Order' ? colors.indigo50 : colors.green50;
    
    return (
      <TouchableOpacity
        style={styles.docCard}
        onPress={() => onOpenDoc(item.id)}
        activeOpacity={0.7}
      >
        <View style={styles.docContent}>
          <View style={[styles.docIcon, { backgroundColor: iconBgColor }]}>
            <Text style={styles.docIconText}>{getDocIcon(item.type)}</Text>
          </View>
          <View style={styles.docInfo}>
            <Text style={styles.docType}>{item.type}</Text>
            <Text style={styles.docReference} numberOfLines={1}>
              {item.reference} • {item.requestor || item.supplier}
            </Text>
          </View>
        </View>
        <View style={styles.docRight}>
          <Text style={styles.docAmount}>
            {item.currency || 'USD'}{(item.total ?? 0).toLocaleString()}
          </Text>
          <Text style={styles.docDate}>{item.date}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderExpenseItem = ({ item }: { item: ExpenseRecord }) => {
    return (
      <TouchableOpacity
        style={styles.docCard}
        onPress={() => onOpenExpense?.(item.id)}
        activeOpacity={0.7}
      >
        <View style={styles.docContent}>
          <View style={[styles.docIcon, { backgroundColor: colors.green50 }]}>
            <Text style={styles.docIconText}>💵</Text>
          </View>
          <View style={styles.docInfo}>
            <Text style={styles.docType}>Dépense</Text>
            <Text style={styles.docReference} numberOfLines={1}>
              {item.reference} • {item.description || item.category}
            </Text>
          </View>
        </View>
        <View style={styles.docRight}>
          <Text style={styles.docAmount}>
            {item.currency || 'USD'}{(item.amount ?? 0).toLocaleString()}
          </Text>
          <Text style={styles.docDate}>{item.date}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const roleDisplay = user.roleLabel || ROLE_LABELS[user.role] || user.role || 'Utilisateur';
  const companyDisplay = user.companyName || '';
  const initials = (user.name || '?')
    .split(' ')
    .map(w => w.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase();

  // Greeting contextuel selon l'heure
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Bonjour' : hour < 18 ? 'Bon après-midi' : 'Bonsoir';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        {/* Header premium */}
        <View style={styles.header}>
          {/* Top bar : Logo + notification hint */}
          <View style={styles.headerTopBar}>
            <View style={styles.logoContainer}>
              <Image
                source={require('../assets/icon.png')}
                style={styles.logo}
                resizeMode="contain"
              />
              <Text style={styles.appName}>Lumina ERP</Text>
            </View>
            {totalPending > 0 && (
              <View style={styles.notifBadge}>
                <Text style={styles.notifBadgeText}>{totalPending}</Text>
              </View>
            )}
          </View>

          {/* Profile card */}
          <View style={styles.profileCard}>
            <View style={styles.profileLeft}>
              {user.avatar ? (
                <Image source={{ uri: user.avatar }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarInitials}>{initials}</Text>
                </View>
              )}
              <View style={styles.profileInfo}>
                <Text style={styles.greetingText}>{greeting} 👋</Text>
                <Text style={styles.userName} numberOfLines={1}>{user.name}</Text>
                <View style={styles.metaRow}>
                  <View style={styles.roleBadge}>
                    <Text style={styles.roleBadgeText}>{roleDisplay}</Text>
                  </View>
                  {companyDisplay ? (
                    <View style={styles.companyTag}>
                      <Text style={styles.companyIcon}>🏢</Text>
                      <Text style={styles.companyText} numberOfLines={1}>{companyDisplay}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Content */}
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Stats */}
          <View style={styles.statsContainer}>
            <View style={styles.statCardPrimary}>
              <View style={styles.statCardPrimaryInner}>
                <Text style={styles.statEmoji}>📋</Text>
                <View>
                  <Text style={styles.statNumberPrimary}>{totalPending}</Text>
                  <Text style={styles.statLabelPrimary}>Tâches en attente</Text>
                </View>
              </View>
            </View>
            <View style={styles.statCardSecondary}>
              <View style={styles.statCardPrimaryInner}>
                <Text style={styles.statEmoji}>✅</Text>
                <View>
                  <Text style={styles.statNumberSecondary}>{pendingDocs.length}</Text>
                  <Text style={styles.statLabelSecondary}>Factures</Text>
                </View>
              </View>
            </View>
            <View style={styles.statCardTertiary}>
              <View style={styles.statCardPrimaryInner}>
                <Text style={styles.statEmoji}>💰</Text>
                <View>
                  <Text style={styles.statNumberSecondary}>{pendingExpenses.length}</Text>
                  <Text style={styles.statLabelSecondary}>Dépenses</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Pending Approvals */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Pending Approvals</Text>
            
            {totalPending > 0 ? (
              <>
                {pendingDocs.length > 0 && (
                  <FlatList
                    data={pendingDocs}
                    renderItem={renderDocumentItem}
                    keyExtractor={(item) => item.id}
                    scrollEnabled={false}
                    contentContainerStyle={styles.docList}
                  />
                )}
                {pendingExpenses.length > 0 && (
                  <FlatList
                    data={pendingExpenses}
                    renderItem={renderExpenseItem}
                    keyExtractor={(item) => item.id}
                    scrollEnabled={false}
                    contentContainerStyle={[styles.docList, pendingDocs.length > 0 && { marginTop: spacing.md }]}
                  />
                )}
              </>
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>All caught up! No pending approvals.</Text>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Bottom Navigation */}
        <View style={styles.bottomNav}>
          <TouchableOpacity
            style={styles.navButton}
            onPress={() => onAction('DASHBOARD')}
            activeOpacity={0.7}
          >
            <Text style={[styles.navIcon, styles.navIconActive]}>🏠</Text>
            <Text style={[styles.navLabel, styles.navLabelActive]}>Home</Text>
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
            <Text style={styles.navIcon}>🕐</Text>
            <Text style={styles.navLabel}>History</Text>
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
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  container: {
    flex: 1,
    backgroundColor: colors.slate50,
  },

  // ── Header premium ─────────────────────────────
  header: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logo: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.sm,
    marginRight: spacing.sm,
  },
  appName: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.white,
    opacity: 0.95,
  },
  notifBadge: {
    backgroundColor: colors.danger,
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notifBadgeText: {
    color: colors.white,
    fontSize: fontSize.xs,
    fontWeight: '700',
  },

  // ── Profile card ────────────────────────────────
  profileCard: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
  },
  profileLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.4)',
    marginRight: spacing.lg,
  },
  avatarPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.lg,
  },
  avatarInitials: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.white,
  },
  profileInfo: {
    flex: 1,
  },
  greetingText: {
    fontSize: fontSize.sm,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 2,
  },
  userName: {
    fontSize: fontSize.xxl,
    fontWeight: '700',
    color: colors.white,
    marginBottom: spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  roleBadge: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  roleBadgeText: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.white,
  },
  companyTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  companyIcon: {
    fontSize: fontSize.xs,
    marginRight: 4,
  },
  companyText: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.9)',
    maxWidth: 140,
  },

  // ── Content ─────────────────────────────────────
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
  },

  // ── Stats row (3 cards) ─────────────────────────
  statsContainer: {
    flexDirection: 'row',
    marginTop: -spacing.lg,
    marginBottom: spacing.xl,
    gap: spacing.sm,
  },
  statCardPrimary: {
    flex: 1,
    backgroundColor: colors.white,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.primary,
    ...commonStyles.shadow,
  },
  statCardPrimaryInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statEmoji: {
    fontSize: fontSize.xxl,
  },
  statNumberPrimary: {
    fontSize: fontSize.xxl,
    fontWeight: '700',
    color: colors.primary,
  },
  statLabelPrimary: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.slate500,
  },
  statCardSecondary: {
    flex: 1,
    backgroundColor: colors.white,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.slate200,
    ...commonStyles.shadow,
  },
  statNumberSecondary: {
    fontSize: fontSize.xxl,
    fontWeight: '700',
    color: colors.slate900,
  },
  statLabelSecondary: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.slate500,
  },
  statCardTertiary: {
    flex: 1,
    backgroundColor: colors.white,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.slate200,
    ...commonStyles.shadow,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.slate900,
    marginBottom: spacing.lg,
  },
  docList: {
    gap: spacing.md,
  },
  docCard: {
    backgroundColor: colors.white,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.slate200,
    ...commonStyles.shadow,
  },
  docContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  docIcon: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.lg,
  },
  docIconText: {
    fontSize: fontSize.xxxl,
  },
  docInfo: {
    flex: 1,
  },
  docType: {
    fontSize: fontSize.base,
    fontWeight: '700',
    color: colors.slate900,
  },
  docReference: {
    fontSize: fontSize.xs,
    color: colors.slate500,
    marginTop: 2,
  },
  docRight: {
    alignItems: 'flex-end',
  },
  docAmount: {
    fontSize: fontSize.base,
    fontWeight: '700',
    color: colors.slate900,
  },
  docDate: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.slate400,
    textTransform: 'uppercase',
    marginTop: 2,
  },
  emptyState: {
    backgroundColor: colors.white,
    padding: spacing.xxxl,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: colors.slate300,
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: fontSize.base,
    color: colors.slate400,
  },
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

export default Dashboard;
