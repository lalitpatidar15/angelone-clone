import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'react-native';
import AppIcon from './src/components/Icon';

// Onboarding / Auth
import SplashScreen from './src/screens/SplashScreen';
import LoginScreen from './src/screens/LoginScreen';
import ClientIdScreen from './src/screens/ClientIdScreen';
import OtpScreen from './src/screens/OtpScreen';
import PinScreen from './src/screens/PinScreen';
import BiometricsScreen from './src/screens/BiometricsScreen';
import { PermissionScreen, RiskDisclosureScreen } from './src/screens/UtilityScreens';

// Main tabs
import HomeScreen from './src/screens/HomeScreen';
import {
  PortfolioScreen,
  OrdersScreen,
  WatchlistScreen,
  OrderHistoryScreen,
} from './src/components/Common';
import { YourAccountSummary } from './src/screens/FundScreens';

// Account sub-screens
import AccountScreen from './src/screens/AccountScreen';
import { TradesAndChargesScreen, StatementScreen } from './src/screens/AccountSubScreens';
import {
  TrackRequestsScreen,
  AccountOpeningFormScreen,
  BrokerageChargesScreen,
  SettingsScreen,
  AboutUsScreen,
  FundTransactionsScreen,
  DownloadReportsScreen,
  ProfitLossScreen,
} from './src/screens/AccountDetailScreens';
import { AddFundsScreen, WithdrawScreen } from './src/screens/FundScreens';

// Trading
import { ChartScreen, OptionChainScreen, OrderEntryScreen } from './src/screens/TradingScreens';
import { StockDetailScreen } from './src/screens/StockDetailScreen';
import { EtfDetailScreen } from './src/screens/EtfDetailScreen';
import ProductDrawerScreen from './src/screens/ProductDrawerScreen';
import {
  OrderConfirmedScreen,
  ModifyOrderScreen,
  BasketOrdersScreen,
  PriceAlertScreen,
} from './src/screens/TradingExtraScreens';

// Search / Watchlist
import { SearchScreen, AddWatchlistScreen } from './src/screens/SearchScreens';

// Profile management
import {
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
} from './src/screens/ProfileDetailScreens';

// Support / Help / Auth extras
import {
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
} from './src/screens/SupportScreens';

// Products
import {
  IpoListScreen,
  IpoDetailScreen,
  IpoApplyScreen,
  MutualFundDetailScreen,
  SipSetupScreen,
  FdBookingScreen,
  OfsScreen,
  StockSipScreen,
  ProInsightScreen,
  ResearchDetailScreen,
  StockCollectionsScreen,
} from './src/screens/ProductScreens';

// Market tools
import {
  GttScreen,
  FiiDiiScreen,
  IndicesInsightScreen,
  TrendingNewsScreen,
  PreMarketDetailScreen,
  MarketLearningScreen,
  SmallcaseScreen,
  SensibullScreen,
} from './src/screens/MarketToolsScreens';

// Wealth & new products (Group 2)
import {
  BondsScreen,
  BondDetailScreen,
  UsStocksScreen,
  UsStockDetailScreen,
  InvestmentBasketsScreen,
  CurrenciesScreen,
} from './src/screens/WealthScreens';
import { CalculatorsScreen, CalculatorScreen } from './src/screens/CalculatorScreens';
import {
  PortfolioAnalyserScreen,
  GoalPlannerScreen,
  ScalperModeScreen,
} from './src/screens/ToolsScreens';

import { colors } from './src/theme/colors';
import { MarketDataProvider } from './src/store/MarketDataContext';
import { SessionProvider } from './src/store/SessionContext';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const TAB_ICONS: Record<string, string> = {
  Home: 'home',
  Watchlist: 'star',
  Portfolio: 'briefcase',
  Orders: 'clipboard',
  Account: 'rupee',
};

function MainTabs() {
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.secondaryText,
        tabBarStyle: {
          backgroundColor: '#181b24',
          borderTopColor: '#2c3342',
          height: 56 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 6),
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          letterSpacing: 0.4,
          textTransform: 'uppercase',
        },
        tabBarIcon: ({ color, focused }) => (
          <AppIcon
            name={TAB_ICONS[route.name]}
            color={color}
            size={20}
            strokeWidth={focused ? 2.4 : 1.9}
          />
        ),
      })}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Watchlist" component={WatchlistScreen} />
      <Tab.Screen name="Portfolio" component={PortfolioScreen} />
      <Tab.Screen name="Orders" component={OrdersScreen} />
      <Tab.Screen name="Account" component={YourAccountSummary} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaProvider>
        <SessionProvider>
        <MarketDataProvider>
          <StatusBar barStyle="light-content" />
          <NavigationContainer>
          <Stack.Navigator initialRouteName="Splash" screenOptions={{ headerShown: false }}>
        {/* Splash + Onboarding */}
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="ClientId" component={ClientIdScreen} />
        <Stack.Screen name="Otp" component={OtpScreen} />
        <Stack.Screen name="Pin" component={PinScreen} />
        <Stack.Screen name="Biometrics" component={BiometricsScreen} />
        <Stack.Screen name="Permission" component={PermissionScreen} />
        <Stack.Screen name="RiskDisclosure" component={RiskDisclosureScreen} />

        {/* Main app */}
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen name="ProductDrawer" component={ProductDrawerScreen} options={{ presentation: 'transparentModal' }} />

        {/* Trading */}
        <Stack.Screen name="StockDetail" component={StockDetailScreen} />
        <Stack.Screen name="Chart" component={ChartScreen} />
        <Stack.Screen name="OptionChain" component={OptionChainScreen} />
        <Stack.Screen name="OrderEntry" component={OrderEntryScreen} />

        {/* Orders / Portfolio */}
        <Stack.Screen name="OrderHistory" component={OrderHistoryScreen} />

        {/* Account */}
        <Stack.Screen name="Profile" component={AccountScreen} />
        <Stack.Screen name="TradesAndCharges" component={TradesAndChargesScreen} />
        <Stack.Screen name="Statement" component={StatementScreen} />
        <Stack.Screen name="TrackRequests" component={TrackRequestsScreen} />
        <Stack.Screen name="AccountOpeningForm" component={AccountOpeningFormScreen} />
        <Stack.Screen name="BrokerageCharges" component={BrokerageChargesScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="AboutUs" component={AboutUsScreen} />
        <Stack.Screen name="FundTransactions" component={FundTransactionsScreen} />
        <Stack.Screen name="DownloadReports" component={DownloadReportsScreen} />
        <Stack.Screen name="ProfitLoss" component={ProfitLossScreen} />
        <Stack.Screen name="AddFunds" component={AddFundsScreen} />
        <Stack.Screen name="Withdraw" component={WithdrawScreen} />

        {/* Search / Watchlist */}
        <Stack.Screen name="Search" component={SearchScreen} />
        <Stack.Screen name="AddWatchlist" component={AddWatchlistScreen} />

        {/* Profile management */}
        <Stack.Screen name="PersonalDetails" component={PersonalDetailsScreen} />
        <Stack.Screen name="DematDetails" component={DematDetailsScreen} />
        <Stack.Screen name="BankAccounts" component={BankAccountsScreen} />
        <Stack.Screen name="ManageSegments" component={ManageSegmentsScreen} />
        <Stack.Screen name="QuickSellDDPI" component={QuickSellDDPIScreen} />
        <Stack.Screen name="MTFDetails" component={MTFDetailsScreen} />
        <Stack.Screen name="TransferHoldings" component={TransferHoldingsScreen} />
        <Stack.Screen name="FreezeAccount" component={FreezeAccountScreen} />
        <Stack.Screen name="CloseAccount" component={CloseAccountScreen} />
        <Stack.Screen name="EnableASBA" component={EnableASBAScreen} />
        <Stack.Screen name="AuthorisedPerson" component={AuthorisedPersonScreen} />
        <Stack.Screen name="PledgeHoldings" component={PledgeHoldingsScreen} />
        <Stack.Screen name="PayLaterMTF" component={PayLaterMTFScreen} />

        {/* Support / Help */}
        <Stack.Screen name="AskAngel" component={AskAngelScreen} />
        <Stack.Screen name="CallUs" component={CallUsScreen} />
        <Stack.Screen name="Community" component={CommunityScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="ReferAndEarn" component={ReferAndEarnScreen} />
        <Stack.Screen name="RewardsOffers" component={RewardsOffersScreen} />
        <Stack.Screen name="Feedback" component={FeedbackScreen} />
        <Stack.Screen name="RateUs" component={RateUsScreen} />
        <Stack.Screen name="ForgotPin" component={ForgotPinScreen} />
        <Stack.Screen name="ChangeMobile" component={ChangeMobileScreen} />
        <Stack.Screen name="SwitchAccount" component={SwitchAccountScreen} />

        {/* Products */}
        <Stack.Screen name="IpoList" component={IpoListScreen} />
        <Stack.Screen name="IpoDetail" component={IpoDetailScreen} />
        <Stack.Screen name="IpoApply" component={IpoApplyScreen} />
        <Stack.Screen name="MutualFundDetail" component={MutualFundDetailScreen} />
        <Stack.Screen name="SipSetup" component={SipSetupScreen} />
        <Stack.Screen name="EtfDetail" component={EtfDetailScreen} />
        <Stack.Screen name="FdBooking" component={FdBookingScreen} />
        <Stack.Screen name="Ofs" component={OfsScreen} />
        <Stack.Screen name="StockSip" component={StockSipScreen} />
        <Stack.Screen name="ProInsight" component={ProInsightScreen} />
        <Stack.Screen name="ResearchDetail" component={ResearchDetailScreen} />
        <Stack.Screen name="StockCollections" component={StockCollectionsScreen} />

        {/* Market tools */}
        <Stack.Screen name="Gtt" component={GttScreen} />
        <Stack.Screen name="FiiDii" component={FiiDiiScreen} />
        <Stack.Screen name="IndicesInsight" component={IndicesInsightScreen} />
        <Stack.Screen name="TrendingNews" component={TrendingNewsScreen} />
        <Stack.Screen name="PreMarketDetail" component={PreMarketDetailScreen} />
        <Stack.Screen name="MarketLearning" component={MarketLearningScreen} />
        <Stack.Screen name="Smallcase" component={SmallcaseScreen} />
        <Stack.Screen name="Sensibull" component={SensibullScreen} />

        {/* Trading extras */}
        <Stack.Screen name="OrderConfirmed" component={OrderConfirmedScreen} />
        <Stack.Screen name="ModifyOrder" component={ModifyOrderScreen} />
        <Stack.Screen name="BasketOrders" component={BasketOrdersScreen} />
        <Stack.Screen name="PriceAlert" component={PriceAlertScreen} />

        {/* Wealth & new products */}
        <Stack.Screen name="Bonds" component={BondsScreen} />
        <Stack.Screen name="BondDetail" component={BondDetailScreen} />
        <Stack.Screen name="UsStocks" component={UsStocksScreen} />
        <Stack.Screen name="UsStockDetail" component={UsStockDetailScreen} />
        <Stack.Screen name="InvestmentBaskets" component={InvestmentBasketsScreen} />
        <Stack.Screen name="Currencies" component={CurrenciesScreen} />

        {/* Financial calculators */}
        <Stack.Screen name="Calculators" component={CalculatorsScreen} />
        <Stack.Screen name="Calculator" component={CalculatorScreen} />

        {/* Smart tools */}
        <Stack.Screen name="PortfolioAnalyser" component={PortfolioAnalyserScreen} />
        <Stack.Screen name="GoalPlanner" component={GoalPlannerScreen} />
        <Stack.Screen name="ScalperMode" component={ScalperModeScreen} />
        </Stack.Navigator>
          </NavigationContainer>
        </MarketDataProvider>
        </SessionProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
