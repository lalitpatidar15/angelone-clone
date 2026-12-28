import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors } from '../theme/colors';

export const DetailHeader = ({ navigation, title, right }: any) => (
  <View style={styles.header}>
    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
      <Text style={styles.backArrow}>←</Text>
    </TouchableOpacity>
    <Text style={styles.headerTitle} numberOfLines={1}>
      {title}
    </Text>
    {right ? <View style={styles.headerRight}>{right}</View> : null}
  </View>
);

export const DetailCard = ({ children, style }: any) => (
  <View style={[styles.card, style]}>{children}</View>
);

export const DetailRow = ({ label, value, onPress, last, valueColor }: any) => (
  <TouchableOpacity
    style={[styles.row, last && { borderBottomWidth: 0 }]}
    onPress={onPress}
    disabled={!onPress}
    activeOpacity={0.7}>
    <Text style={styles.rowLabel}>{label}</Text>
    <Text style={[styles.rowValue, valueColor ? { color: valueColor } : null]}>
      {value}
      {onPress ? ' ›' : ''}
    </Text>
  </TouchableOpacity>
);

export const PrimaryButton = ({ title, onPress, style, danger }: any) => (
  <TouchableOpacity
    style={[styles.primaryBtn, danger && { backgroundColor: '#d64545' }, style]}
    onPress={onPress}>
    <Text style={styles.primaryBtnText}>{title}</Text>
  </TouchableOpacity>
);

export const OutlineButton = ({ title, onPress, style }: any) => (
  <TouchableOpacity style={[styles.outlineBtn, style]} onPress={onPress}>
    <Text style={styles.outlineBtnText}>{title}</Text>
  </TouchableOpacity>
);

export const EmptyState = ({ icon, title, subtitle, children }: any) => (
  <View style={styles.empty}>
    {!!icon && <Text style={styles.emptyIcon}>{icon}</Text>}
    <Text style={styles.emptyTitle}>{title}</Text>
    {!!subtitle && <Text style={styles.emptySubtitle}>{subtitle}</Text>}
    {children}
  </View>
);

export const Chip = ({ label, active, onPress }: any) => (
  <TouchableOpacity style={[styles.chip, active && styles.chipActive]} onPress={onPress}>
    <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
  </TouchableOpacity>
);

export const Pill = ({ label, tone = 'green' }: any) => {
  const palette: Record<string, { bg: string; fg: string }> = {
    green: { bg: '#14342c', fg: '#4fd1c5' },
    gold: { bg: '#3a3020', fg: '#f5c542' },
    blue: { bg: '#1d2540', fg: '#8aa4ff' },
    red: { bg: '#3a1f22', fg: '#ff7b7b' },
    grey: { bg: '#252b37', fg: colors.secondaryText },
  };
  const p = palette[tone] || palette.green;
  return (
    <View style={[styles.pill, { backgroundColor: p.bg }]}>
      <Text style={[styles.pillText, { color: p.fg }]}>{label}</Text>
    </View>
  );
};

export const detailStyles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, paddingBottom: 40 },
  intro: { color: colors.secondaryText, fontSize: 13, lineHeight: 20, marginBottom: 16 },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: 'bold', marginTop: 10, marginBottom: 10 },
  note: { color: colors.secondaryText, fontSize: 12, lineHeight: 18, marginTop: 4, marginBottom: 12 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  bulletDot: { color: colors.accent, fontSize: 14, marginRight: 8, lineHeight: 20 },
  bulletText: { color: colors.text, fontSize: 13, lineHeight: 20, flex: 1 },
  disclaimer: { color: colors.secondaryText, fontSize: 11, lineHeight: 17, marginTop: 8, marginBottom: 20 },
});

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  backBtn: { paddingRight: 14 },
  backArrow: { color: colors.text, fontSize: 24 },
  headerTitle: { color: colors.text, fontSize: 20, fontWeight: 'bold', flex: 1 },
  headerRight: { marginLeft: 8 },

  card: {
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#252b37',
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#252b37',
  },
  rowLabel: { color: colors.text, fontSize: 14, flex: 1, paddingRight: 10 },
  rowValue: { color: colors.secondaryText, fontSize: 13, fontWeight: '600', maxWidth: '60%', textAlign: 'right' },

  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 12,
  },
  primaryBtnText: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  outlineBtn: {
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 12,
  },
  outlineBtnText: { color: colors.accent, fontSize: 13, fontWeight: 'bold' },

  empty: { alignItems: 'center', paddingTop: 50, paddingBottom: 20, paddingHorizontal: 16 },
  emptyIcon: { fontSize: 44, marginBottom: 16 },
  emptyTitle: { color: colors.text, fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 10 },
  emptySubtitle: { color: colors.secondaryText, fontSize: 13, textAlign: 'center', lineHeight: 20 },

  chip: {
    borderWidth: 1,
    borderColor: '#2c3342',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 10,
    marginBottom: 8,
  },
  chipActive: { borderColor: colors.accent, backgroundColor: '#1d2540' },
  chipText: { color: colors.secondaryText, fontSize: 13 },
  chipTextActive: { color: colors.accent, fontWeight: 'bold' },

  pill: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  pillText: { fontSize: 10, fontWeight: 'bold' },
});
