import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Alert,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';

const SOCIALS = [
  { label: '📷', bg: '#d62976' },
  { label: '𝕏', bg: '#000000' },
  { label: '▶', bg: '#ff0000' },
  { label: 'f', bg: '#1877f2' },
  { label: 'in', bg: '#0a66c2' },
];

const AccountScreen = ({ navigation }: any) => {
  const notAvailable = (title: string, message: string) => Alert.alert(title, message);

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Profile</Text>
        <TouchableOpacity
          style={styles.editIconContainer}
          onPress={() => navigation.navigate('Notifications')}>
          <Text style={styles.editIcon}>🔔</Text>
          <View style={styles.bellDot} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile summary */}
        <View style={styles.profileSection}>
          <View style={styles.profileInfo}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>👤</Text>
            </View>
            <View>
              <Text style={styles.name}>ANKIT PATIDAR</Text>
              <View style={styles.clientIdContainer}>
                <Text style={styles.clientId}>
                  Client ID  <Text style={styles.clientIdValue}>A483704</Text>
                </Text>
                <Text style={styles.copyIcon}>📋</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Quick actions */}
        <View style={styles.quickActions}>
          <ActionItem
            title="Personal Details"
            icon="🪪"
            onPress={() => navigation.navigate('PersonalDetails')}
          />
          <ActionItem
            title="Refer & Earn ₹2250"
            icon="🤝"
            onPress={() => navigation.navigate('ReferAndEarn')}
          />
          <ActionItem
            title="Demat Details"
            icon="💼"
            onPress={() => navigation.navigate('DematDetails')}
          />
          <ActionItem title="Reports" icon="📄" onPress={() => navigation.navigate('DownloadReports')} />
        </View>

        {/* Authorised person */}
        <Text style={styles.subHeading}>Know Your Authorised Person ⓘ</Text>
        <View style={styles.adSection}>
          <View style={styles.adHeader}>
            <View style={styles.adAvatar}>
              <Text style={styles.adAvatarText}>LV</Text>
            </View>
            <Text style={styles.adTitle}>LADANI VISH...</Text>
            <View style={styles.goldBadge}>
              <Text style={styles.goldBadgeText}>GOLD +PLUS</Text>
            </View>
          </View>
          <View style={styles.adStats}>
            <View style={styles.adStatItem}>
              <Text style={styles.adStatValue}>22</Text>
              <Text style={styles.adStatLabel}>Reviews</Text>
            </View>
            <View style={styles.adStatItem}>
              <Text style={styles.adStatValue}>4.4/5</Text>
              <Text style={styles.adStatLabel}>Ratings</Text>
            </View>
            <View style={styles.adStatItem}>
              <Text style={styles.adStatValue}>Partner for</Text>
              <Text style={styles.adStatLabel}>6Y</Text>
            </View>
          </View>
          <View style={styles.adFooter}>
            <TouchableOpacity onPress={() => navigation.navigate('AuthorisedPerson')}>
              <Text style={styles.callBtnText}>CALL</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('Feedback')}>
              <Text style={styles.ratingLink}>ADD A RATING</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Manage Account */}
        <View style={styles.sectionHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Manage Account</Text>
            <Text style={styles.sectionSubtitle}>Update account preferences</Text>
          </View>
          <Text style={styles.arrowIcon}>^</Text>
        </View>
        <MenuItem
          title="Bank Accounts"
          subtitle="Add or edit bank details"
          icon="🏦"
          onPress={() => navigation.navigate('BankAccounts')}
        />
        <MenuItem
          title="Quick Sell (DDPI)"
          badge="Active"
          subtitle="Sell stocks instantly without TPIN"
          icon="⚡"
          onPress={() => navigation.navigate('QuickSellDDPI')}
        />
        <MenuItem
          title="Manage Segments"
          subtitle="Manage Equity, Commodity, F&O Segments"
          icon="🎯"
          onPress={() => navigation.navigate('ManageSegments')}
        />
        <MenuItem
          title="MTF"
          badge="Active"
          subtitle="Increase your buying power up to 4x"
          icon="📈"
          onPress={() => navigation.navigate('MTFDetails')}
        />
        <MenuItem
          title="Transfer Holdings"
          subtitle="Move holdings to any other Demat account"
          icon="🔄"
          onPress={() => navigation.navigate('TransferHoldings')}
        />
        <MenuItem
          title="Freeze Account"
          subtitle="Temporarily block trading and investing"
          icon="🛡️"
          onPress={() => navigation.navigate('FreezeAccount')}
        />
        <MenuItem
          title="Close Demat & Trading Account"
          subtitle="Permanently close your account"
          icon="🗑️"
          onPress={() => navigation.navigate('CloseAccount')}
        />
        <MenuItem
          title="Enable ASBA"
          subtitle="Block funds in your account for delivery trades"
          icon="📑"
          onPress={() => navigation.navigate('EnableASBA')}
        />

        {/* Requests & forms */}
        <MenuItem
          title="Track Requests"
          subtitle="View your profile modification requests"
          icon=""
          hideIcon
          onPress={() => navigation.navigate('TrackRequests')}
        />
        <MenuItem
          title="Account Opening Form"
          subtitle="Download your signed form"
          icon=""
          hideIcon
          onPress={() => navigation.navigate('AccountOpeningForm')}
        />
        <MenuItem
          title="Brokerage Charges"
          subtitle="Current Plan: iTrade Premier Plus"
          icon=""
          hideIcon
          rightPill="Upgrade to Pro Plus"
          onPress={() => navigation.navigate('BrokerageCharges')}
        />

        {/* Help and Support */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { flex: 1 }]}>Help and Support</Text>
          <Text style={styles.arrowIcon}>^</Text>
        </View>
        <MenuItem
          title="Ask Angel"
          subtitle="Get 24x7 chat support, powered by AI"
          icon="💬"
          onPress={() => navigation.navigate('AskAngel')}
        />
        <MenuItem
          title="Call Us"
          subtitle="Contact our customer support team"
          icon="📞"
          onPress={() => navigation.navigate('CallUs')}
        />

        {/* Settings / About */}
        <View style={styles.simpleList}>
          <SimpleRow title="Settings" onPress={() => navigation.navigate('Settings')} />
          <SimpleRow title="About Us" onPress={() => navigation.navigate('AboutUs')} />
          <SimpleRow
            title="Join the Angel One Community"
            onPress={() => navigation.navigate('Community')}
          />
          <View style={styles.followRow}>
            <Text style={styles.followLabel}>Follow Us</Text>
            <View style={styles.socialRow}>
              {SOCIALS.map(s => (
                <TouchableOpacity
                  key={s.bg}
                  style={[styles.socialCircle, { backgroundColor: s.bg }]}
                  onPress={() => navigation.navigate('Community')}>
                  <Text style={styles.socialText}>{s.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <SimpleRow
            title="Rate Us"
            onPress={() => navigation.navigate('RateUs')}
          />
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={() => navigation.navigate('Login')}>
          <Text style={styles.logoutText}>Log Out</Text>
          <Text style={styles.arrowIcon}>›</Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>App Version 126.11.1 (1504)</Text>
        <View style={{ height: 70 }} />
      </ScrollView>

      <TouchableOpacity
        style={styles.getHelpBtn}
        onPress={() => navigation.navigate('AskAngel')}>
        <Text style={styles.getHelpText}>❓ GET HELP</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

const ActionItem = ({ title, icon, onPress }: any) => (
  <TouchableOpacity style={styles.actionItem} onPress={onPress}>
    <Text style={styles.actionIcon}>{icon}</Text>
    <Text style={styles.actionTitle}>{title}</Text>
  </TouchableOpacity>
);

const MenuItem = ({ title, subtitle, icon, badge, hideIcon, rightPill, onPress }: any) => (
  <TouchableOpacity style={styles.menuItem} onPress={onPress}>
    <View style={styles.menuLeft}>
      {!hideIcon && <Text style={styles.menuIcon}>{icon}</Text>}
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={styles.menuTitle}>{title}</Text>
          {!!badge && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          )}
        </View>
        <Text style={styles.menuSubtitle}>{subtitle}</Text>
      </View>
    </View>
    {!!rightPill && (
      <View style={styles.rightPill}>
        <Text style={styles.rightPillText}>{rightPill}</Text>
      </View>
    )}
    <Text style={[styles.arrowIcon, { marginLeft: 8 }]}>›</Text>
  </TouchableOpacity>
);

const SimpleRow = ({ title, onPress }: any) => (
  <TouchableOpacity style={styles.simpleRow} onPress={onPress}>
    <Text style={styles.simpleRowText}>{title}</Text>
    <Text style={styles.arrowIcon}>›</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  backArrow: { color: colors.text, fontSize: 24, marginRight: 16 },
  title: { color: colors.text, fontSize: 20, fontWeight: 'bold', flex: 1 },
  editIconContainer: { padding: 6 },
  editIcon: { fontSize: 20 },
  bellDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.error,
  },
  content: { flex: 1 },

  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 18,
    backgroundColor: '#181b24',
    justifyContent: 'space-between',
  },
  profileInfo: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#2b3550',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  avatarText: { fontSize: 20 },
  name: { color: colors.text, fontSize: 18, fontWeight: 'bold' },
  clientIdContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  clientId: { color: colors.secondaryText, fontSize: 13 },
  clientIdValue: { color: colors.text, fontWeight: 'bold' },
  copyIcon: { marginLeft: 8, fontSize: 12 },
  arrowIcon: { color: colors.secondaryText, fontSize: 18 },

  quickActions: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 8, paddingVertical: 10 },
  actionItem: {
    width: '46%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1b1f28',
    margin: '2%',
    paddingHorizontal: 14,
    paddingVertical: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#252b37',
  },
  actionIcon: { fontSize: 18, marginRight: 10 },
  actionTitle: { color: colors.text, fontSize: 13, fontWeight: '500', flex: 1 },

  subHeading: { color: colors.text, fontSize: 15, fontWeight: 'bold', paddingHorizontal: 16, marginTop: 8, marginBottom: 10 },
  adSection: {
    backgroundColor: '#1b1f28',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#252b37',
  },
  adHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  adAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#4c5fd5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  adAvatarText: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  adTitle: { color: colors.text, fontSize: 15, fontWeight: 'bold', flex: 1 },
  goldBadge: { backgroundColor: '#3a3020', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16 },
  goldBadgeText: { color: '#f5c542', fontSize: 12, fontWeight: 'bold' },
  adStats: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 14 },
  adStatItem: { alignItems: 'center' },
  adStatValue: { color: colors.text, fontSize: 13, fontWeight: '600' },
  adStatLabel: { color: colors.secondaryText, fontSize: 12, marginTop: 2 },
  adFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#252b37',
    paddingTop: 12,
  },
  callBtnText: { color: colors.accent, fontWeight: 'bold', fontSize: 13 },
  ratingLink: { color: colors.accent, fontWeight: 'bold', fontSize: 13 },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 8,
    backgroundColor: '#181b24',
    marginTop: 8,
  },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: 'bold' },
  sectionSubtitle: { color: colors.secondaryText, fontSize: 12, marginTop: 3 },

  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#1b1f28',
  },
  menuLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  menuIcon: { fontSize: 20, marginRight: 14, width: 26, textAlign: 'center' },
  menuTitle: { color: colors.text, fontSize: 15, fontWeight: '600' },
  menuSubtitle: { color: colors.secondaryText, fontSize: 12, marginTop: 3 },
  badge: { backgroundColor: '#14342c', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginLeft: 8 },
  badgeText: { color: '#4fd1c5', fontSize: 10, fontWeight: 'bold' },
  rightPill: {
    backgroundColor: '#f5c542',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  rightPillText: { color: '#1b1f28', fontSize: 11, fontWeight: 'bold' },

  simpleList: { marginTop: 8, backgroundColor: '#181b24' },
  simpleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 17,
    borderBottomWidth: 1,
    borderBottomColor: '#232833',
  },
  simpleRowText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  followRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#232833',
  },
  followLabel: { color: colors.text, fontSize: 15, fontWeight: '600' },
  socialRow: { flexDirection: 'row' },
  socialCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  socialText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },

  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 18,
    marginTop: 10,
    backgroundColor: '#181b24',
  },
  logoutText: { color: colors.text, fontSize: 16, fontWeight: 'bold' },
  versionText: { color: colors.secondaryText, textAlign: 'center', paddingVertical: 24, fontSize: 12 },
  getHelpBtn: {
    position: 'absolute',
    bottom: 18,
    alignSelf: 'center',
    backgroundColor: colors.accent,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 26,
  },
  getHelpText: { color: colors.text, fontWeight: 'bold', fontSize: 13 },
});

export default AccountScreen;
