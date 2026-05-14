import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApprovalDocument } from '../types';
import { colors, spacing, borderRadius, fontSize, commonStyles } from '../styles';

interface InvoiceHistoryProps {
  document: ApprovalDocument;
  onBack: () => void;
}

const InvoiceHistory: React.FC<InvoiceHistoryProps> = ({ document: doc, onBack }) => {
  const history = (doc.approvalHistory || []);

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
          <Text style={styles.headerTitle}>Historique d'approbation</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Invoice Info Card */}
          <View style={styles.infoCard}>
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.reference}>{doc.reference}</Text>
                <Text style={styles.partnerName}>{doc.supplier || doc.requestor}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(doc.status) }]}>
                <Text style={styles.statusText}>{doc.status}</Text>
              </View>
            </View>
            
            <Text style={styles.amount}>
              {doc.currency}{doc.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </Text>

            <View style={styles.detailsGrid}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Date</Text>
                <Text style={styles.detailValue}>{doc.date}</Text>
              </View>
              {doc.dueDate && (
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Due Date</Text>
                  <Text style={styles.detailValue}>{doc.dueDate}</Text>
                </View>
              )}
            </View>
          </View>

          {/* Approval History Timeline */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Workflow d'approbation</Text>
            
            {history.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>Aucun historique d'approbation disponible</Text>
              </View>
            ) : (
              <View style={styles.timelineContainer}>
                {history.map((item, index) => {
                  const displayName = item.isRejection && item.approvedBy.includes('(by ')
                    ? item.approvedBy.match(/\(by (.+)\)/)?.[1] || item.approvedBy
                    : item.approvedBy;
                  
                  return (
                    <View key={`${item.level}-${item.approvedAt}`} style={styles.timelineItem}>
                      <View style={styles.timelineLeft}>
                        <View style={[
                          styles.timelineDot,
                          { backgroundColor: item.isRejection ? colors.danger : colors.success }
                        ]} />
                        {index < history.length - 1 && <View style={styles.timelineLine} />}
                      </View>
                      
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
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </Text>
                        </View>
                        
                        <View style={styles.timelineContent}>
                          <Text style={styles.timelineName}>{displayName}</Text>
                          <Text style={styles.timelineId}>ID: {item.approvedById.substring(0, 8)}...</Text>
                          
                          {item.isRejection && item.rejectionComment && (
                            <View style={styles.rejectionBox}>
                              <Text style={styles.rejectionLabel}>Raison du rejet</Text>
                              <Text style={styles.rejectionText}>{item.rejectionComment}</Text>
                            </View>
                          )}
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          <View style={{ height: spacing.xxxl }} />
        </ScrollView>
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
  infoCard: {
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
    color: colors.white,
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
  timelineId: {
    fontSize: fontSize.xs,
    color: colors.slate500,
    marginTop: spacing.xs,
  },
  rejectionBox: {
    marginTop: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.red50,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.red600,
  },
  rejectionLabel: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.red600,
    marginBottom: spacing.xs,
  },
  rejectionText: {
    fontSize: fontSize.sm,
    color: colors.red800,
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
});

export default InvoiceHistory;
