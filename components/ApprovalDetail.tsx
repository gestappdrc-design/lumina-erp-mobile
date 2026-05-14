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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApprovalDocument, DocumentStatus } from '../types';
import api from '../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, spacing, borderRadius, fontSize, commonStyles } from '../styles';

interface ApprovalDetailProps {
  document: ApprovalDocument;
  onBack: () => void;
  onAction: (status: DocumentStatus, extraData?: any) => void;
}

const formatNumber = (value: number | undefined | null): string => {
  if (value === undefined || value === null || isNaN(value)) return '0.00';
  const num = Number(value);
  const parts = num.toFixed(2).split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
};

const ApprovalDetail: React.FC<ApprovalDetailProps> = ({ document: doc, onBack, onAction }) => {
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [fullDoc, setFullDoc] = useState<ApprovalDocument>(doc);
  const [loadingDetail, setLoadingDetail] = useState(true);

  // Charger le détail complet de la facture (avec items et prix)
  useEffect(() => {
    const loadDetail = async () => {
      try {
        setLoadingDetail(true);
        const resp = await api.get(`/invoices/${doc.id}`);
        const data = resp.data?.data;
        if (data) {
          // Mapper les items avec les bons noms de champs
          const mappedItems = (data.items || data.lines || []).map((item: any) => ({
            description: item.description || item.name || item.label || '',
            quantity: Number(item.quantity) || 0,
            price: Number(item.price) || Number(item.unitPrice) || Number(item.priceUnit) || Number(item.unit_price) || 0,
          }));

          setFullDoc({
            ...doc,
            ...data,
            type: 'Invoice',
            amount: data.total || doc.total,
            currency: doc.currency || 'USD',
            requestor: data.createdBy || doc.requestor,
            supplier: data.partnerName || doc.supplier,
            items: mappedItems,
          });
        }
      } catch (e) {
        console.error('Failed to load invoice detail:', e);
        // Garder le document original si l\'appel échoue
      } finally {
        setLoadingDetail(false);
      }
    };
    loadDetail();
  }, [doc.id]);

  const handleApprove = async () => {
    setLoading(true);
    try {
      const userStr = await AsyncStorage.getItem('@lumina_user');
      const user = userStr ? JSON.parse(userStr) : null;
      const userId = user?.id || '';
      const payload = { userId, comment };
      
      const res = await api.post(`/workflow/invoices/${doc.id}/approve`, payload);
      const data = res.data?.data || {};
      onAction(data.status || DocumentStatus.VALIDATED, data);
    } catch (e: any) {
      console.error('Approve failed', e);
      Alert.alert(
        'Erreur',
        e?.response?.data?.message || 'Échec de l\'approbation'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    if (!comment.trim()) {
      Alert.alert('Commentaire requis', 'Un commentaire est requis pour rejeter une facture');
      return;
    }

    setLoading(true);
    try {
      const userStr = await AsyncStorage.getItem('@lumina_user');
      const user = userStr ? JSON.parse(userStr) : null;
      const userId = user?.id || '';
      const payload = { userId, comment };
      
      const res = await api.post(`/workflow/invoices/${doc.id}/reject`, payload);
      const data = res.data?.data || {};
      onAction(DocumentStatus.DRAFT, data);
    } catch (e: any) {
      console.error('Reject failed', e);
      Alert.alert(
        'Erreur',
        e?.response?.data?.message || 'Échec du rejet'
      );
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'VALIDATED': return colors.success;
      case 'CANCELLED': return colors.danger;
      case 'DRAFT': return colors.slate500;
      default: return colors.warning;
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton} activeOpacity={0.7}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{doc.type}</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Content */}
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Main Info Card */}
          <View style={styles.mainCard}>
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.reference}>{fullDoc.reference}</Text>
                <Text style={styles.partnerName}>{fullDoc.supplier || fullDoc.requestor}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: colors.amber50 }]}>
                <Text style={[styles.statusText, { color: colors.warning }]}>PENDING</Text>
              </View>
            </View>
            
            <Text style={styles.amount}>
              {fullDoc.currency}{formatNumber(fullDoc.amount)}
            </Text>

            <View style={styles.detailsGrid}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Issue Date</Text>
                <Text style={styles.detailValue}>{fullDoc.date}</Text>
              </View>
              {fullDoc.dueDate && (
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Due Date</Text>
                  <Text style={styles.detailValue}>{fullDoc.dueDate}</Text>
                </View>
              )}
            </View>

            {fullDoc.description && (
              <View style={styles.descriptionSection}>
                <Text style={styles.detailLabel}>Description</Text>
                <Text style={styles.description}>{fullDoc.description}</Text>
              </View>
            )}
          </View>

          {/* Items Breakdown */}
          {loadingDetail ? (
            <View style={[styles.section, { alignItems: 'center', paddingVertical: 20 }]}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={{ color: colors.slate500, marginTop: 8 }}>Chargement des détails...</Text>
            </View>
          ) : fullDoc.items && fullDoc.items.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Breakdown</Text>
              <View style={styles.itemsCard}>
                {fullDoc.items.map((item, index) => (
                  <View 
                    key={index} 
                    style={[
                      styles.itemRow,
                      index !== fullDoc.items!.length - 1 && styles.itemRowBorder
                    ]}
                  >
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemDescription}>{item.description}</Text>
                      <Text style={styles.itemQuantity}>
                        {item.quantity} x {fullDoc.currency}{formatNumber(item.price)}
                      </Text>
                    </View>
                    <Text style={styles.itemTotal}>
                      {fullDoc.currency}{formatNumber(item.quantity * item.price)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* Approval History */}
          {fullDoc.approvalHistory && fullDoc.approvalHistory.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Historique d'approbation</Text>
              <View style={styles.timelineContainer}>
                {fullDoc.approvalHistory!.map((item, index) => {
                  const displayName = item.isRejection && item.approvedBy.includes('(by ')
                    ? item.approvedBy.match(/\(by (.+)\)/)?.[1] || item.approvedBy
                    : item.approvedBy;
                  
                  return (
                    <View key={`${item.level}-${item.approvedAt}`} style={styles.timelineItem}>
                      <View style={[
                        styles.timelineDot,
                        { backgroundColor: item.isRejection ? colors.danger : colors.success }
                      ]} />
                      <View style={styles.timelineCard}>
                        <View style={styles.timelineHeader}>
                          <View>
                            <Text style={styles.timelineLevel}>Niveau {item.level}</Text>
                            <Text style={[
                              styles.timelineStatus,
                              { color: item.isRejection ? colors.danger : colors.success }
                            ]}>
                              {item.isRejection ? 'Rejeté' : 'Approuvé'}
                            </Text>
                          </View>
                          <Text style={styles.timelineDate}>
                            {new Date(item.approvedAt).toLocaleString('fr-FR', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </Text>
                        </View>
                        <View style={styles.timelineContent}>
                          <Text style={styles.timelineName}>{displayName}</Text>
                          {item.isRejection && item.rejectionComment && (
                            <View style={styles.rejectionBox}>
                              <Text style={styles.rejectionText}>{item.rejectionComment}</Text>
                            </View>
                          )}
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* Comment Field */}
          <View style={styles.section}>
            <Text style={styles.commentLabel}>Internal Comment (Optional)</Text>
            <TextInput
              style={styles.commentInput}
              value={comment}
              onChangeText={setComment}
              placeholder="Add reasoning for approval/rejection..."
              placeholderTextColor={colors.slate400}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              editable={!loading}
            />
          </View>

          <View style={{ height: spacing.xxxl }} />
        </ScrollView>

        {/* Action Buttons */}
        <View style={styles.actionFooter}>
          <TouchableOpacity
            style={[styles.actionButton, styles.rejectButton, loading && styles.buttonDisabled]}
            onPress={handleReject}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color={colors.danger} />
            ) : (
              <Text style={[styles.actionButtonText, styles.rejectButtonText]}>Reject</Text>
            )}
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
              <Text style={[styles.actionButtonText, styles.approveButtonText]}>Approve</Text>
            )}
          </TouchableOpacity>
        </View>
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
  partnerName: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.slate900,
  },
  statusBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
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
    paddingTop: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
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
  descriptionSection: {
    paddingTop: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
    marginTop: spacing.lg,
  },
  description: {
    fontSize: fontSize.sm,
    color: colors.slate600,
    lineHeight: 20,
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
  itemsCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.slate100,
    overflow: 'hidden',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  itemRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.slate50,
  },
  itemInfo: {
    flex: 1,
  },
  itemDescription: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.slate800,
  },
  itemQuantity: {
    fontSize: fontSize.xs,
    color: colors.slate400,
    marginTop: 2,
  },
  itemTotal: {
    fontSize: fontSize.sm,
    fontWeight: '700',
    color: colors.slate900,
  },
  timelineContainer: {
    paddingLeft: spacing.lg,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: spacing.lg,
  },
  timelineDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginTop: spacing.xs,
    marginRight: spacing.md,
    borderWidth: 4,
    borderColor: colors.slate50,
  },
  timelineCard: {
    flex: 1,
    backgroundColor: colors.white,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.slate100,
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
  rejectionBox: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    backgroundColor: colors.red50,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.red600,
  },
  rejectionText: {
    fontSize: fontSize.xs,
    color: colors.red800,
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
    minHeight: 100,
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
  rejectButton: {
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.danger,
  },
  approveButton: {
    backgroundColor: colors.success,
    ...commonStyles.shadow,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  actionButtonText: {
    fontSize: fontSize.base,
    fontWeight: '700',
  },
  rejectButtonText: {
    color: colors.danger,
  },
  approveButtonText: {
    color: colors.white,
  },
});

export default ApprovalDetail;
