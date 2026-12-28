import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { colors } from '../theme/colors';
import {
  DetailHeader,
  DetailCard,
  DetailRow,
  PrimaryButton,
  OutlineButton,
  EmptyState,
  Pill,
  detailStyles as ds,
} from '../components/DetailUI';

const SAFE = ({ navigation, title, right, children }: any) => (
  <SafeAreaView style={ds.page}>
    <StatusBar barStyle="light-content" />
    <DetailHeader navigation={navigation} title={title} right={right} />
    <ScrollView contentContainerStyle={ds.content} showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  </SafeAreaView>
);

/* -------------------------------------------------------------------------- */
/*                             PERSONAL DETAILS                               */
/* -------------------------------------------------------------------------- */

const PersonalDetailsScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Personal Details">
    <View style={styles.profileHero}>
      <View style={styles.heroAvatar}>
        <Text style={{ fontSize: 26 }}>👤</Text>
      </View>
      <Text style={styles.heroName}>ANKIT PATIDAR</Text>
      <Text style={styles.heroSub}>Client ID: A483704</Text>
      <View style={{ marginTop: 8 }}>
        <Pill label="KYC VERIFIED" tone="green" />
      </View>
    </View>

    <Text style={ds.sectionTitle}>Basic details</Text>
    <DetailCard>
      <DetailRow label="Full Name" value="ANKIT PATIDAR" />
      <DetailRow label="PAN" value="ABCDE1234F" />
      <DetailRow label="Date of Birth" value="12 Aug 1996" />
      <DetailRow label="Mobile Number" value="+91 7470360436" />
      <DetailRow label="Email" value="ankit.patidar@example.com" last />
    </DetailCard>

    <Text style={ds.sectionTitle}>Address</Text>
    <DetailCard>
      <DetailRow label="Address" value="21, Vijay Nagar, Indore, Madhya Pradesh 452001" />
      <DetailRow label="Permanent Address" value="Same as above" last />
    </DetailCard>

    <OutlineButton
      title="EDIT DETAILS"
      onPress={() => Alert.alert('Edit Details', 'To update your personal details, raise a modification request.')}
    />
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                               DEMAT DETAILS                                */
/* -------------------------------------------------------------------------- */

const DematDetailsScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Demat Details">
    <DetailCard>
      <DetailRow label="DP Name" value="Angel One Limited" />
      <DetailRow label="DP ID" value="12081600" />
      <DetailRow label="Client ID" value="A483704" />
      <DetailRow label="Demat Status" value="Active" valueColor="#4fd1c5" />
      <DetailRow label="Nominee" value="Registered" />
      <DetailRow label="Linked Bank" value="HDFC Bank ••••4521" last />
    </DetailCard>
    <PrimaryButton title="VIEW HOLDINGS" onPress={() => navigation.navigate('Main', { screen: 'Portfolio' })} />
    <OutlineButton
      title="DOWNLOAD DEMAT STATEMENT"
      onPress={() => Alert.alert('Download', 'Demat statement will be sent to your registered email.')}
    />
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                              BANK ACCOUNTS                                 */
/* -------------------------------------------------------------------------- */

const BANKS = [
  { bank: 'HDFC Bank', account: '••••4521', ifsc: 'HDFC0001234', upi: 'ankit@okhdfc', primary: true },
  { bank: 'ICICI Bank', account: '••••8890', ifsc: 'ICIC0004567', upi: 'ankit@okicici', primary: false },
];

const BankAccountsScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Bank Accounts">
    <Text style={ds.intro}>Add or edit bank details</Text>
    {BANKS.map(b => (
      <DetailCard key={b.bank}>
        <View style={styles.bankHeader}>
          <View style={styles.bankIcon}>
            <Text style={{ fontSize: 18 }}>🏦</Text>
          </View>
          <Text style={styles.bankName}>{b.bank}</Text>
          {b.primary && <Pill label="PRIMARY" tone="gold" />}
        </View>
        <DetailRow label="Account Number" value={b.account} />
        <DetailRow label="IFSC" value={b.ifsc} />
        <DetailRow label="UPI ID" value={b.upi} last />
      </DetailCard>
    ))}
    <OutlineButton
      title="+  ADD BANK ACCOUNT"
      onPress={() => Alert.alert('Add Bank Account', 'Verify your new bank account with a penny drop.')}
    />
    <Text style={ds.note}>
      Primary bank account is used for fund withdrawals and payouts. Payouts are processed to the
      primary account only.
    </Text>
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                             MANAGE SEGMENTS                                */
/* -------------------------------------------------------------------------- */

const INITIAL_SEGMENTS = [
  { key: 'Equity', desc: 'Delivery, Intraday and MTF', active: true },
  { key: 'F&O', desc: 'Futures & Options on NSE and BSE', active: true },
  { key: 'Commodity', desc: 'MCX Commodity futures & options', active: true },
  { key: 'Currency', desc: 'Currency derivatives on NSE', active: false },
];

const ManageSegmentsScreen = ({ navigation }: any) => {
  const [segments, setSegments] = useState(INITIAL_SEGMENTS);
  const toggle = (key: string) =>
    setSegments(prev => prev.map(s => (s.key === key ? { ...s, active: !s.active } : s)));

  return (
    <SAFE navigation={navigation} title="Manage Segments">
      <Text style={ds.intro}>Manage Equity, Commodity, F&O Segments</Text>
      {segments.map(s => (
        <DetailCard key={s.key} style={{ paddingVertical: 14 }}>
          <View style={styles.segmentRow}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.segmentTitle}>{s.key}</Text>
                <View style={{ marginLeft: 8 }}>
                  <Pill label={s.active ? 'Active' : 'Inactive'} tone={s.active ? 'green' : 'grey'} />
                </View>
              </View>
              <Text style={styles.segmentDesc}>{s.desc}</Text>
            </View>
            <TouchableOpacity
              style={[styles.segmentToggle, s.active && styles.segmentToggleOn]}
              onPress={() => {
                toggle(s.key);
                Alert.alert('Segments', `${s.key} segment will be ${s.active ? 'disabled' : 'enabled'} after OTP verification.`);
              }}>
              <Text style={[styles.segmentToggleText, s.active && { color: '#4fd1c5' }]}>
                {s.active ? 'DISABLE' : 'ENABLE'}
              </Text>
            </TouchableOpacity>
          </View>
        </DetailCard>
      ))}
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                           QUICK SELL (DDPI)                                */
/* -------------------------------------------------------------------------- */

const QuickSellDDPIScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Quick Sell (DDPI)">
    <DetailCard style={{ paddingVertical: 16 }}>
      <View style={styles.segmentRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.segmentTitle}>DDPI Status</Text>
          <Text style={styles.segmentDesc}>Sell stocks instantly without TPIN</Text>
        </View>
        <Pill label="Active" tone="green" />
      </View>
    </DetailCard>

    <Text style={ds.sectionTitle}>Benefits</Text>
    <DetailCard style={{ paddingVertical: 14 }}>
      {[
        'Sell your holdings instantly without entering TPIN',
        'No need to place a separate sell transaction via CDSL',
        'Faster settlement and instant credit of sale proceeds',
        'Available for all delivery holdings in your Demat account',
      ].map(b => (
        <View key={b} style={ds.bulletRow}>
          <Text style={ds.bulletDot}>•</Text>
          <Text style={ds.bulletText}>{b}</Text>
        </View>
      ))}
    </DetailCard>

    <OutlineButton
      title="MANAGE DDPI"
      onPress={() => Alert.alert('DDPI', 'DDPI is already active for your Demat account.')}
    />
    <Text style={ds.note}>
      DDPI (Demat Debit and Pledge Instruction) authorises Angel One to debit shares from your
      Demat account for sell transactions executed by you.
    </Text>
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                                  MTF                                       */
/* -------------------------------------------------------------------------- */

const MTF_STOCKS = [
  { symbol: 'POLYCAB', price: '₹7,590.50', change: '+₹281.50 (+3.85%)', up: true },
  { symbol: 'TITAN', price: '₹4,834.50', change: '+₹166.10 (+3.56%)', up: true },
  { symbol: 'HCLTECH', price: '₹1,542.10', change: '+₹42.10 (+2.80%)', up: true },
];

const MTFDetailsScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="MTF">
    <DetailCard style={{ paddingVertical: 16 }}>
      <View style={styles.segmentRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.segmentTitle}>Margin Trading Facility</Text>
          <Text style={styles.segmentDesc}>Increase your buying power up to 4x</Text>
        </View>
        <Pill label="Active" tone="green" />
      </View>
    </DetailCard>

    <View style={styles.statRow}>
      <View style={styles.statCard}>
        <Text style={styles.statLabel}>Interest</Text>
        <Text style={styles.statValue}>12.99%</Text>
        <Text style={styles.statSub}>per annum</Text>
      </View>
      <View style={styles.statCard}>
        <Text style={styles.statLabel}>Buying power</Text>
        <Text style={styles.statValue}>Up to 4x</Text>
        <Text style={styles.statSub}>on eligible stocks</Text>
      </View>
    </View>

    <Text style={ds.sectionTitle}>Eligible stocks</Text>
    <DetailCard>
      {MTF_STOCKS.map((s, i) => (
        <TouchableOpacity
          key={s.symbol}
          style={[styles.stockRow, i === MTF_STOCKS.length - 1 && { borderBottomWidth: 0 }]}
          onPress={() =>
            navigation.navigate('StockDetail', {
              symbol: s.symbol,
              exchange: 'NSE',
              price: s.price,
              change: s.change,
              up: s.up,
            })
          }>
          <Text style={styles.stockSymbol}>{s.symbol}</Text>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: '#2fd6a3', fontSize: 14, fontWeight: '700' }}>{s.price}</Text>
            <Text style={{ color: colors.secondaryText, fontSize: 11, marginTop: 2 }}>{s.change}</Text>
          </View>
        </TouchableOpacity>
      ))}
    </DetailCard>
    <Text style={ds.note}>
      Interest is charged only on the funded amount and is billed monthly. You can repay anytime to
      reduce interest.
    </Text>
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                            TRANSFER HOLDINGS                               */
/* -------------------------------------------------------------------------- */

const TransferHoldingsScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Transfer Holdings">
    <Text style={ds.intro}>Move holdings to any other Demat account</Text>
    <Text style={ds.sectionTitle}>From</Text>
    <DetailCard>
      <DetailRow label="Demat Account" value="Angel One • A483704" last />
    </DetailCard>

    <Text style={ds.sectionTitle}>To</Text>
    <DetailCard style={{ paddingVertical: 6 }}>
      <TextInput
        style={styles.input}
        placeholder="Enter target Demat account (16 digits)"
        placeholderTextColor={colors.secondaryText}
        keyboardType="number-pad"
      />
      <TextInput
        style={styles.input}
        placeholder="Select stock / ISIN"
        placeholderTextColor={colors.secondaryText}
      />
      <TextInput
        style={styles.input}
        placeholder="Quantity"
        placeholderTextColor={colors.secondaryText}
        keyboardType="number-pad"
      />
    </DetailCard>

    <PrimaryButton
      title="INITIATE TRANSFER"
      onPress={() => Alert.alert('Transfer Initiated', 'Your transfer request will be processed in T+1 working day.')}
    />
    <Text style={ds.note}>
      You can transfer holdings via off-market transfer or through the closure-cum-transfer request
      form available in Account Opening Form.
    </Text>
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                              FREEZE ACCOUNT                                */
/* -------------------------------------------------------------------------- */

const FreezeAccountScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Freeze Account">
    <DetailCard style={{ paddingVertical: 16 }}>
      <Text style={styles.warnTitle}>Temporarily block trading and investing</Text>
      <Text style={styles.warnBody}>
        Freezing your account prevents any new orders, modifications or cancellations until you
        unfreeze it.
      </Text>
    </DetailCard>

    <DetailCard style={{ paddingVertical: 14 }}>
      {[
        'No new buy or sell orders will be accepted',
        'Existing holdings and positions remain safe',
        'You can unfreeze anytime using OTP verification',
      ].map(b => (
        <View key={b} style={ds.bulletRow}>
          <Text style={ds.bulletDot}>•</Text>
          <Text style={ds.bulletText}>{b}</Text>
        </View>
      ))}
    </DetailCard>

    <PrimaryButton
      danger
      title="FREEZE ACCOUNT"
      onPress={() =>
        Alert.alert('Freeze Account', 'Are you sure you want to freeze your account?', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'FREEZE', style: 'destructive', onPress: () => Alert.alert('Account Frozen', 'Your account has been frozen.') },
        ])
      }
    />
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                           CLOSE DEMAT ACCOUNT                              */
/* -------------------------------------------------------------------------- */

const CloseAccountScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Close Demat & Trading Account">
    <DetailCard style={{ paddingVertical: 16 }}>
      <Text style={styles.warnTitle}>Permanently close your account</Text>
      <Text style={styles.warnBody}>
        This action is irreversible. Your Demat and Trading account with Angel One will be closed
        permanently.
      </Text>
    </DetailCard>

    <Text style={ds.sectionTitle}>Before you close your account</Text>
    <DetailCard style={{ paddingVertical: 14 }}>
      {[
        'Sell or transfer all your holdings and clear pending positions',
        'Ensure there are no pending orders or unsettled dues',
        'Withdraw your available trading balance',
        'Download your statements and reports for your records',
      ].map(b => (
        <View key={b} style={ds.bulletRow}>
          <Text style={ds.bulletDot}>•</Text>
          <Text style={ds.bulletText}>{b}</Text>
        </View>
      ))}
    </DetailCard>

    <PrimaryButton
      danger
      title="REQUEST ACCOUNT CLOSURE"
      onPress={() =>
        Alert.alert('Close Account', 'Do you really want to close your Demat & Trading account?', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'CLOSE ACCOUNT', style: 'destructive', onPress: () => Alert.alert('Request Submitted', 'Your closure request has been submitted.') },
        ])
      }
    />
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                               ENABLE ASBA                                  */
/* -------------------------------------------------------------------------- */

const EnableASBAScreen = ({ navigation }: any) => {
  const [enabled, setEnabled] = useState(false);
  return (
    <SAFE navigation={navigation} title="Enable ASBA">
      <DetailCard style={{ paddingVertical: 16 }}>
        <View style={styles.segmentRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.segmentTitle}>ASBA Status</Text>
            <Text style={styles.segmentDesc}>Block funds in your account for delivery trades</Text>
          </View>
          <Pill label={enabled ? 'Active' : 'Not enabled'} tone={enabled ? 'green' : 'grey'} />
        </View>
      </DetailCard>
      <Text style={ds.intro}>
        Application Supported by Blocked Amount (ASBA) lets you place delivery buy orders by blocking
        funds in your bank account instead of debiting them immediately. Funds are debited only after
        the trade is settled.
      </Text>
      <PrimaryButton
        title={enabled ? 'DISABLE ASBA' : 'ENABLE ASBA'}
        onPress={() => {
          setEnabled(!enabled);
          Alert.alert('ASBA', `ASBA has been ${enabled ? 'disabled' : 'enabled'} for your account.`);
        }}
      />
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                           AUTHORISED PERSON                                */
/* -------------------------------------------------------------------------- */

const AuthorisedPersonScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Authorised Person">
    <DetailCard style={{ padding: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
        <View style={styles.apAvatar}>
          <Text style={styles.apAvatarText}>LV</Text>
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.apName}>LADANI VISHAL</Text>
          <Text style={styles.apRole}>Authorised Person</Text>
        </View>
        <Pill label="GOLD +PLUS" tone="gold" />
      </View>

      <View style={styles.statRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>22</Text>
          <Text style={styles.statSub}>Reviews</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>4.4/5</Text>
          <Text style={styles.statSub}>Ratings</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>6Y</Text>
          <Text style={styles.statSub}>Partner for</Text>
        </View>
      </View>
    </DetailCard>

    <DetailCard>
      <DetailRow label="Partner since" value="2020" />
      <DetailRow label="Location" value="Indore, Madhya Pradesh" />
      <DetailRow label="Languages" value="English, Hindi, Gujarati" />
      <DetailRow label="SEBI Reg. No." value="INZ000161534" last />
    </DetailCard>

    <View style={{ flexDirection: 'row' }}>
      <PrimaryButton
        title="CALL"
        style={{ flex: 1, marginRight: 8 }}
        onPress={() => Alert.alert('Call', 'Connecting you to your authorised person...')}
      />
      <PrimaryButton
        title="ADD A RATING"
        style={{ flex: 1, marginLeft: 8 }}
        onPress={() => navigation.navigate('Feedback')}
      />
    </View>
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                            PLEDGE HOLDINGS                                 */
/* -------------------------------------------------------------------------- */

const PledgeHoldingsScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Pledge Holdings">
    <Text style={ds.intro}>
      Pledge stocks or mutual funds you hold to increase trading balance
    </Text>
    <DetailCard style={{ paddingVertical: 14 }}>
      {[
        'Get up to 70% of holdings value as trading balance',
        'Pledge eligible stocks and mutual funds in a few taps',
        'No need to sell your investments to meet margin requirements',
      ].map(b => (
        <View key={b} style={ds.bulletRow}>
          <Text style={ds.bulletDot}>•</Text>
          <Text style={ds.bulletText}>{b}</Text>
        </View>
      ))}
    </DetailCard>
    <EmptyState
      icon="🔗"
      title="No holdings available to pledge"
      subtitle="Buy stocks or mutual funds to pledge them and increase your trading balance.">
      <OutlineButton
        title="VIEW HOLDINGS"
        onPress={() => navigation.navigate('Main', { screen: 'Portfolio' })}
      />
    </EmptyState>
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                            PAY LATER (MTF)                                 */
/* -------------------------------------------------------------------------- */

const PayLaterMTFScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Pay Later (MTF)">
    <Text style={ds.intro}>View and analyse your MTF stocks</Text>
    <View style={styles.statRow}>
      <View style={styles.statCard}>
        <Text style={styles.statLabel}>MTF Buying Power</Text>
        <Text style={styles.statValue}>₹0.00</Text>
      </View>
      <View style={styles.statCard}>
        <Text style={styles.statLabel}>Interest Rate</Text>
        <Text style={styles.statValue}>12.99%</Text>
        <Text style={styles.statSub}>per annum</Text>
      </View>
    </View>
    <EmptyState
      icon="📈"
      title="No MTF positions yet"
      subtitle="Buy eligible stocks with Pay Later (MTF) to see them here.">
      <OutlineButton title="EXPLORE MTF STOCKS" onPress={() => navigation.navigate('MTFDetails')} />
    </EmptyState>
  </SAFE>
);

const styles = StyleSheet.create({
  profileHero: { alignItems: 'center', paddingVertical: 18 },
  heroAvatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#2b3550',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  heroName: { color: colors.text, fontSize: 20, fontWeight: 'bold' },
  heroSub: { color: colors.secondaryText, fontSize: 13, marginTop: 4 },

  bankHeader: { flexDirection: 'row', alignItems: 'center', paddingTop: 14, paddingBottom: 4 },
  bankIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1d2540',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  bankName: { color: colors.text, fontSize: 16, fontWeight: 'bold', flex: 1 },

  segmentRow: { flexDirection: 'row', alignItems: 'center' },
  segmentTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  segmentDesc: { color: colors.secondaryText, fontSize: 12, marginTop: 4 },
  segmentToggle: {
    borderWidth: 1,
    borderColor: '#2c3342',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginLeft: 10,
  },
  segmentToggleOn: { borderColor: '#1f5a4e', backgroundColor: '#122a26' },
  segmentToggleText: { color: colors.secondaryText, fontSize: 11, fontWeight: 'bold' },

  statRow: { flexDirection: 'row', marginBottom: 6 },
  statCard: {
    flex: 1,
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    padding: 14,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#252b37',
    alignItems: 'flex-start',
  },
  statLabel: { color: colors.secondaryText, fontSize: 12, marginBottom: 6 },
  statValue: { color: colors.text, fontSize: 18, fontWeight: 'bold' },
  statSub: { color: colors.secondaryText, fontSize: 11, marginTop: 3 },

  stockRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#252b37',
  },
  stockSymbol: { color: colors.text, fontSize: 15, fontWeight: '600' },

  input: {
    color: colors.text,
    fontSize: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#252b37',
  },

  warnTitle: { color: colors.text, fontSize: 16, fontWeight: 'bold', marginBottom: 8 },
  warnBody: { color: colors.secondaryText, fontSize: 13, lineHeight: 20 },

  apAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#4c5fd5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  apAvatarText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  apName: { color: colors.text, fontSize: 17, fontWeight: 'bold' },
  apRole: { color: colors.secondaryText, fontSize: 12, marginTop: 3 },
});

export {
  PersonalDetailsScreen,
  DematDetailsScreen,
  BankAccountsScreen,
  ManageSegmentsScreen,
  QuickSellDDPIScreen,
  MTFDetailsScreen,
  TransferHoldingsScreen,
  FreezeAccountScreen,
  CloseAccountScreen,
  EnableASBAScreen,
  AuthorisedPersonScreen,
  PledgeHoldingsScreen,
  PayLaterMTFScreen,
};
