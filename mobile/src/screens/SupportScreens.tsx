import React, { useRef, useState } from 'react';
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
  Chip,
  Pill,
  detailStyles as ds,
} from '../components/DetailUI';
import AppIcon from '../components/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';
import { useSession, useAccountData } from '../store/SessionContext';
import { useMarketData } from '../store/MarketDataContext';
import { fetchFunds, formatRupees } from '../api/account';

const SAFE = ({ navigation, title, right, children, scroll = true }: any) => (
  <SafeAreaView style={ds.page}>
    <StatusBar barStyle="light-content" />
    <DetailHeader navigation={navigation} title={title} right={right} />
    {scroll ? (
      <ScrollView contentContainerStyle={ds.content} showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
    ) : (
      <View style={{ flex: 1 }}>{children}</View>
    )}
  </SafeAreaView>
);

/* -------------------------------------------------------------------------- */
/*                                ASK ANGEL                                   */
/* -------------------------------------------------------------------------- */

const SUGGESTIONS = ['Top gainers today', 'How to buy stocks?', 'Explain Option Chain', 'Check my balance'];

const AskAngelScreen = ({ navigation }: any) => {
  const { user, token } = useSession();
  const { quotes } = useMarketData();
  const { data: funds, error: fundsError } = useAccountData(fetchFunds, []);
  const displayName = token && user ? user.name.split(/\s+/)[0] : 'there';

  const topGainers = Object.values(quotes || {})
    .filter((q: any) => q && typeof q.change_pct === 'number' && q.change_pct > 0 && q.ltp > 0)
    .sort((a: any, b: any) => b.change_pct - a.change_pct)
    .slice(0, 3);

  const botReply = (msg: string) => {
    const q = msg.toLowerCase();
    if (q.includes('gainer') || q.includes('top') || q.includes('mover')) {
      if (!topGainers.length) {
        return 'Top gainers are unavailable right now — live quotes have not loaded from the server yet.';
      }
      const parts = topGainers.map(
        (g: any) => `${g.symbol} +${Number(g.change_pct).toFixed(2)}% (₹${Number(g.ltp).toFixed(2)})`,
      );
      return `Live top gainers from server quotes: ${parts.join(', ')}. Tap any stock on Home to view details.`;
    }
    if (q.includes('buy') || q.includes('order')) {
      return 'To buy a stock: open the stock → tap BUY → choose Delivery or Intraday → enter quantity and price → Submit. You can track it under the Orders tab.';
    }
    if (q.includes('option') || q.includes('chain') || q.includes('f&o')) {
      return 'Option Chain shows CALL and PUT strikes for indices. Open Watchlist → Options, or tap Option Chain on any index to see ITM, ATM and OTM strikes.';
    }
    if (q.includes('balance') || q.includes('fund') || q.includes('money')) {
      if (!token) return 'Sign in with your Client ID to view your account balance.';
      if (fundsError) return 'Your balance is unavailable from the server right now.';
      if (!funds) return 'Your balance is loading from the server.';
      return `Your available funds are ${formatRupees(funds.funds_available)} (managed on the server).`;
    }
    if (q.includes('hello') || q.includes('hi')) {
      return `Hello ${displayName}! How can I help you with markets or your account today?`;
    }
    return "I can help with markets, orders, mutual funds and your account. Try asking 'Top gainers today' or 'How to buy stocks?'.";
  };

  const [messages, setMessages] = useState([
    {
      id: 1,
      from: 'bot',
      text: `Hi ${displayName}! I am Angel, a quick guide for markets, orders and your account.`,
    },
  ]);
  const [input, setInput] = useState('');
  const scrollRef = useRef<any>(null);

  const send = (preset?: string) => {
    const text = (preset !== undefined ? preset : input).trim();
    if (!text) return;
    setInput('');
    const userMsg = { id: Date.now(), from: 'user', text };
    setMessages(prev => [...prev, userMsg]);
    setTimeout(() => {
      setMessages(prev => [...prev, { id: Date.now() + 1, from: 'bot', text: botReply(text) }]);
    }, 350);
  };

  return (
    <SafeAreaView style={ds.page}>
      <StatusBar barStyle="light-content" />
      <DetailHeader
        navigation={navigation}
        title="Ask Angel"
        right={<Pill label="HELP" tone="blue" />}
      />

      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12 }}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>
        <Text style={styles.angelIntro}>Answers use live server data and app guidance</Text>
        {messages.map(m => (
          <View
            key={m.id}
            style={[styles.bubble, m.from === 'user' ? styles.userBubble : styles.botBubble]}>
            {m.from === 'bot' && <AppIcon name="✦" style={styles.botAvatar} />}
            <Text style={[styles.bubbleText, m.from === 'user' && { color: '#fff' }]}>{m.text}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.suggestionRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12 }}>
          {SUGGESTIONS.map(s => (
            <Chip key={s} label={s} onPress={() => send(s)} />
          ))}
        </ScrollView>
      </View>

      <View style={styles.chatInputRow}>
        <TextInput
          style={styles.chatInput}
          placeholder="Ask Angel anything..."
          placeholderTextColor={colors.secondaryText}
          value={input}
          onChangeText={setInput}
          onSubmitEditing={() => send()}
          returnKeyType="send"
        />
        <TouchableOpacity style={styles.sendBtn} onPress={() => send()}>
          <AppIcon name="➤" style={styles.sendBtnText} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

/* -------------------------------------------------------------------------- */
/*                                 CALL US                                    */
/* -------------------------------------------------------------------------- */

const CALL_OPTIONS = [
  { title: 'Toll Free', value: '1800 1020', desc: 'Available 24x7 for all customers', icon: '📞', cta: 'CALL NOW' },
  { title: 'Chargeable', value: '080 4710 8181', desc: 'For callers outside India', icon: '☎️', cta: 'CALL NOW' },
  { title: 'WhatsApp', value: '+91 91081 91081', desc: 'Chat with our support team', icon: '💬', cta: 'CHAT NOW' },
  { title: 'Email', value: 'support@angelone.in', desc: 'We usually reply within 24 hours', icon: '✉️', cta: 'WRITE TO US' },
];

const CallUsScreen = ({ navigation }: any) => {
  const { user, token } = useSession();
  const clientId = token && user?.client_id ? user.client_id : 'your Client ID';
  return (
    <SAFE navigation={navigation} title="Call Us">
      <Text style={ds.intro}>Contact our customer support team</Text>
      {CALL_OPTIONS.map(c => (
        <DetailCard key={c.title} style={{ paddingVertical: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <AppIcon name={c.icon} style={{ fontSize: 19, marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.contactLabel}>{c.title}</Text>
              <Text style={styles.contactValue}>{c.value}</Text>
              <Text style={styles.contactDesc}>{c.desc}</Text>
            </View>
          </View>
          <OutlineButton
            title={c.cta}
            onPress={() => Alert.alert(c.title, `Dial or message ${c.value} from your phone. In-app calling is not available.`)}
          />
        </DetailCard>
      ))}
      <Text style={ds.note}>
        For order-related queries, keep your Client ID ({clientId}) and order details ready.
      </Text>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                                COMMUNITY                                   */
/* -------------------------------------------------------------------------- */

const CHANNELS = [
  { name: 'WhatsApp Community', desc: 'Market updates and tips on WhatsApp', icon: '💬', bg: '#1fa855' },
  { name: 'Telegram Channel', desc: 'Daily market wrap and IPO updates', icon: '✈️', bg: '#229ed9' },
  { name: 'X (Twitter)', desc: 'Follow @AngelOne for the latest news', icon: '𝕏', bg: '#000000' },
  { name: 'YouTube', desc: 'Learning sessions and webinars', icon: '▶', bg: '#ff0000' },
  { name: 'Instagram', desc: 'Investing tips and community stories', icon: '📷', bg: '#d62976' },
  { name: 'LinkedIn', desc: 'Angel One news and careers', icon: 'in', bg: '#0a66c2' },
];

const CommunityScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Join the Angel One Community">
    <Text style={ds.intro}>
      Connect with fellow investors, learn from experts and stay updated with market news.
    </Text>
    {CHANNELS.map(ch => (
      <TouchableOpacity
        key={ch.name}
        style={styles.channelRow}
        onPress={() => Alert.alert('Community', `${ch.name} links are not configured in this build.`)}>
        <View style={[styles.channelIcon, { backgroundColor: ch.bg }]}>
          <AppIcon name={ch.icon} style={styles.channelIconText} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.channelName}>{ch.name}</Text>
          <Text style={styles.channelDesc}>{ch.desc}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={styles.channelJoin}>JOIN</Text><AppIcon name="chevronRight" size={14} color={StyleSheet.flatten(styles.channelJoin)?.color || colors.accent} /></View>
      </TouchableOpacity>
    ))}
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                              NOTIFICATIONS                                 */
/* -------------------------------------------------------------------------- */

const NotificationsScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Notifications">
    <EmptyState
      icon="🔔"
      title="Notifications unavailable"
      subtitle="The server does not provide a notifications feed, so no alerts or offers are shown here."
    />
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                              REFER AND EARN                                */
/* -------------------------------------------------------------------------- */

const ReferAndEarnScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Refer & Earn">
    <EmptyState
      icon="🎁"
      title="Referrals unavailable"
      subtitle="Referral programs and rewards are not managed by the server."
    />
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                            REWARDS AND OFFERS                              */
/* -------------------------------------------------------------------------- */

const RewardsOffersScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Rewards and Offers">
    <EmptyState
      icon="🎁"
      title="No offers from server"
      subtitle="Rewards and offers are not managed by the server."
    />
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                                 FEEDBACK                                   */
/* -------------------------------------------------------------------------- */

const FEEDBACK_TOPICS = ['App experience', 'Order placement', 'Customer support', 'Other'];

const FeedbackScreen = ({ navigation }: any) => {
  const [rating, setRating] = useState(0);
  const [topic, setTopic] = useState('App experience');
  const [text, setText] = useState('');

  return (
    <SAFE navigation={navigation} title="Share Feedback">
      <Text style={styles.feedbackQuestion}>How would you rate your experience?</Text>
      <View style={styles.starsRow}>
        {[1, 2, 3, 4, 5].map(n => (
          <TouchableOpacity key={n} onPress={() => setRating(n)} style={{ padding: 4 }}>
            <AppIcon
              name="star"
              size={24}
              color={n <= rating ? '#f5c542' : colors.secondaryText}
              style={styles.star}
            />
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.ratingHint}>{rating === 0 ? 'Tap a star to rate' : `${rating} / 5`}</Text>

      <Text style={ds.sectionTitle}>What is your feedback about?</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {FEEDBACK_TOPICS.map(t => (
          <Chip key={t} label={t} active={topic === t} onPress={() => setTopic(t)} />
        ))}
      </View>

      <Text style={ds.sectionTitle}>Tell us more</Text>
      <TextInput
        style={styles.feedbackInput}
        placeholder="Share your thoughts with us..."
        placeholderTextColor={colors.secondaryText}
        multiline
        value={text}
        onChangeText={setText}
      />

      <PrimaryButton
        title="SUBMIT FEEDBACK"
        onPress={() => {
          if (rating === 0) {
            Alert.alert('Feedback', 'Please select a rating first.');
            return;
          }
          Alert.alert(
            'Feedback not submitted',
            'The server does not have a feedback endpoint, so your feedback was not sent.',
          );
        }}
      />
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                                  RATE US                                   */
/* -------------------------------------------------------------------------- */

const RateUsScreen = ({ navigation }: any) => {
  const [rating, setRating] = useState(0);
  return (
    <SAFE navigation={navigation} title="Rate Us">
      <View style={{ alignItems: 'center', paddingVertical: 30 }}>
        <AppIcon name="⭐" style={{ fontSize: 48 }} />
        <Text style={styles.rateTitle}>Enjoying Angel One?</Text>
        <Text style={styles.rateSub}>Your rating helps us improve your experience</Text>
        <View style={styles.starsRow}>
          {[1, 2, 3, 4, 5].map(n => (
            <TouchableOpacity key={n} onPress={() => setRating(n)} style={{ padding: 4 }}>
              <AppIcon
                name="star"
                size={24}
                color={n <= rating ? '#f5c542' : colors.secondaryText}
                style={styles.star}
              />
            </TouchableOpacity>
          ))}
        </View>
      </View>
      <PrimaryButton
        title="RATE ON PLAY STORE"
        onPress={() => Alert.alert('Rate Us', 'Play Store rating is not available in this build.')}
      />
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                           FORGOT PIN / AUTH EXTRAS                         */
/* -------------------------------------------------------------------------- */

const ForgotPinScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Forgot Login PIN?">
    <EmptyState
      icon="🔒"
      title="Reset your Login PIN with OTP"
      subtitle="Verify your registered mobile number or Client ID with an OTP, then set a new 4-digit Login PIN."
    />
    <PrimaryButton title="LOGIN WITH MOBILE OTP" onPress={() => navigation.navigate('Login')} />
  </SAFE>
);

const ChangeMobileScreen = ({ navigation }: any) => {
  const { user, token } = useSession();
  const current = token && user ? (user.phone || user.client_id || '—') : '—';
  return (
    <SAFE navigation={navigation} title="Change Mobile Number">
      <DetailCard>
        <DetailRow label="Current Mobile Number" value={String(current)} last />
      </DetailCard>
      <EmptyState
        icon="📱"
        title="Changing mobile not available"
        subtitle="The server does not support updating your registered mobile number."
      />
    </SAFE>
  );
};

const SwitchAccountScreen = ({ navigation }: any) => {
  const { user, token, logout } = useSession();
  const name = token && user ? user.name : 'Not signed in';
  const initials =
    token && user
      ? user.name
          .split(/\s+/)
          .map(w => w[0])
          .join('')
          .slice(0, 2)
          .toUpperCase()
      : '--';
  const meta = token && user ? `${user.phone || '—'} • ${user.client_id || '—'}` : 'Sign in to continue';
  return (
    <SAFE navigation={navigation} title="Switch Account">
      <DetailCard style={{ paddingVertical: 14 }}>
        <View style={styles.accountRow}>
          <View style={styles.accountAvatar}>
            <Text style={styles.accountAvatarText}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.accountName}>{name}</Text>
            <Text style={styles.accountMeta}>{meta}</Text>
          </View>
          {token && <Pill label="ACTIVE" tone="green" />}
        </View>
      </DetailCard>
      <TouchableOpacity
        style={styles.accountRow}
        onPress={() => navigation.navigate(token ? 'Main' : 'Login')}
        activeOpacity={0.8}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ color: colors.accent, fontSize: 13, fontWeight: '600' }}>
            {token ? `Continue as ${name}` : 'Sign in'}
          </Text>
          <AppIcon name="arrowRight" size={14} color={colors.accent} style={{ marginLeft: 6 }} />
        </View>
      </TouchableOpacity>
      <OutlineButton
        title="+  ADD ANOTHER ACCOUNT"
        onPress={() => {
          logout();
          navigation.navigate('Login');
        }}
      />
      <Text style={ds.note}>Accounts are authenticated by the server with OTP and a 4-digit Login PIN.</Text>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                                  STYLES                                    */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  /* Ask Angel */
  angelIntro: { color: colors.secondaryText, fontSize: 11, marginBottom: 14 },
  bubble: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12, maxWidth: '88%' },
  botBubble: {
    backgroundColor: '#1b1f28',
    borderRadius: 14,
    borderTopLeftRadius: 4,
    padding: 12,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#252b37',
  },
  userBubble: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    borderTopRightRadius: 4,
    padding: 12,
    alignSelf: 'flex-end',
    marginLeft: 'auto',
  },
  botAvatar: { color: '#9d9dff', fontSize: 14, marginRight: 8 },
  bubbleText: { color: colors.text, fontSize: 11, lineHeight: 18, flexShrink: 1 },
  suggestionRow: { paddingVertical: 6, borderTopWidth: 1, borderTopColor: '#1b1f28' },
  chatInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingBottom: 12,
    paddingTop: 4,
  },
  chatInput: {
    flex: 1,
    backgroundColor: '#1b1f28',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#2c3342',
    color: colors.text,
    paddingHorizontal: 16,
    paddingVertical: 11,
    fontSize: 12,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  sendBtnText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },

  /* Call us */
  contactLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 3 },
  contactValue: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  contactDesc: { color: colors.secondaryText, fontSize: 10, marginTop: 3 },

  /* Community */
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#252b37',
    padding: 14,
    marginBottom: 10,
  },
  channelIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  channelIconText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  channelName: { color: colors.text, fontSize: 13, fontWeight: '600' },
  channelDesc: { color: colors.secondaryText, fontSize: 10, marginTop: 3 },
  channelJoin: { color: colors.accent, fontSize: 10, fontWeight: 'bold', marginLeft: 8 },

  /* Notifications */
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, paddingTop: 4 },
  notifCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#252b37',
    padding: 14,
    marginBottom: 10,
  },
  notifIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#20242e',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  notifTitle: { color: colors.text, fontSize: 12, fontWeight: '700', flexShrink: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent, marginLeft: 8 },
  notifBody: { color: colors.secondaryText, fontSize: 10, lineHeight: 16, marginTop: 4 },
  notifTime: { color: colors.secondaryText, fontSize: 10, marginTop: 6 },

  /* Refer & Earn */
  referHero: {
    alignItems: 'center',
    backgroundColor: '#2b2a5e',
    borderRadius: 14,
    paddingVertical: 24,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  referHeroTitle: { color: colors.text, fontSize: 19, fontWeight: 'bold', marginTop: 10 },
  referHeroSub: { color: '#c9c8e8', fontSize: 11, marginTop: 6 },
  statRow: { flexDirection: 'row', marginBottom: 8 },
  statCard: {
    flex: 1,
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    padding: 12,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#252b37',
  },
  statLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 6 },
  statValue: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  codeBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.accent,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 14,
    backgroundColor: '#1d2540',
  },
  codeText: { color: colors.text, fontSize: 15, fontWeight: 'bold', letterSpacing: 2 },
  codeCopy: { color: colors.accent, fontSize: 11, fontWeight: 'bold' },

  /* Offers */
  offerTitle: { color: colors.text, fontSize: 13, fontWeight: '700' },
  offerDesc: { color: colors.secondaryText, fontSize: 10, lineHeight: 16, marginTop: 4 },
  offerExpiry: { color: '#f5c542', fontSize: 10, marginTop: 6 },

  /* Feedback */
  feedbackQuestion: { color: colors.text, fontSize: 14, fontWeight: '600', marginTop: 6, marginBottom: 12 },
  starsRow: { flexDirection: 'row', justifyContent: 'center', marginVertical: 8 },
  star: { color: '#3a4152', fontSize: 31, marginHorizontal: 6 },
  ratingHint: { color: colors.secondaryText, fontSize: 10, textAlign: 'center', marginBottom: 14 },
  feedbackInput: {
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2c3342',
    color: colors.text,
    padding: 14,
    minHeight: 110,
    textAlignVertical: 'top',
    fontSize: 12,
    marginBottom: 16,
  },

  /* Rate us */
  rateTitle: { color: colors.text, fontSize: 19, fontWeight: 'bold', marginTop: 14 },
  rateSub: { color: colors.secondaryText, fontSize: 11, marginTop: 8 },

  /* Auth extras */
  fieldLabel: { color: colors.text, fontSize: 11, fontWeight: '600', marginBottom: 8, marginTop: 6 },
  fieldInput: {
    backgroundColor: '#1b1f28',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2c3342',
    color: colors.text,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 13,
    marginBottom: 20,
  },
  accountRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  accountAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#3b2c35',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  accountAvatarText: { color: '#e84c4c', fontSize: 13, fontWeight: 'bold' },
  accountName: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  accountMeta: { color: colors.secondaryText, fontSize: 10, marginTop: 3 },
});

export {
  AskAngelScreen,
  CallUsScreen,
  CommunityScreen,
  NotificationsScreen,
  ReferAndEarnScreen,
  RewardsOffersScreen,
  FeedbackScreen,
  RateUsScreen,
  ForgotPinScreen,
  ChangeMobileScreen,
  SwitchAccountScreen,
};
