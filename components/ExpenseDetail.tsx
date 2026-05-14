import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExpenseRecord, ExpenseStatus, ExpenseApprovalEntry, PAYMENT_METHODS, User, ApprovalNotification } from '../types';
import expenseService from '../services/expenseService';
import { colors, spacing, borderRadius, fontSize, commonStyles } from '../styles';

interface ExpenseDetailProps {
  expense: ExpenseRecord;
  user?: User | null;
  approvalNotifications?: ApprovalNotification[];
  onBack: () => void;
  onUpdated: (updatedExpense?: ExpenseRecord) => void;
  onDeleted?: () => void;
}

const formatNumber = (value: number | undefined | null): string => {
  if (value === undefined || value === null || isNaN(value)) return '0.00';
  const num = Number(value);
  const parts = num.toFixed(2).split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
};

const ExpenseDetail: React.FC<ExpenseDetailProps> = ({ expense, user, approvalNotifications = [], onBack, onUpdated, onDeleted }) => {
  const [loading, setLoading] = useState(false);
  const [approvalHistory, setApprovalHistory] = useState<ExpenseApprovalEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectComment, setRejectComment] = useState('');
  const [approveComment, setApproveComment] = useState('');

  useEffect(() => {
    loadApprovalHistory();
  }, [expense.id]);

  const loadApprovalHistory = async () => {
    // Ne pas charger l'historique si la dépense est en brouillon sans approbation
    if (expense.status === ExpenseStatus.DRAFT && expense.currentApprovalLevel === 0) {
      setApprovalHistory([]);
      setLoadingHistory(false);
      return;
    }
    try {
      setLoadingHistory(true);
      const history = await expenseService.getApprovalHistory(expense.id);
      setApprovalHistory(history);
    } catch (e: any) {
      const status = e?.response?.status;
      const errorData = e?.response?.data;
      console.error(`[ApprovalHistory] Error ${status}:`, JSON.stringify(errorData), 'URL:', e?.config?.url);
      if (status === 404) {
        console.log('Aucun historique d\'approbation disponible (404)');
        setApprovalHistory([]);
      } else if (status === 403) {
        console.warn('Accès refusé à l\'historique d\'approbation (403)');
        Alert.alert('Accès refusé', 'Vous n\'avez pas les permissions pour voir cet historique.');
        setApprovalHistory([]);
      } else if (status === 500) {
        console.error('Erreur serveur lors du chargement de l\'historique (500):', errorData?.message || errorData);
        setApprovalHistory([]);
      } else {
        console.error('Failed to load approval history:', e);
        setApprovalHistory([]);
      }
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSubmitForApproval = async () => {
    setLoading(true);
    try {
      const result = await expenseService.submitForApproval(expense.id);
      const newStatus = result?.status;

      if (newStatus === ExpenseStatus.VALIDATED) {
        Alert.alert('✅ Succès', 'Dépense validée automatiquement (aucune approbation requise)');
      } else {
        Alert.alert('📤 Succès', 'Dépense soumise pour approbation');
      }

      onUpdated(result);
      loadApprovalHistory();
    } catch (e: any) {
      console.error('Submit for approval failed:', e);
      Alert.alert('Erreur', e?.response?.data?.message || 'Échec de la soumission');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    setLoading(true);
    try {
      const { expense: updated, message } = await expenseService.approveExpense(
        expense.id,
        approveComment
      );

      if (updated?.status === ExpenseStatus.VALIDATED) {
        Alert.alert('✅ Succès', 'Dépense entièrement approuvée et validée !');
      } else {
        Alert.alert('✅ Succès', 'Niveau d\'approbation complété. En attente de l\'approbation suivante.');
      }

      setApproveComment('');
      onUpdated(updated);
      loadApprovalHistory();
    } catch (e: any) {
      console.error('Approve failed:', e);
      Alert.alert('Erreur', e?.response?.data?.message || 'Échec de l\'approbation');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectComment.trim()) {
      Alert.alert('Erreur', 'Un commentaire est requis pour rejeter une dépense');
      return;
    }

    setLoading(true);
    try {
      const result = await expenseService.rejectExpense(expense.id, rejectComment.trim());
      Alert.alert('❌ Rejeté', 'Dépense rejetée et renvoyée en brouillon');
      setRejectComment('');
      setShowRejectModal(false);
      onUpdated(result);
      loadApprovalHistory();
    } catch (e: any) {
      console.error('Reject failed:', e);
      Alert.alert('Erreur', e?.response?.data?.message || 'Échec du rejet');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Confirmer la suppression',
      'Êtes-vous sûr de vouloir supprimer cette dépense ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              await expenseService.deleteExpense(expense.id);
              Alert.alert('Succès', 'Dépense supprimée');
              onDeleted?.();
            } catch (e: any) {
              console.error('Delete failed:', e);
              Alert.alert('Erreur', e?.response?.data?.message || 'Échec de la suppression');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const getStatusConfig = (status: string) => {
    switch (status) {
      case ExpenseStatus.DRAFT:
        return { label: 'Brouillon', color: colors.slate500, bg: colors.slate100 };
      case ExpenseStatus.PENDING_APPROVAL:
        return { label: 'En attente d\'approbation', color: colors.warning, bg: colors.amber50 };
      case ExpenseStatus.VALIDATED:
        return { label: 'Validé', color: colors.success, bg: colors.green50 };
      case ExpenseStatus.REJECTED:
        return { label: 'Rejeté', color: colors.danger, bg: colors.red50 };
      default:
        return { label: status, color: colors.slate500, bg: colors.slate100 };
    }
  };

  const paymentMethodLabel = PAYMENT_METHODS.find(p => p.value === expense.paymentMethod)?.label || expense.paymentMethod;
  const statusConfig = getStatusConfig(expense.status);
  const canSubmit = expense.status === ExpenseStatus.DRAFT || expense.status === ExpenseStatus.REJECTED;
  // L'utilisateur ne peut approuver que s'il existe une notification 
  // pour cette dépense assignée spécifiquement à lui (logique identique à la version web)
  const hasAssignedNotification = approvalNotifications.some(
    n => n.expenseId === expense.id && n.assignedToUserId === user?.id
  );
  const canApprove = expense.status === ExpenseStatus.PENDING_APPROVAL && hasAssignedNotification;
  const canDelete = expense.status === ExpenseStatus.DRAFT;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton} activeOpacity={0.7}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Détail dépense</Text>
          {canDelete ? (
            <TouchableOpacity onPress={handleDelete} style={styles.deleteButton} activeOpacity={0.7}>
              <Text style={styles.deleteIcon}>🗑️</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.headerSpacer} />
          )}
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Main Info Card */}
          <View style={styles.mainCard}>
            <View style={styles.cardHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.reference}>{expense.reference}</Text>
                <Text style={styles.descriptionTitle}>{expense.description || expense.category}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
                <Text style={[styles.statusText, { color: statusConfig.color }]}>
                  {statusConfig.label}
                </Text>
              </View>
            </View>

            <Text style={styles.amount}>
              {expense.currency || 'USD'} {formatNumber(expense.amount)}
            </Text>

            <View style={styles.detailsGrid}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Date</Text>
                <Text style={styles.detailValue}>{expense.date}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Catégorie</Text>
                <Text style={styles.detailValue}>{expense.category}</Text>
              </View>
            </View>

            <View style={styles.detailsGrid}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Mode de paiement</Text>
                <Text style={styles.detailValue}>{paymentMethodLabel}</Text>
              </View>
              {expense.currentApprovalLevel > 0 && (
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Niveau d'approbation</Text>
                  <Text style={styles.detailValue}>{expense.currentApprovalLevel}</Text>
                </View>
              )}
            </View>
          </View>

          {/* Approval History Timeline */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Historique d'approbation</Text>
            
            {loadingHistory ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.loadingText}>Chargement...</Text>
              </View>
            ) : approvalHistory.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>Aucun historique d'approbation</Text>
              </View>
            ) : (
              <View style={styles.timelineContainer}>
                {approvalHistory.map((entry, index) => (
                  <View key={entry.id || `${entry.level}-${index}`} style={styles.timelineItem}>
                    <View style={styles.timelineLeft}>
                      <View style={[
                        styles.timelineDot,
                        { backgroundColor: entry.action === 'REJECTED' ? colors.danger : colors.success }
                      ]} />
                      {index < approvalHistory.length - 1 && <View style={styles.timelineLine} />}
                    </View>

                    <View style={styles.timelineCard}>
                      <View style={styles.timelineHeader}>
                        <View>
                          <Text style={styles.timelineLevel}>Niveau {entry.level}</Text>
                          <Text style={[
                            styles.timelineStatus,
                            { color: entry.action === 'REJECTED' ? colors.danger : colors.success }
                          ]}>
                            {entry.action === 'REJECTED' ? 'Rejeté' : 'Approuvé'}
                          </Text>
                        </View>
                        <Text style={styles.timelineDate}>
                          {new Date(entry.createdAt).toLocaleString('fr-FR', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </Text>
                      </View>

                      <View style={styles.timelineContent}>
                        <Text style={styles.timelineName}>{entry.userName}</Text>
                        <Text style={styles.timelineRole}>{entry.userRole}</Text>
                        {entry.comment && (
                          <View style={[
                            styles.commentBox,
                            { 
                              backgroundColor: entry.action === 'REJECTED' ? colors.red50 : colors.green50,
                              borderColor: entry.action === 'REJECTED' ? colors.red600 : colors.success,
                            }
                          ]}>
                            <Text style={[
                              styles.commentText,
                              { color: entry.action === 'REJECTED' ? colors.red800 : colors.slate700 }
                            ]}>{entry.comment}</Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Approve Comment (visible when can approve) */}
          {canApprove && (
            <View style={styles.section}>
              <Text style={styles.commentLabel}>Commentaire (optionnel)</Text>
              <TextInput
                style={styles.commentInput}
                value={approveComment}
                onChangeText={setApproveComment}
                placeholder="Ajouter un commentaire pour l'approbation..."
                placeholderTextColor={colors.slate400}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                editable={!loading}
              />
            </View>
          )}

          <View style={{ height: spacing.xxxl }} />
        </ScrollView>

        {/* Action Footer */}
        {(canSubmit || canApprove) && (
          <View style={styles.actionFooter}>
            {canSubmit && (
              <TouchableOpacity
                style={[styles.actionButton, styles.submitForApprovalButton, loading && styles.buttonDisabled]}
                onPress={handleSubmitForApproval}
                disabled={loading}
                activeOpacity={0.8}
              >
                {loading ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.submitForApprovalText}>📤 Soumettre pour approbation</Text>
                )}
              </TouchableOpacity>
            )}

            {canApprove && (
              <>
                <TouchableOpacity
                  style={[styles.actionButton, styles.rejectButton, loading && styles.buttonDisabled]}
                  onPress={() => setShowRejectModal(true)}
                  disabled={loading}
                  activeOpacity={0.8}
                >
                  <Text style={styles.rejectButtonText}>Rejeter</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.approveButton, loading && styles.buttonDisabled]}
                  onPress={handleApprove}
                  disabled={loading}
                  activeOpacity={0.8}
                >
                  {loading ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <Text style={styles.approveButtonText}>Approuver</Text>
                  )}
                </TouchableOpacity>
              </>
            )}
          </View>
        )}

        {/* Reject Modal */}
        <Modal
          visible={showRejectModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowRejectModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Rejeter la dépense</Text>
              <Text style={styles.modalSubtitle}>
                Veuillez indiquer la raison du rejet (obligatoire)
              </Text>
              <TextInput
                style={styles.modalInput}
                value={rejectComment}
                onChangeText={setRejectComment}
                placeholder="Raison du rejet..."
                placeholderTextColor={colors.slate400}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                autoFocus
              />
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancel}
                  onPress={() => {
                    setShowRejectModal(false);
                    setRejectComment('');
                  }}
                >
                  <Text style={styles.modalCancelText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalConfirm, loading && styles.buttonDisabled]}
                  onPress={handleReject}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color={colors.white} size="small" />
                  ) : (
                    <Text style={styles.modalConfirmText}>Confirmer le rejet</Text>
                  )}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  backButton: {
    padding: spacing.sm,
    marginLeft: -spacing.sm,
  },
  backIcon: {
    fontSize: fontSize.xxxl,
    color: colors.slate600,
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.slate900,
  },
  headerSpacer: {
    width: 40,
  },
  deleteButton: {
    padding: spacing.sm,
  },
  deleteIcon: {
    fontSize: fontSize.xl,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },
  mainCard: {
    backgroundColor: colors.white,
    padding: spacing.xl,
    borderRadius: borderRadius.xxl,
    ...commonStyles.shadow,
    marginBottom: spacing.xl,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
  },
  reference: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.slate400,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
  descriptionTitle: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.slate900,
  },
  statusBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    marginLeft: spacing.sm,
  },
  statusText: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  amount: {
    fontSize: fontSize.huge,
    fontWeight: '700',
    color: colors.slate900,
    marginBottom: spacing.xl,
  },
  detailsGrid: {
    flexDirection: 'row',
    gap: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
    marginTop: spacing.sm,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.slate400,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
  },
  detailValue: {
    fontSize: fontSize.base,
    fontWeight: '600',
    color: colors.slate900,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: fontSize.sm,
    fontWeight: '700',
    color: colors.slate900,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  loadingText: {
    marginTop: spacing.sm,
    color: colors.slate500,
    fontSize: fontSize.sm,
  },
  emptyState: {
    backgroundColor: colors.white,
    padding: spacing.xxxl,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: fontSize.sm,
    color: colors.slate400,
  },
  timelineContainer: {
    paddingLeft: spacing.lg,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: spacing.xl,
  },
  timelineLeft: {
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
    marginTop: spacing.sm,
  },
  timelineCard: {
    flex: 1,
    backgroundColor: colors.white,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.slate100,
    ...commonStyles.shadow,
  },
  timelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  timelineLevel: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.slate400,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  timelineStatus: {
    fontSize: fontSize.sm,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  timelineDate: {
    fontSize: fontSize.xs,
    color: colors.slate400,
  },
  timelineContent: {
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.slate50,
  },
  timelineName: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.slate900,
  },
  timelineRole: {
    fontSize: fontSize.xs,
    color: colors.slate500,
    marginTop: 2,
  },
  commentBox: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  commentText: {
    fontSize: fontSize.sm,
  },
  commentLabel: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.slate400,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  commentInput: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    fontSize: fontSize.sm,
    color: colors.slate900,
    minHeight: 80,
  },
  actionFooter: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
    flexDirection: 'row',
    padding: spacing.xl,
    gap: spacing.lg,
  },
  actionButton: {
    flex: 1,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  submitForApprovalButton: {
    backgroundColor: colors.primary,
    ...commonStyles.shadow,
  },
  submitForApprovalText: {
    color: colors.white,
    fontSize: fontSize.base,
    fontWeight: '700',
  },
  rejectButton: {
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.danger,
  },
  rejectButtonText: {
    color: colors.danger,
    fontSize: fontSize.base,
    fontWeight: '700',
  },
  approveButton: {
    backgroundColor: colors.success,
    ...commonStyles.shadow,
  },
  approveButtonText: {
    color: colors.white,
    fontSize: fontSize.base,
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  modalContent: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.xxl,
    padding: spacing.xl,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.slate900,
    marginBottom: spacing.sm,
  },
  modalSubtitle: {
    fontSize: fontSize.sm,
    color: colors.slate500,
    marginBottom: spacing.xl,
  },
  modalInput: {
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    fontSize: fontSize.sm,
    color: colors.slate900,
    minHeight: 100,
    marginBottom: spacing.xl,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  modalCancel: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    backgroundColor: colors.slate100,
  },
  modalCancelText: {
    fontSize: fontSize.base,
    fontWeight: '600',
    color: colors.slate600,
  },
  modalConfirm: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    backgroundColor: colors.danger,
  },
  modalConfirmText: {
    fontSize: fontSize.base,
    fontWeight: '700',
    color: colors.white,
  },
});

export default ExpenseDetail;
