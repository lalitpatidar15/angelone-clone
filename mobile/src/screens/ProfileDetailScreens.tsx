import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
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
import AppIcon from '../components/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';
import { useSession } from '../store/SessionContext';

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

const PersonalDetailsScreen = ({ navigation }: any) => {
  const { token, user } = useSession();

  if (!token || !user) {
    return (
      <SAFE navigation={navigation} title="Personal Details">
        <EmptyState
          icon="👤"
          title="Not signed in"
          subtitle="Sign in with your Client ID to view the profile stored against your account on the server.">
          <OutlineButton title="SIGN IN" onPress={() => navigation.navigate('Login')} />
        </EmptyState>
      </SAFE>
    );
  }

  return (
    <SAFE navigation={navigation} title="Personal Details">
      <View style={styles.profileHero}>
        <View style={styles.heroAvatar}>
          <AppIcon name="👤" style={{ fontSize: 22 }} />
        </View>
        <Text style={styles.heroName}>{user.name}</Text>
        <Text style={styles.heroSub}>Client ID: {user.client_id || '—'}</Text>
        {!!user.status && (
          <View style={{ marginTop: 8 }}>
            <Pill label={String(user.status).toUpperCase()} tone="green" />
          </View>
        )}
      </View>

      <Text style={ds.sectionTitle}>Basic details</Text>
      <DetailCard>
        <DetailRow label="Full Name" value={user.name || '—'} />
        <DetailRow label="Client ID" value={user.client_id || '—'} />
        <DetailRow label="Mobile Number" value={user.phone ? `+91 ${user.phone}` : '—'} />
        <DetailRow label="Email" value={user.email || '—'} />
        <DetailRow label="Account status" value={user.status || '—'} last />
      </DetailCard>

      <Text style={ds.note}>
        Profile details shown here are stored on the server. PAN, date of birth and address are not
        captured in this build.
      </Text>

      <OutlineButton
        title="EDIT DETAILS"
        onPress={() =>
          Alert.alert(
            'Not submitted',
            'Profile updates are not submitted from the app in this build. Contact the administrator to update your details.',
          )
        }
      />
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                               DEMAT DETAILS                                */
/* -------------------------------------------------------------------------- */

const DematDetailsScreen = ({ navigation }: any) => {
  const { token, user } = useSession();

  if (!token || !user) {
    return (
      <SAFE navigation={navigation} title="Demat Details">
        <EmptyState
          icon="📁"
          title="Not signed in"
          subtitle="Sign in with your Client ID to view your demat account details.">
          <OutlineButton title="SIGN IN" onPress={() => navigation.navigate('Login')} />
        </EmptyState>
      </SAFE>
    );
  }

  return (
    <SAFE navigation={navigation} title="Demat Details">
      <DetailCard>
        <DetailRow label="DP Name" value="Angel One Limited" />
        <DetailRow label="Client ID" value={user.client_id || '—'} />
        <DetailRow
          label="Account status"
          value={user.status || '—'}
          valueColor="#4fd1c5"
          last
        />
      </DetailCard>
      <Text style={ds.note}>
        DP ID, nominee and linked bank details are not available from the server in this build.
      </Text>
      <PrimaryButton
        title="VIEW HOLDINGS"
        onPress={() => navigation.navigate('Main', { screen: 'Portfolio' })}
      />
      <OutlineButton
        title="DOWNLOAD DEMAT STATEMENT"
        onPress={() =>
          Alert.alert('Not available', 'Demat statement download is not available from the app in this build.')
        }
      />
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                              BANK ACCOUNTS                                 */
/* -------------------------------------------------------------------------- */

const BankAccountsScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Bank Accounts">
    <EmptyState
      icon="🏦"
      title="No bank accounts available from the server"
      subtitle="Bank account details are managed centrally by the administrator and are not exposed to the app in this build.">
      <OutlineButton
        title="CALL US"
        onPress={() => navigation.navigate('CallUs')}
      />
    </EmptyState>
    <Text style={ds.note}>
      Self-service bank account additions and edits are not submitted from the app in this build.
    </Text>
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                             MANAGE SEGMENTS                                */
/* -------------------------------------------------------------------------- */

const ManageSegmentsScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Manage Segments">
    <EmptyState
      icon="🧩"
      title="Segment status is not available from the server"
      subtitle="Your active trading segments (Equity, F&O, Commodity, Currency) are managed centrally by the administrator and are not exposed to the app in this build.">
      <OutlineButton title="CALL US" onPress={() => navigation.navigate('CallUs')} />
    </EmptyState>
    <Text style={ds.note}>
      Segment enable/disable requests are not submitted from the app in this build.
    </Text>
  </SAFE>
);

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
        <Pill label="NOT AVAILABLE" tone="grey" />
      </View>
    </DetailCard>
    <Text style={ds.note}>
      DDPI status is managed by the broker and is not available from the server in this build.
    </Text>

    <Text style={ds.sectionTitle}>About DDPI</Text>
    <DetailCard style={{ paddingVertical: 14 }}>
      {[
        'Sell your holdings instantly without entering TPIN',
        'No need to place a separate sell transaction via CDSL',
        'Faster settlement and instant credit of sale proceeds',
        'Available for eligible delivery holdings in your Demat account',
      ].map(b => (
        <View key={b} style={ds.bulletRow}>
          <Text style={ds.bulletDot}>•</Text>
          <Text style={ds.bulletText}>{b}</Text>
        </View>
      ))}
    </DetailCard>

    <OutlineButton
      title="MANAGE DDPI"
      onPress={() =>
        Alert.alert('Not submitted', 'DDPI changes are not submitted from the app in this build.')
      }
    />
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                                  MTF                                       */
/* -------------------------------------------------------------------------- */

const MTFDetailsScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="MTF">
    <DetailCard style={{ paddingVertical: 16 }}>
      <View style={styles.segmentRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.segmentTitle}>Margin Trading Facility</Text>
          <Text style={styles.segmentDesc}>Buy eligible stocks by paying a margin</Text>
        </View>
        <Pill label="NOT AVAILABLE" tone="grey" />
      </View>
    </DetailCard>
    <EmptyState
      icon="📈"
      title="MTF details are not available from the server"
      subtitle="Interest rate, eligible stock list and your MTF positions are managed centrally by the administrator and are not exposed to the app in this build.">
      <OutlineButton
        title="EXPLORE LIVE MARKET"
        onPress={() => navigation.navigate('Main', { screen: 'Watchlist' })}
      />
    </EmptyState>
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                            TRANSFER HOLDINGS                               */
/* -------------------------------------------------------------------------- */

const TransferHoldingsScreen = ({ navigation }: any) => {
  const { token, user } = useSession();
  return (
    <SAFE navigation={navigation} title="Transfer Holdings">
      <Text style={ds.intro}>Move holdings to any other Demat account</Text>
      <Text style={ds.sectionTitle}>From</Text>
      <DetailCard>
        <DetailRow
          label="Demat Account"
          value={token && user ? `Angel One • ${user.client_id || user.name}` : 'Not signed in'}
          last
        />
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
        onPress={() =>
          Alert.alert(
            'Not submitted',
            'Off-market transfer requests are not submitted from the app in this build.',
          )
        }
      />
      <Text style={ds.note}>
        You can transfer holdings via off-market transfer or through the closure-cum-transfer request
        form available in Account Opening Form.
      </Text>
    </SAFE>
  );
};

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
        Alert.alert(
          'Not available',
          'Account freeze requests are not submitted from the app in this build. Contact support to freeze your account.',
        )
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
        Alert.alert(
          'Not submitted',
          'Account closure requests are not submitted from the app in this build. Contact support to close your account.',
        )
      }
    />
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                               ENABLE ASBA                                  */
/* -------------------------------------------------------------------------- */

const EnableASBAScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Enable ASBA">
    <DetailCard style={{ paddingVertical: 16 }}>
      <View style={styles.segmentRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.segmentTitle}>ASBA Status</Text>
          <Text style={styles.segmentDesc}>Block funds in your account for delivery trades</Text>
        </View>
        <Pill label="NOT AVAILABLE" tone="grey" />
      </View>
    </DetailCard>
    <Text style={ds.intro}>
      Application Supported by Blocked Amount (ASBA) lets you place delivery buy orders by blocking
      funds in your bank account instead of debiting them immediately. Funds are debited only after
      the trade is settled.
    </Text>
    <PrimaryButton
      title="ENABLE ASBA"
      onPress={() =>
        Alert.alert(
          'Not submitted',
          'ASBA enablement is managed centrally and is not submitted from the app in this build.',
        )
      }
    />
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                           AUTHORISED PERSON                                */
/* -------------------------------------------------------------------------- */

const AuthorisedPersonScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Authorised Person">
    <EmptyState
      icon="🤝"
      title="Authorised person details are not available from the server"
      subtitle="Your authorised person is assigned by the broker and is not exposed to the app in this build.">
      <OutlineButton title="CALL US" onPress={() => navigation.navigate('CallUs')} />
    </EmptyState>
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
      subtitle="Pledging is not available from the app in this build.">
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
    <Text style={ds.intro}>View your MTF positions</Text>
    <EmptyState
      icon="📈"
      title="No MTF positions available from the server"
      subtitle="MTF buying power, interest rate and positions are managed centrally by the administrator and are not exposed to the app in this build.">
      <OutlineButton
        title="EXPLORE LIVE MARKET"
        onPress={() => navigation.navigate('Main', { screen: 'Watchlist' })}
      />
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
  heroName: { color: colors.text, fontSize: 17, fontWeight: 'bold' },
  heroSub: { color: colors.secondaryText, fontSize: 11, marginTop: 4 },

  segmentRow: { flexDirection: 'row', alignItems: 'center' },
  segmentTitle: { color: colors.text, fontSize: 13, fontWeight: '700' },
  segmentDesc: { color: colors.secondaryText, fontSize: 10, marginTop: 4 },

  input: {
    color: colors.text,
    fontSize: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#252b37',
  },

  warnTitle: { color: colors.text, fontSize: 14, fontWeight: 'bold', marginBottom: 8 },
  warnBody: { color: colors.secondaryText, fontSize: 11, lineHeight: 18 },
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
