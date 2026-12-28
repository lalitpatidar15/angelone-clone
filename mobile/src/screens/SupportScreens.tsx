import React, { useRef, useState } from 'react';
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
  Chip,
  Pill,
  detailStyles as ds,
} from '../components/DetailUI';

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

const botReply = (msg: string) => {
  const q = msg.toLowerCase();
  if (q.includes('gainer') || q.includes('top') || q.includes('mover')) {
    return "Today's top gainers: POLYCAB +3.85% (₹7,590.50), TITAN +3.56% (₹4,834.50) and HCLTECH (+2.80%). Tap any stock on Home to view details.";
  }
  if (q.includes('buy') || q.includes('order')) {
    return 'To buy a stock: open the stock → tap BUY → choose Delivery, Intraday or MTF → enter quantity and price → Submit. You can track it under the Orders tab.';
  }
  if (q.includes('option') || q.includes('chain') || q.includes('f&o')) {
    return 'Option Chain shows CALL and PUT strikes for NIFTY and SENSEX. Open Watchlist → Options, or tap Option Chain on any index to see ITM, ATM and OTM strikes.';
  }
  if (q.includes('balance') || q.includes('fund') || q.includes('money')) {
    return 'Your trading balance is ₹0.00. Go to Account → Add Funds to add money instantly via UPI or Net Banking.';
  }
  if (q.includes('hello') || q.includes('hi')) {
    return 'Hello Ankit! How can I help you with markets or your account today?';
  }
  return "I can help with markets, orders, mutual funds and your account. Try asking 'Top gainers today' or 'How to buy stocks?'.";
};

const AskAngelScreen = ({ navigation }: any) => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      from: 'bot',
      text: 'Hi Ankit! I am Angel, your AI market assistant. Ask me anything about markets, orders or your account.',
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
        right={<Pill label="AI" tone="blue" />}
      />

      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12 }}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>
        <Text style={styles.angelIntro}>Get 24x7 chat support, powered by AI</Text>
        {messages.map(m => (
          <View
            key={m.id}
            style={[styles.bubble, m.from === 'user' ? styles.userBubble : styles.botBubble]}>
            {m.from === 'bot' && <Text style={styles.botAvatar}>✦</Text>}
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
          <Text style={styles.sendBtnText}>➤</Text>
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

const CallUsScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Call Us">
    <Text style={ds.intro}>Contact our customer support team</Text>
    {CALL_OPTIONS.map(c => (
      <DetailCard key={c.title} style={{ paddingVertical: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ fontSize: 22, marginRight: 12 }}>{c.icon}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.contactLabel}>{c.title}</Text>
            <Text style={styles.contactValue}>{c.value}</Text>
            <Text style={styles.contactDesc}>{c.desc}</Text>
          </View>
        </View>
        <OutlineButton
          title={c.cta}
          onPress={() => Alert.alert(c.title, `Connecting you to ${c.value}...`)}
        />
      </DetailCard>
    ))}
    <Text style={ds.note}>
      For order-related queries, keep your Client ID (A483704) and order details ready.
    </Text>
  </SAFE>
);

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
        onPress={() => Alert.alert('Community', `Opening ${ch.name}...`)}>
        <View style={[styles.channelIcon, { backgroundColor: ch.bg }]}>
          <Text style={styles.channelIconText}>{ch.icon}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.channelName}>{ch.name}</Text>
          <Text style={styles.channelDesc}>{ch.desc}</Text>
        </View>
        <Text style={styles.channelJoin}>JOIN ›</Text>
      </TouchableOpacity>
    ))}
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                              NOTIFICATIONS                                 */
/* -------------------------------------------------------------------------- */

const INITIAL_NOTIFICATIONS = [
  { id: 1, category: 'Alerts', icon: '📈', title: 'NIFTY crossed 26,000', body: 'NIFTY is up 0.46% at 26,041.10. Tap to view the index chart.', time: '2 min ago', read: false },
  { id: 2, category: 'Offers', icon: '🎁', title: 'Rewards and Offers', body: 'You have 1 new reward waiting for you. Claim it now!', time: '1 hr ago', read: false },
  { id: 3, category: 'Alerts', icon: '🔔', title: 'Price alert: POLYCAB', body: 'POLYCAB moved +3.85% and is trading at ₹7,590.50.', time: '3 hrs ago', read: true },
  { id: 4, category: 'Orders', icon: '📋', title: 'No pending orders', body: 'You have no pending orders today. Place a new order from any stock page.', time: 'Yesterday', read: true },
  { id: 5, category: 'Offers', icon: '💹', title: 'Save more with Pro Plus', body: 'Free AMC for 10Y and MTF at 12.99%. Upgrade to Pro Plus.', time: 'Yesterday', read: true },
  { id: 6, category: 'Alerts', icon: '📰', title: 'Stocks in the News', body: 'IIFL Finance ratings reaffirmed by Crisis Ratings.', time: '2 days ago', read: true },
];

const NotificationsScreen = ({ navigation }: any) => {
  const [items, setItems] = useState(INITIAL_NOTIFICATIONS);
  const [filter, setFilter] = useState('All');
  const filters = ['All', 'Alerts', 'Orders', 'Offers'];
  const visible = items.filter(n => filter === 'All' || n.category === filter);

  return (
    <SAFE
      navigation={navigation}
      title="Notifications"
      scroll={false}
      right={
        <TouchableOpacity onPress={() => setItems(prev => prev.map(n => ({ ...n, read: true })))}>
          <Text style={{ color: colors.accent, fontSize: 12, fontWeight: 'bold' }}>Mark all read</Text>
        </TouchableOpacity>
      }>
      <View style={styles.filterRow}>
        {filters.map(f => (
          <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
        ))}
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 30 }}>
        {visible.map(n => (
          <TouchableOpacity
            key={n.id}
            style={styles.notifCard}
            onPress={() => setItems(prev => prev.map(x => (x.id === n.id ? { ...x, read: true } : x)))}>
            <View style={styles.notifIcon}>
              <Text style={{ fontSize: 18 }}>{n.icon}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.notifTitle} numberOfLines={1}>
                  {n.title}
                </Text>
                {!n.read && <View style={styles.unreadDot} />}
              </View>
              <Text style={styles.notifBody}>{n.body}</Text>
              <Text style={styles.notifTime}>{n.time}</Text>
            </View>
          </TouchableOpacity>
        ))}
        {visible.length === 0 && (
          <EmptyState icon="🔔" title="No notifications" subtitle="You're all caught up!" />
        )}
      </ScrollView>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                              REFER AND EARN                                */
/* -------------------------------------------------------------------------- */

const ReferAndEarnScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Refer & Earn">
    <View style={styles.referHero}>
      <Text style={{ fontSize: 40 }}>🎁</Text>
      <Text style={styles.referHeroTitle}>Refer & Earn ₹2250</Text>
      <Text style={styles.referHeroSub}>Get ₹750 for each referral</Text>
    </View>

    <View style={styles.statRow}>
      <View style={styles.statCard}>
        <Text style={styles.statLabel}>Total Referrals</Text>
        <Text style={styles.statValue}>0</Text>
      </View>
      <View style={styles.statCard}>
        <Text style={styles.statLabel}>Earned</Text>
        <Text style={styles.statValue}>₹0</Text>
      </View>
      <View style={styles.statCard}>
        <Text style={styles.statLabel}>Pending</Text>
        <Text style={styles.statValue}>₹0</Text>
      </View>
    </View>

    <Text style={ds.sectionTitle}>Your referral code</Text>
    <View style={styles.codeBox}>
      <Text style={styles.codeText}>ANKIT2250</Text>
      <TouchableOpacity onPress={() => Alert.alert('Referral Code', 'Referral code ANKIT2250 copied!')}>
        <Text style={styles.codeCopy}>COPY</Text>
      </TouchableOpacity>
    </View>

    <PrimaryButton
      title="SHARE INVITE"
      onPress={() => Alert.alert('Refer & Earn', 'Share your referral link with friends on WhatsApp.')}
    />

    <Text style={ds.sectionTitle}>How it works</Text>
    <DetailCard style={{ paddingVertical: 14 }}>
      {[
        'Share your referral code with friends who are new to Angel One',
        'Your friend opens a Demat account using your code',
        'You earn ₹750 and your friend gets welcome benefits',
      ].map((step, i) => (
        <View key={step} style={ds.bulletRow}>
          <Text style={[ds.bulletDot, { fontWeight: 'bold' }]}>{i + 1}.</Text>
          <Text style={ds.bulletText}>{step}</Text>
        </View>
      ))}
    </DetailCard>
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                            REWARDS AND OFFERS                              */
/* -------------------------------------------------------------------------- */

const OFFERS = [
  { icon: '🎁', title: '₹100 off on your first SIP', desc: 'Start a SIP of ₹500 or more and get ₹100 cashback.', expiry: 'Valid till 31 Dec 2026' },
  { icon: '👑', title: 'Pro Plus at 50% off', desc: 'Free AMC for 10Y and MTF at 12.99% with Pro Plus.', expiry: 'Valid till 31 Dec 2026' },
  { icon: '💸', title: '₹50 brokerage credit', desc: 'Place 5 intraday orders and get ₹50 brokerage credit.', expiry: 'Valid till 15 Jan 2027' },
  { icon: '🏆', title: 'Refer & Earn ₹2250', desc: 'Earn ₹750 for every friend who joins Angel One.', expiry: 'No expiry' },
];

const RewardsOffersScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Rewards and Offers">
    <Text style={ds.intro}>You have {OFFERS.length} rewards and offers available</Text>
    {OFFERS.map(o => (
      <DetailCard key={o.title} style={{ paddingVertical: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ fontSize: 26, marginRight: 12 }}>{o.icon}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.offerTitle}>{o.title}</Text>
            <Text style={styles.offerDesc}>{o.desc}</Text>
            <Text style={styles.offerExpiry}>{o.expiry}</Text>
          </View>
        </View>
        <OutlineButton
          title="CLAIM NOW"
          onPress={() => Alert.alert('Rewards', `${o.title} has been claimed. It will reflect in your account shortly.`)}
        />
      </DetailCard>
    ))}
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
            <Text style={[styles.star, n <= rating && { color: '#f5c542' }]}>{n <= rating ? '★' : '☆'}</Text>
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
          Alert.alert('Thank you!', 'Your feedback has been submitted successfully.');
          navigation.goBack();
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
        <Text style={{ fontSize: 56 }}>⭐</Text>
        <Text style={styles.rateTitle}>Enjoying Angel One?</Text>
        <Text style={styles.rateSub}>Your rating helps us improve your experience</Text>
        <View style={styles.starsRow}>
          {[1, 2, 3, 4, 5].map(n => (
            <TouchableOpacity key={n} onPress={() => setRating(n)} style={{ padding: 4 }}>
              <Text style={[styles.star, n <= rating && { color: '#f5c542' }]}>{n <= rating ? '★' : '☆'}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      <PrimaryButton
        title="RATE ON PLAY STORE"
        onPress={() => Alert.alert('Rate Us', 'Thanks for rating Angel One!')}
      />
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                           FORGOT PIN / AUTH EXTRAS                         */
/* -------------------------------------------------------------------------- */

const ForgotPinScreen = ({ navigation }: any) => {
  const [mobile, setMobile] = useState('');
  return (
    <SAFE navigation={navigation} title="Forgot Login PIN?">
      <Text style={ds.intro}>
        Enter your registered mobile number. We will send an OTP to verify your identity and help
        you reset your login PIN.
      </Text>
      <Text style={styles.fieldLabel}>Mobile Number</Text>
      <TextInput
        style={styles.fieldInput}
        placeholder="+91 7470360436"
        placeholderTextColor={colors.secondaryText}
        keyboardType="phone-pad"
        value={mobile}
        onChangeText={setMobile}
      />
      <PrimaryButton title="SEND OTP" onPress={() => navigation.navigate('Otp')} />
    </SAFE>
  );
};

const ChangeMobileScreen = ({ navigation }: any) => {
  const [mobile, setMobile] = useState('');
  return (
    <SAFE navigation={navigation} title="Change Mobile Number">
      <Text style={ds.intro}>
        Update the mobile number linked to your Angel One account. An OTP will be sent to your new
        number for verification.
      </Text>
      <DetailCard>
        <DetailRow label="Current Mobile Number" value="+91 7470360436" last />
      </DetailCard>
      <Text style={styles.fieldLabel}>New Mobile Number</Text>
      <TextInput
        style={styles.fieldInput}
        placeholder="Enter new mobile number"
        placeholderTextColor={colors.secondaryText}
        keyboardType="phone-pad"
        value={mobile}
        onChangeText={setMobile}
      />
      <PrimaryButton title="SEND OTP" onPress={() => navigation.navigate('Otp')} />
    </SAFE>
  );
};

const SwitchAccountScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Switch Account">
    <DetailCard style={{ paddingVertical: 14 }}>
      <View style={styles.accountRow}>
        <View style={styles.accountAvatar}>
          <Text style={styles.accountAvatarText}>AP</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.accountName}>Ankit Patidar</Text>
          <Text style={styles.accountMeta}>7470360436 • A483704</Text>
        </View>
        <Pill label="ACTIVE" tone="green" />
      </View>
    </DetailCard>
    <TouchableOpacity
      style={styles.accountRow}
      onPress={() => navigation.navigate('Pin')}
      activeOpacity={0.8}>
      <Text style={{ color: colors.accent, fontSize: 15, fontWeight: '600' }}>
        Continue as Ankit Patidar →
      </Text>
    </TouchableOpacity>
    <OutlineButton title="+  ADD ANOTHER ACCOUNT" onPress={() => navigation.navigate('Login')} />
    <Text style={ds.note}>
      You can add up to 5 Angel One accounts on this device and switch between them anytime.
    </Text>
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                                  STYLES                                    */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  /* Ask Angel */
  angelIntro: { color: colors.secondaryText, fontSize: 13, marginBottom: 14 },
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
  botAvatar: { color: '#9d9dff', fontSize: 16, marginRight: 8 },
  bubbleText: { color: colors.text, fontSize: 13, lineHeight: 20, flexShrink: 1 },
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
    fontSize: 14,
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
  sendBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },

  /* Call us */
  contactLabel: { color: colors.secondaryText, fontSize: 12, marginBottom: 3 },
  contactValue: { color: colors.text, fontSize: 16, fontWeight: 'bold' },
  contactDesc: { color: colors.secondaryText, fontSize: 12, marginTop: 3 },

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
  channelIconText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  channelName: { color: colors.text, fontSize: 15, fontWeight: '600' },
  channelDesc: { color: colors.secondaryText, fontSize: 12, marginTop: 3 },
  channelJoin: { color: colors.accent, fontSize: 12, fontWeight: 'bold', marginLeft: 8 },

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
  notifTitle: { color: colors.text, fontSize: 14, fontWeight: '700', flexShrink: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent, marginLeft: 8 },
  notifBody: { color: colors.secondaryText, fontSize: 12, lineHeight: 18, marginTop: 4 },
  notifTime: { color: colors.secondaryText, fontSize: 11, marginTop: 6 },

  /* Refer & Earn */
  referHero: {
    alignItems: 'center',
    backgroundColor: '#2b2a5e',
    borderRadius: 14,
    paddingVertical: 24,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  referHeroTitle: { color: colors.text, fontSize: 22, fontWeight: 'bold', marginTop: 10 },
  referHeroSub: { color: '#c9c8e8', fontSize: 13, marginTop: 6 },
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
  statLabel: { color: colors.secondaryText, fontSize: 11, marginBottom: 6 },
  statValue: { color: colors.text, fontSize: 17, fontWeight: 'bold' },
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
  codeText: { color: colors.text, fontSize: 18, fontWeight: 'bold', letterSpacing: 2 },
  codeCopy: { color: colors.accent, fontSize: 13, fontWeight: 'bold' },

  /* Offers */
  offerTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  offerDesc: { color: colors.secondaryText, fontSize: 12, lineHeight: 18, marginTop: 4 },
  offerExpiry: { color: '#f5c542', fontSize: 11, marginTop: 6 },

  /* Feedback */
  feedbackQuestion: { color: colors.text, fontSize: 16, fontWeight: '600', marginTop: 6, marginBottom: 12 },
  starsRow: { flexDirection: 'row', justifyContent: 'center', marginVertical: 8 },
  star: { color: '#3a4152', fontSize: 36, marginHorizontal: 6 },
  ratingHint: { color: colors.secondaryText, fontSize: 12, textAlign: 'center', marginBottom: 14 },
  feedbackInput: {
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2c3342',
    color: colors.text,
    padding: 14,
    minHeight: 110,
    textAlignVertical: 'top',
    fontSize: 14,
    marginBottom: 16,
  },

  /* Rate us */
  rateTitle: { color: colors.text, fontSize: 22, fontWeight: 'bold', marginTop: 14 },
  rateSub: { color: colors.secondaryText, fontSize: 13, marginTop: 8 },

  /* Auth extras */
  fieldLabel: { color: colors.text, fontSize: 13, fontWeight: '600', marginBottom: 8, marginTop: 6 },
  fieldInput: {
    backgroundColor: '#1b1f28',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2c3342',
    color: colors.text,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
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
  accountAvatarText: { color: '#e84c4c', fontSize: 15, fontWeight: 'bold' },
  accountName: { color: colors.text, fontSize: 16, fontWeight: 'bold' },
  accountMeta: { color: colors.secondaryText, fontSize: 12, marginTop: 3 },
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
