import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EXPENSE_CATEGORIES, PAYMENT_METHODS, PaymentMethod } from '../types';
import expenseService from '../services/expenseService';
import { colors, spacing, borderRadius, fontSize, commonStyles } from '../styles';

interface ExpenseFormProps {
  onBack: () => void;
  onCreated: () => void;
  editExpense?: {
    id: string;
    description: string;
    amount: number;
    category: string;
    date: string;
    paymentMethod: PaymentMethod;
  } | null;
}

const ExpenseForm: React.FC<ExpenseFormProps> = ({ onBack, onCreated, editExpense }) => {
  const [amount, setAmount] = useState(editExpense ? String(editExpense.amount) : '');
  const [description, setDescription] = useState(editExpense?.description || '');
  const [category, setCategory] = useState(editExpense?.category || EXPENSE_CATEGORIES[0]);
  const [date, setDate] = useState(editExpense?.date || new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(editExpense?.paymentMethod || 'cash');
  const [loading, setLoading] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showPaymentPicker, setShowPaymentPicker] = useState(false);

  const isEditing = !!editExpense;

  const handleSubmit = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Erreur', 'Veuillez saisir un montant valide');
      return;
    }
    if (!description.trim()) {
      Alert.alert('Erreur', 'Veuillez saisir une description');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        description: description.trim(),
        amount: parseFloat(amount),
        category,
        date,
        paymentMethod,
      };

      if (isEditing) {
        await expenseService.updateExpense(editExpense.id, payload);
      } else {
        await expenseService.createExpense(payload);
      }

      Alert.alert(
        '✅ Succès',
        isEditing ? 'Dépense modifiée avec succès' : 'Dépense créée avec succès',
        [{ text: 'OK', onPress: onCreated }]
      );
    } catch (e: any) {
      console.error('Failed to save expense:', e);
      Alert.alert(
        'Erreur',
        e?.response?.data?.message || 'Échec de l\'enregistrement de la dépense'
      );
    } finally {
      setLoading(false);
    }
  };

  const selectedPaymentLabel = PAYMENT_METHODS.find(p => p.value === paymentMethod)?.label || paymentMethod;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton} activeOpacity={0.7}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {isEditing ? 'Modifier la dépense' : 'Nouvelle dépense'}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Amount Card */}
          <View style={styles.amountCard}>
            <Text style={styles.fieldLabel}>MONTANT</Text>
            <View style={styles.amountRow}>
              <Text style={styles.currencySymbol}>$</Text>
              <TextInput
                style={styles.amountInput}
                value={amount}
                onChangeText={setAmount}
                placeholder="0.00"
                placeholderTextColor={colors.slate300}
                keyboardType="decimal-pad"
                editable={!loading}
              />
            </View>
          </View>

          {/* Details Card */}
          <View style={styles.formCard}>
            {/* Description */}
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>DESCRIPTION</Text>
              <TextInput
                style={styles.textInput}
                value={description}
                onChangeText={setDescription}
                placeholder="Ex: Taxi pour réunion client"
                placeholderTextColor={colors.slate400}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                editable={!loading}
              />
            </View>

            {/* Category */}
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>CATÉGORIE</Text>
              <TouchableOpacity
                style={styles.pickerButton}
                onPress={() => {
                  setShowCategoryPicker(!showCategoryPicker);
                  setShowPaymentPicker(false);
                }}
                activeOpacity={0.7}
                disabled={loading}
              >
                <Text style={styles.pickerText}>{category}</Text>
                <Text style={styles.pickerArrow}>{showCategoryPicker ? '▲' : '▼'}</Text>
              </TouchableOpacity>
              {showCategoryPicker && (
                <View style={styles.pickerDropdown}>
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.pickerOption,
                        cat === category && styles.pickerOptionSelected,
                      ]}
                      onPress={() => {
                        setCategory(cat);
                        setShowCategoryPicker(false);
                      }}
                    >
                      <Text style={[
                        styles.pickerOptionText,
                        cat === category && styles.pickerOptionTextSelected,
                      ]}>{cat}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* Date */}
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>DATE</Text>
              <TextInput
                style={styles.textInput}
                value={date}
                onChangeText={setDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.slate400}
                editable={!loading}
              />
            </View>

            {/* Payment Method */}
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>MODE DE PAIEMENT</Text>
              <TouchableOpacity
                style={styles.pickerButton}
                onPress={() => {
                  setShowPaymentPicker(!showPaymentPicker);
                  setShowCategoryPicker(false);
                }}
                activeOpacity={0.7}
                disabled={loading}
              >
                <Text style={styles.pickerText}>{selectedPaymentLabel}</Text>
                <Text style={styles.pickerArrow}>{showPaymentPicker ? '▲' : '▼'}</Text>
              </TouchableOpacity>
              {showPaymentPicker && (
                <View style={styles.pickerDropdown}>
                  {PAYMENT_METHODS.map((method) => (
                    <TouchableOpacity
                      key={method.value}
                      style={[
                        styles.pickerOption,
                        method.value === paymentMethod && styles.pickerOptionSelected,
                      ]}
                      onPress={() => {
                        setPaymentMethod(method.value);
                        setShowPaymentPicker(false);
                      }}
                    >
                      <Text style={[
                        styles.pickerOptionText,
                        method.value === paymentMethod && styles.pickerOptionTextSelected,
                      ]}>{method.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          </View>

          <View style={{ height: spacing.xxxl * 2 }} />
        </ScrollView>

        {/* Submit Button */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.submitButton, loading && styles.buttonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.submitButtonText}>
                {isEditing ? 'Enregistrer les modifications' : 'Créer la dépense'}
              </Text>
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
  amountCard: {
    backgroundColor: colors.white,
    padding: spacing.xl,
    borderRadius: borderRadius.xxl,
    ...commonStyles.shadow,
    marginBottom: spacing.xl,
    alignItems: 'center',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  currencySymbol: {
    fontSize: fontSize.huge,
    fontWeight: '700',
    color: colors.slate900,
    marginRight: spacing.sm,
  },
  amountInput: {
    fontSize: fontSize.huge + 8,
    fontWeight: '700',
    color: colors.slate900,
    minWidth: 120,
    textAlign: 'center',
    padding: 0,
  },
  formCard: {
    backgroundColor: colors.white,
    padding: spacing.xl,
    borderRadius: borderRadius.xxl,
    ...commonStyles.shadow,
    marginBottom: spacing.xl,
  },
  field: {
    marginBottom: spacing.xl,
  },
  fieldLabel: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.slate400,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  textInput: {
    backgroundColor: colors.slate50,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: fontSize.base,
    color: colors.slate900,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  pickerButton: {
    backgroundColor: colors.slate50,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  pickerText: {
    fontSize: fontSize.base,
    fontWeight: '600',
    color: colors.slate900,
  },
  pickerArrow: {
    fontSize: fontSize.xs,
    color: colors.slate400,
  },
  pickerDropdown: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: colors.slate200,
    overflow: 'hidden',
  },
  pickerOption: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate50,
  },
  pickerOptionSelected: {
    backgroundColor: colors.blue50,
  },
  pickerOptionText: {
    fontSize: fontSize.base,
    color: colors.slate700,
  },
  pickerOptionTextSelected: {
    color: colors.primary,
    fontWeight: '700',
  },
  footer: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
    padding: spacing.xl,
  },
  submitButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    ...commonStyles.shadow,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: colors.white,
    fontSize: fontSize.base,
    fontWeight: '700',
  },
});

export default ExpenseForm;
