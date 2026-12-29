import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  TextInput,
} from 'react-native';
import { colors } from '../theme/colors';
import {
  DetailHeader,
  DetailCard,
  DetailRow,
  PrimaryButton,
  OutlineButton,
  Chip,
  detailStyles as ds,
} from '../components/DetailUI';
import AppIcon from '../components/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';

/* -------------------------------------------------------------------------- */
/*                                  HELPERS                                   */
/* -------------------------------------------------------------------------- */

const inr = (x: number) => `${x < 0 ? '-' : ''}₹${Math.round(Math.abs(x)).toLocaleString('en-IN')}`;
const pct = (x: number) => `${x.toFixed(2)}%`;

interface CalcField {
  key: string;
  label: string;
  initial: string;
  prefix?: string;
  suffix?: string;
  choices?: string[];
}

interface CalcOutput {
  label: string;
  value: string;
  highlight?: boolean;
  tone?: 'green' | 'red';
}

interface CalcDef {
  key: string;
  name: string;
  icon: string;
  group: string;
  desc: string;
  fields: CalcField[];
  compute: (v: Record<string, number>) => CalcOutput[];
  action?: { title: string; route: string; params?: any };
  note?: string;
}

const COMPOUND_FREQ = ['Yearly', 'Half-yearly', 'Quarterly', 'Monthly'];

/* -------------------------------------------------------------------------- */
/*                              CALCULATOR DEFS                               */
/* -------------------------------------------------------------------------- */

const CALCULATORS: CalcDef[] = [
  {
    key: 'sip',
    name: 'SIP Calculator',
    icon: '📈',
    group: 'Investment & Returns',
    desc: 'Estimate the future value of your monthly SIP, with optional annual step-up.',
    fields: [
      { key: 'amount', label: 'Monthly investment', prefix: '₹', initial: '5000' },
      { key: 'rate', label: 'Expected return (p.a.)', suffix: '%', initial: '12' },
      { key: 'years', label: 'Investment duration', suffix: 'Yrs', initial: '10' },
      { key: 'stepUp', label: 'Annual step-up', suffix: '%', initial: '10' },
    ],
    compute: v => {
      const r = v.rate / 1200;
      const months = Math.round(v.years * 12);
      const su = v.stepUp / 100;
      let bal = 0;
      let contrib = v.amount;
      let invested = 0;
      for (let m = 1; m <= months; m++) {
        bal = (bal + contrib) * (1 + r);
        invested += contrib;
        if (m % 12 === 0) contrib *= 1 + su;
      }
      return [
        { label: 'Total invested', value: inr(invested) },
        { label: 'Estimated returns', value: inr(bal - invested), tone: 'green' },
        { label: 'Wealth multiple', value: invested > 0 ? `${(bal / invested).toFixed(2)}x` : '—' },
        { label: 'Total value', value: inr(bal), highlight: true },
      ];
    },
    action: {
      title: 'START A SIP',
      route: 'SipSetup',
      params: { name: 'HDFC Pharma and Healthcare Fund', mode: 'SIP', minSip: '₹100', returns: '12%' },
    },
    note: 'Step-up SIP increases your monthly contribution by the chosen % every year. Returns are compounded monthly.',
  },
  {
    key: 'lumpsum',
    name: 'Lumpsum Calculator',
    icon: '💰',
    group: 'Investment & Returns',
    desc: 'See how a one-time investment can grow over time.',
    fields: [
      { key: 'amount', label: 'Investment amount', prefix: '₹', initial: '100000' },
      { key: 'rate', label: 'Expected return (p.a.)', suffix: '%', initial: '12' },
      { key: 'years', label: 'Investment duration', suffix: 'Yrs', initial: '10' },
    ],
    compute: v => {
      const fv = v.amount * Math.pow(1 + v.rate / 100, v.years);
      return [
        { label: 'Total invested', value: inr(v.amount) },
        { label: 'Estimated returns', value: inr(fv - v.amount), tone: 'green' },
        { label: 'Total value', value: inr(fv), highlight: true },
      ];
    },
    action: {
      title: 'INVEST LUMPSUM',
      route: 'SipSetup',
      params: { name: 'HDFC Pharma and Healthcare Fund', mode: 'Lumpsum', minSip: '₹5,000', returns: '12%' },
    },
  },
  {
    key: 'fd',
    name: 'FD Calculator',
    icon: '🏦',
    group: 'Investment & Returns',
    desc: 'Calculate maturity value and interest on your fixed deposit.',
    fields: [
      { key: 'amount', label: 'Deposit amount', prefix: '₹', initial: '100000' },
      { key: 'rate', label: 'Interest rate (p.a.)', suffix: '%', initial: '7.25' },
      { key: 'years', label: 'Tenure', suffix: 'Yrs', initial: '5' },
    ],
    compute: v => {
      const fv = v.amount * Math.pow(1 + v.rate / 400, 4 * v.years);
      return [
        { label: 'Principal', value: inr(v.amount) },
        { label: 'Interest earned', value: inr(fv - v.amount), tone: 'green' },
        { label: 'Maturity value', value: inr(fv), highlight: true },
      ];
    },
    note: 'Assumes quarterly compounding. TDS applies if annual interest exceeds ₹40,000 (₹50,000 for senior citizens).',
  },
  {
    key: 'rd',
    name: 'RD Calculator',
    icon: '🔁',
    group: 'Investment & Returns',
    desc: 'Estimate the maturity amount of your recurring deposit.',
    fields: [
      { key: 'amount', label: 'Monthly deposit', prefix: '₹', initial: '5000' },
      { key: 'rate', label: 'Interest rate (p.a.)', suffix: '%', initial: '7' },
      { key: 'years', label: 'Tenure', suffix: 'Yrs', initial: '3' },
    ],
    compute: v => {
      const months = Math.round(v.years * 12);
      const r = v.rate / 1200;
      let bal = 0;
      for (let m = 1; m <= months; m++) bal = (bal + v.amount) * (1 + r);
      const invested = v.amount * months;
      return [
        { label: 'Total deposited', value: inr(invested) },
        { label: 'Interest earned', value: inr(bal - invested), tone: 'green' },
        { label: 'Maturity value', value: inr(bal), highlight: true },
      ];
    },
    note: 'Assumes monthly compounding for illustration. Banks usually compound RD interest quarterly.',
  },
  {
    key: 'cagr',
    name: 'CAGR Calculator',
    icon: '📊',
    group: 'Investment & Returns',
    desc: 'Find the compound annual growth rate of your investment.',
    fields: [
      { key: 'initial', label: 'Initial value', prefix: '₹', initial: '100000' },
      { key: 'final', label: 'Final value', prefix: '₹', initial: '250000' },
      { key: 'years', label: 'Holding period', suffix: 'Yrs', initial: '5' },
    ],
    compute: v => {
      const abs = v.initial > 0 ? ((v.final - v.initial) / v.initial) * 100 : 0;
      const cagr = v.initial > 0 && v.years > 0 ? (Math.pow(v.final / v.initial, 1 / v.years) - 1) * 100 : 0;
      return [
        { label: 'Absolute return', value: pct(abs) },
        { label: 'Gain', value: inr(v.final - v.initial), tone: v.final >= v.initial ? 'green' : 'red' },
        { label: 'CAGR', value: pct(cagr), highlight: true },
      ];
    },
  },
  {
    key: 'elss',
    name: 'ELSS Calculator',
    icon: '🧾',
    group: 'Investment & Returns',
    desc: 'Estimate ELSS SIP returns and tax saved under Section 80C.',
    fields: [
      { key: 'amount', label: 'Monthly SIP', prefix: '₹', initial: '5000' },
      { key: 'rate', label: 'Expected return (p.a.)', suffix: '%', initial: '14' },
      { key: 'years', label: 'Investment duration', suffix: 'Yrs', initial: '10' },
    ],
    compute: v => {
      const r = v.rate / 1200;
      const months = Math.round(v.years * 12);
      let bal = 0;
      let invested = 0;
      for (let m = 1; m <= months; m++) {
        bal = (bal + v.amount) * (1 + r);
        invested += v.amount;
      }
      const taxSaved = Math.min(invested, 150000) * 0.312;
      return [
        { label: 'Total invested', value: inr(invested) },
        { label: 'Estimated returns', value: inr(bal - invested), tone: 'green' },
        { label: 'Tax saved (old regime)', value: inr(taxSaved), tone: 'green' },
        { label: 'Total value', value: inr(bal), highlight: true },
      ];
    },
    action: {
      title: 'START ELSS SIP',
      route: 'SipSetup',
      params: { name: 'HDFC Pharma and Healthcare Fund', mode: 'SIP', minSip: '₹100', returns: '14%' },
    },
    note: 'ELSS has a 3-year lock-in. Tax saving assumes the old regime, 30% slab + 4% cess, and up to ₹1.5 lakh invested u/s 80C.',
  },
  {
    key: 'etf',
    name: 'ETF Calculator',
    icon: '📦',
    group: 'Investment & Returns',
    desc: 'Project the future value of an ETF investment.',
    fields: [
      { key: 'amount', label: 'Investment amount', prefix: '₹', initial: '50000' },
      { key: 'rate', label: 'Expected return (p.a.)', suffix: '%', initial: '12' },
      { key: 'years', label: 'Investment duration', suffix: 'Yrs', initial: '5' },
    ],
    compute: v => {
      const fv = v.amount * Math.pow(1 + v.rate / 100, v.years);
      const charges = fv * 0.0025 * v.years;
      return [
        { label: 'Invested amount', value: inr(v.amount) },
        { label: 'Est. returns', value: inr(fv - v.amount), tone: 'green' },
        { label: 'Est. expense ratio drag', value: inr(charges), tone: 'red' },
        { label: 'Future value', value: inr(fv), highlight: true },
      ];
    },
    note: 'Expense drag is indicative at 0.25% p.a. of portfolio value. Actual tracking difference varies by ETF.',
  },
  {
    key: 'compound',
    name: 'Compound Interest',
    icon: '🪙',
    group: 'Investment & Returns',
    desc: 'Calculate interest earned with the power of compounding.',
    fields: [
      { key: 'amount', label: 'Principal amount', prefix: '₹', initial: '100000' },
      { key: 'rate', label: 'Interest rate (p.a.)', suffix: '%', initial: '8' },
      { key: 'years', label: 'Time period', suffix: 'Yrs', initial: '5' },
      { key: 'freq', label: 'Compounding frequency', initial: '2', choices: COMPOUND_FREQ },
    ],
    compute: v => {
      const n = [1, 2, 4, 12][Math.min(3, Math.max(0, Math.round(v.freq)))] || 1;
      const fv = v.amount * Math.pow(1 + v.rate / (100 * n), n * v.years);
      return [
        { label: 'Principal', value: inr(v.amount) },
        { label: 'Compound interest', value: inr(fv - v.amount), tone: 'green' },
        { label: 'Maturity amount', value: inr(fv), highlight: true },
      ];
    },
  },
  {
    key: 'simple',
    name: 'Simple Interest',
    icon: '➗',
    group: 'Investment & Returns',
    desc: 'Quickly compute simple interest on a principal amount.',
    fields: [
      { key: 'amount', label: 'Principal amount', prefix: '₹', initial: '100000' },
      { key: 'rate', label: 'Interest rate (p.a.)', suffix: '%', initial: '8' },
      { key: 'years', label: 'Time period', suffix: 'Yrs', initial: '5' },
    ],
    compute: v => {
      const si = (v.amount * v.rate * v.years) / 100;
      return [
        { label: 'Principal', value: inr(v.amount) },
        { label: 'Simple interest', value: inr(si), tone: 'green' },
        { label: 'Total amount', value: inr(v.amount + si), highlight: true },
      ];
    },
  },
  {
    key: 'emi',
    name: 'EMI Calculator',
    icon: '🏠',
    group: 'Financial Planning',
    desc: 'Plan your loan EMI, total interest and total repayment.',
    fields: [
      { key: 'amount', label: 'Loan amount', prefix: '₹', initial: '500000' },
      { key: 'rate', label: 'Interest rate (p.a.)', suffix: '%', initial: '9.5' },
      { key: 'years', label: 'Loan tenure', suffix: 'Yrs', initial: '5' },
    ],
    compute: v => {
      const n = Math.round(v.years * 12);
      const r = v.rate / 1200;
      const emi = r > 0 ? (v.amount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : v.amount / Math.max(1, n);
      const total = emi * n;
      return [
        { label: 'Total interest', value: inr(total - v.amount), tone: 'red' },
        { label: 'Total payment', value: inr(total) },
        { label: 'Monthly EMI', value: inr(emi), highlight: true },
      ];
    },
  },
  {
    key: 'swp',
    name: 'SWP Calculator',
    icon: '💸',
    group: 'Financial Planning',
    desc: 'Plan systematic withdrawals from your invested corpus.',
    fields: [
      { key: 'corpus', label: 'Total corpus', prefix: '₹', initial: '1000000' },
      { key: 'withdrawal', label: 'Monthly withdrawal', prefix: '₹', initial: '10000' },
      { key: 'rate', label: 'Expected return (p.a.)', suffix: '%', initial: '9' },
      { key: 'years', label: 'Withdrawal period', suffix: 'Yrs', initial: '10' },
    ],
    compute: v => {
      const r = v.rate / 1200;
      const maxMonths = Math.round(v.years * 12);
      let bal = v.corpus;
      let withdrawn = 0;
      let months = 0;
      for (let m = 0; m < maxMonths; m++) {
        bal = bal * (1 + r);
        if (bal < v.withdrawal) break;
        bal -= v.withdrawal;
        withdrawn += v.withdrawal;
        months++;
      }
      return [
        { label: 'Total withdrawn', value: inr(withdrawn) },
        { label: 'Withdrawals made', value: `${months} of ${maxMonths} months` },
        { label: 'Balance remaining', value: inr(bal), highlight: true },
      ];
    },
    note: 'Withdrawals are assumed at the start of each month after monthly growth. Market returns can vary.',
  },
  {
    key: 'brokerage',
    name: 'Brokerage Calculator',
    icon: '🧮',
    group: 'Financial Planning',
    desc: 'Estimate brokerage, taxes, charges and net P&L for a trade.',
    fields: [
      { key: 'buy', label: 'Buy price', prefix: '₹', initial: '1000' },
      { key: 'sell', label: 'Sell price', prefix: '₹', initial: '1050' },
      { key: 'qty', label: 'Quantity', initial: '100' },
      { key: 'mode', label: 'Trade type', initial: '0', choices: ['Delivery', 'Intraday'] },
    ],
    compute: v => {
      const buyVal = v.buy * v.qty;
      const sellVal = v.sell * v.qty;
      const turnover = buyVal + sellVal;
      const intraday = Math.round(v.mode) === 1;
      const brokerage = intraday ? 40 : 0;
      const stt = intraday ? sellVal * 0.00025 : turnover * 0.001;
      const txn = turnover * 0.0000297;
      const sebi = turnover * 0.000001;
      const stamp = intraday ? buyVal * 0.00003 : buyVal * 0.00015;
      const gst = 0.18 * (brokerage + txn + sebi);
      const charges = brokerage + stt + txn + sebi + stamp + gst;
      const net = sellVal - buyVal - charges;
      const netPct = buyVal > 0 ? (net / buyVal) * 100 : 0;
      return [
        { label: 'Buy value', value: inr(buyVal) },
        { label: 'Sell value', value: inr(sellVal) },
        { label: 'Brokerage', value: inr(brokerage) },
        { label: 'STT + exchange + SEBI + stamp + GST', value: inr(charges - brokerage) },
        { label: 'Total charges', value: inr(charges), tone: 'red' },
        { label: 'Net return', value: pct(netPct), tone: net >= 0 ? 'green' : 'red' },
        { label: 'Net P&L', value: inr(net), highlight: true, tone: net >= 0 ? 'green' : 'red' },
      ];
    },
    note: 'Indicative charges: delivery brokerage ₹0; intraday ₹20 per executed order (₹40 for buy + sell); STT 0.1% delivery / 0.025% intraday sell; exchange txn 0.00297%; SEBI ₹10/crore; stamp duty 0.015% delivery buy / 0.003% intraday buy; GST 18%.',
  },
  {
    key: 'margin',
    name: 'Margin Calculator',
    icon: '⚖️',
    group: 'Financial Planning',
    desc: 'Find the margin required and leverage for a position.',
    fields: [
      { key: 'orderValue', label: 'Order value', prefix: '₹', initial: '100000' },
      { key: 'marginPct', label: 'Margin requirement', suffix: '%', initial: '20' },
    ],
    compute: v => {
      const margin = (v.orderValue * v.marginPct) / 100;
      return [
        { label: 'Order value', value: inr(v.orderValue) },
        { label: 'Leverage', value: v.marginPct > 0 ? `${(100 / v.marginPct).toFixed(2)}x` : '—' },
        { label: 'Exposure funded by broker', value: inr(v.orderValue - margin) },
        { label: 'Margin required', value: inr(margin), highlight: true },
      ];
    },
    note: 'Actual margins vary by segment, stock and exchange (SPAN + exposure). Check the order window for exact requirements.',
  },
  {
    key: 'divyield',
    name: 'Dividend Yield',
    icon: '💵',
    group: 'Financial Planning',
    desc: 'Calculate dividend yield and income on your investment.',
    fields: [
      { key: 'price', label: 'Share price', prefix: '₹', initial: '1500' },
      { key: 'dividend', label: 'Annual dividend per share', prefix: '₹', initial: '30' },
    ],
    compute: v => {
      const y = v.price > 0 ? (v.dividend / v.price) * 100 : 0;
      return [
        { label: 'Annual dividend / share', value: inr(v.dividend) },
        { label: 'Income on ₹1,00,000 invested', value: inr((100000 * y) / 100), tone: 'green' },
        { label: 'Dividend yield', value: pct(y), highlight: true },
      ];
    },
  },
  {
    key: 'inflation',
    name: 'Inflation Calculator',
    icon: '🎈',
    group: 'Financial Planning',
    desc: 'See how inflation increases the cost of your goals.',
    fields: [
      { key: 'cost', label: "Today's cost", prefix: '₹', initial: '100000' },
      { key: 'rate', label: 'Inflation rate (p.a.)', suffix: '%', initial: '6' },
      { key: 'years', label: 'Years from now', suffix: 'Yrs', initial: '10' },
    ],
    compute: v => {
      const future = v.cost * Math.pow(1 + v.rate / 100, v.years);
      return [
        { label: "Today's cost", value: inr(v.cost) },
        { label: 'Increase in cost', value: inr(future - v.cost), tone: 'red' },
        { label: 'Future cost', value: inr(future), highlight: true },
      ];
    },
  },
  {
    key: 'hra',
    name: 'HRA Calculator',
    icon: '🏡',
    group: 'Financial Planning',
    desc: 'Calculate your HRA exemption and taxable HRA (old regime).',
    fields: [
      { key: 'basic', label: 'Basic salary (monthly)', prefix: '₹', initial: '60000' },
      { key: 'hra', label: 'HRA received (monthly)', prefix: '₹', initial: '24000' },
      { key: 'rent', label: 'Rent paid (monthly)', prefix: '₹', initial: '25000' },
      { key: 'metro', label: 'City', initial: '0', choices: ['Metro (50%)', 'Non-metro (40%)'] },
    ],
    compute: v => {
      const limit = Math.round(v.metro) === 0 ? 0.5 : 0.4;
      const exempt = Math.max(
        0,
        Math.min(v.hra, Math.max(0, v.rent - 0.1 * v.basic), limit * v.basic),
      );
      const taxable = Math.max(0, v.hra - exempt);
      return [
        { label: 'Taxable HRA (annual)', value: inr(taxable * 12), tone: 'red' },
        { label: 'Est. annual tax saved (30% slab)', value: inr(exempt * 12 * 0.312), tone: 'green' },
        { label: 'Annual HRA exemption', value: inr(exempt * 12), highlight: true },
      ];
    },
    note: 'Exemption is the least of: HRA received, rent paid minus 10% of basic salary, and 50% (metro) / 40% (non-metro) of basic salary. Old tax regime only.',
  },
  {
    key: 'gst',
    name: 'GST Calculator',
    icon: '🧾',
    group: 'Financial Planning',
    desc: 'Add or remove GST from an amount instantly.',
    fields: [
      { key: 'amount', label: 'Amount', prefix: '₹', initial: '1000' },
      { key: 'rate', label: 'GST rate', suffix: '%', initial: '18' },
      { key: 'mode', label: 'Amount type', initial: '0', choices: ['Exclusive — add GST', 'Inclusive — GST included'] },
    ],
    compute: v => {
      let base = v.amount;
      let gst = (v.amount * v.rate) / 100;
      let total = v.amount + gst;
      if (Math.round(v.mode) === 1) {
        base = v.amount / (1 + v.rate / 100);
        gst = v.amount - base;
        total = v.amount;
      }
      return [
        { label: 'Base amount', value: inr(base) },
        { label: 'CGST', value: inr(gst / 2) },
        { label: 'SGST', value: inr(gst / 2) },
        { label: 'Total GST', value: inr(gst), tone: 'red' },
        { label: 'Invoice total', value: inr(total), highlight: true },
      ];
    },
    note: 'Split assumes intra-state supply (CGST + SGST in equal halves). For inter-state supply the full GST is charged as IGST.',
  },
  {
    key: 'nps',
    name: 'NPS Calculator',
    icon: '🧓',
    group: 'Retirement',
    desc: 'Estimate your retirement corpus and pension under NPS.',
    fields: [
      { key: 'amount', label: 'Monthly contribution', prefix: '₹', initial: '5000' },
      { key: 'rate', label: 'Expected return (p.a.)', suffix: '%', initial: '10' },
      { key: 'years', label: 'Years to retirement', suffix: 'Yrs', initial: '25' },
    ],
    compute: v => {
      const r = v.rate / 1200;
      const months = Math.round(v.years * 12);
      let bal = 0;
      for (let m = 1; m <= months; m++) bal = (bal + v.amount) * (1 + r);
      const invested = v.amount * months;
      const lump = bal * 0.6;
      const annuity = bal * 0.4;
      const pension = (annuity * 0.06) / 12;
      return [
        { label: 'Total invested', value: inr(invested) },
        { label: 'Interest earned', value: inr(bal - invested), tone: 'green' },
        { label: 'Tax-free lump sum (60%)', value: inr(lump) },
        { label: 'Annuity investment (40%)', value: inr(annuity) },
        { label: 'Est. monthly pension', value: inr(pension), tone: 'green' },
        { label: 'Corpus at retirement', value: inr(bal), highlight: true },
      ];
    },
    note: 'Assumes 60% lump sum withdrawal and 40% invested in an annuity yielding 6% p.a. Pension is taxable as per slab.',
  },
  {
    key: 'ppf',
    name: 'PPF Calculator',
    icon: '🛡️',
    group: 'Retirement',
    desc: 'Estimate your Public Provident Fund maturity value.',
    fields: [
      { key: 'amount', label: 'Yearly investment', prefix: '₹', initial: '150000' },
      { key: 'rate', label: 'Interest rate (p.a.)', suffix: '%', initial: '7.1' },
      { key: 'years', label: 'Investment period', suffix: 'Yrs', initial: '15' },
    ],
    compute: v => {
      let bal = 0;
      for (let y = 0; y < v.years; y++) bal = (bal + v.amount) * (1 + v.rate / 100);
      const invested = v.amount * v.years;
      return [
        { label: 'Total invested', value: inr(invested) },
        { label: 'Interest earned', value: inr(bal - invested), tone: 'green' },
        { label: 'Maturity value', value: inr(bal), highlight: true },
      ];
    },
    note: 'PPF has a 15-year lock-in (extendable in 5-year blocks). Maximum ₹1.5 lakh per financial year. Interest is tax-free.',
  },
  {
    key: 'epf',
    name: 'EPF Calculator',
    icon: '🏢',
    group: 'Retirement',
    desc: 'Project your Employee Provident Fund corpus at retirement.',
    fields: [
      { key: 'basic', label: 'Monthly basic + DA', prefix: '₹', initial: '50000' },
      { key: 'rate', label: 'EPF interest rate (p.a.)', suffix: '%', initial: '8.25' },
      { key: 'years', label: 'Years of service', suffix: 'Yrs', initial: '20' },
    ],
    compute: v => {
      const monthly = v.basic * 0.24;
      let bal = 0;
      for (let y = 0; y < v.years; y++) bal = (bal + monthly * 12) * (1 + v.rate / 100);
      const total = monthly * 12 * v.years;
      return [
        { label: 'Employee contribution (12%)', value: inr(total / 2) },
        { label: 'Employer contribution (12%)', value: inr(total / 2) },
        { label: 'Interest earned', value: inr(bal - total), tone: 'green' },
        { label: 'EPF corpus at retirement', value: inr(bal), highlight: true },
      ];
    },
    note: 'Assumes 12% employee + 12% employer contribution on full basic (including pension and insurance components) and annual compounding.',
  },
  {
    key: 'incometax',
    name: 'Income Tax Calculator',
    icon: '🧑‍💼',
    group: 'Tax',
    desc: 'Compare tax liability under the new and old regimes (FY 2025-26).',
    fields: [
      { key: 'income', label: 'Taxable income (annual)', prefix: '₹', initial: '1200000' },
    ],
    compute: v => {
      const slabTax = (inc: number, slabs: [number, number, number][]) =>
        slabs.reduce((t, [lo, hi, r]) => t + Math.max(0, Math.min(inc, hi) - lo) * r, 0);
      const newSlabs: [number, number, number][] = [
        [0, 400000, 0],
        [400000, 800000, 0.05],
        [800000, 1200000, 0.1],
        [1200000, 1600000, 0.15],
        [1600000, 2000000, 0.2],
        [2000000, 2400000, 0.25],
        [2400000, Infinity, 0.3],
      ];
      const oldSlabs: [number, number, number][] = [
        [0, 250000, 0],
        [250000, 500000, 0.05],
        [500000, 1000000, 0.2],
        [1000000, Infinity, 0.3],
      ];
      let newTax = slabTax(v.income, newSlabs);
      if (v.income <= 1200000) newTax = 0;
      newTax *= 1.04;
      let oldTax = slabTax(v.income, oldSlabs);
      if (v.income <= 500000) oldTax = 0;
      oldTax *= 1.04;
      const betterNew = newTax <= oldTax;
      const saving = Math.abs(newTax - oldTax);
      return [
        { label: 'Tax — New regime', value: inr(newTax) },
        { label: 'Tax — Old regime (no deductions)', value: inr(oldTax) },
        { label: 'Effective tax rate (new)', value: v.income > 0 ? pct((newTax / v.income) * 100) : '0%' },
        {
          label: 'Recommended regime',
          value: saving === 0 ? 'Both equal' : `${betterNew ? 'New' : 'Old'} regime — save ${inr(saving)}`,
          highlight: true,
        },
      ];
    },
    note: 'New regime slabs FY 2025-26 with Section 87A rebate (no tax up to ₹12 lakh taxable income). Old regime assumes no deductions (80C, HRA, home loan, etc.). Surcharge and marginal relief are not considered.',
  },
];

const CALC_GROUPS = ['Investment & Returns', 'Financial Planning', 'Retirement', 'Tax'];

/* -------------------------------------------------------------------------- */
/*                              CALCULATORS LIST                              */
/* -------------------------------------------------------------------------- */

const CalculatorsScreen = ({ navigation }: any) => (
  <SafeAreaView style={ds.page}>
    <StatusBar barStyle="light-content" />
    <DetailHeader navigation={navigation} title="Calculators" />
    <ScrollView contentContainerStyle={ds.content} showsVerticalScrollIndicator={false}>
      <Text style={ds.intro}>
        Plan smarter with {CALCULATORS.length} free financial calculators — investments, loans, taxes
        and retirement.
      </Text>

      {CALC_GROUPS.map(group => (
        <View key={group}>
          <Text style={ds.sectionTitle}>{group}</Text>
          <View style={cStyles.grid}>
            {CALCULATORS.filter(c => c.group === group).map(c => (
              <TouchableOpacity
                key={c.key}
                style={cStyles.gridCard}
                activeOpacity={0.85}
                onPress={() => navigation.navigate('Calculator', { type: c.key })}>
                <View style={cStyles.gridIconWrap}>
                  <AppIcon name={c.icon} style={{ fontSize: 17 }} />
                </View>
                <Text style={cStyles.gridName}>{c.name}</Text>
                <Text style={cStyles.gridDesc} numberOfLines={3}>
                  {c.desc}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ))}

      <Text style={ds.disclaimer}>
        All calculators are for illustrative purposes only. Actual returns, charges and taxes may
        differ based on market conditions and applicable regulations.
      </Text>
    </ScrollView>
  </SafeAreaView>
);

/* -------------------------------------------------------------------------- */
/*                             CALCULATOR SCREEN                              */
/* -------------------------------------------------------------------------- */

const CalculatorScreen = ({ navigation, route }: any) => {
  const def = CALCULATORS.find(c => c.key === route?.params?.type) || CALCULATORS[0];

  const initialValues = () =>
    def.fields.reduce((acc: Record<string, string>, f) => {
      acc[f.key] = f.initial;
      return acc;
    }, {});

  const [values, setValues] = useState<Record<string, string>>(initialValues);

  const numeric: Record<string, number> = {};
  def.fields.forEach(f => {
    numeric[f.key] = Number(values[f.key]) || 0;
  });
  const outputs = def.compute(numeric);
  const regular = outputs.filter(o => !o.highlight);
  const highlights = outputs.filter(o => o.highlight);

  return (
    <SafeAreaView style={ds.page}>
      <StatusBar barStyle="light-content" />
      <DetailHeader navigation={navigation} title={def.name} />
      <ScrollView contentContainerStyle={ds.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={cStyles.calcHead}>
          <View style={cStyles.calcHeadIcon}>
            <AppIcon name={def.icon} style={{ fontSize: 20 }} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={cStyles.calcHeadTitle}>{def.name}</Text>
            <Text style={cStyles.calcHeadSub}>{def.desc}</Text>
          </View>
        </View>

        {def.fields.map(f => (
          <View key={f.key} style={{ marginBottom: 6 }}>
            <Text style={cStyles.fieldLabel}>{f.label}</Text>
            {'choices' in f && f.choices ? (
              <View style={cStyles.chipRow}>
                {f.choices.map((choice, idx) => (
                  <Chip
                    key={choice}
                    label={choice}
                    active={Number(values[f.key]) === idx}
                    onPress={() => setValues(prev => ({ ...prev, [f.key]: String(idx) }))}
                  />
                ))}
              </View>
            ) : (
              <View style={cStyles.inputBox}>
                {!!f.prefix && <Text style={cStyles.inputAffix}>{f.prefix}</Text>}
                <TextInput
                  style={cStyles.input}
                  value={values[f.key]}
                  onChangeText={t => setValues(prev => ({ ...prev, [f.key]: t }))}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={colors.secondaryText}
                  selectTextOnFocus
                />
                {!!f.suffix && <Text style={cStyles.inputAffix}>{f.suffix}</Text>}
              </View>
            )}
          </View>
        ))}

        {regular.length > 0 && (
          <DetailCard style={{ marginTop: 8 }}>
            {regular.map((o, i) => (
              <DetailRow
                key={o.label}
                label={o.label}
                value={o.value}
                last={i === regular.length - 1}
                valueColor={o.tone === 'green' ? colors.success : o.tone === 'red' ? colors.error : undefined}
              />
            ))}
          </DetailCard>
        )}

        {highlights.map(h => (
          <View key={h.label} style={cStyles.highlightBox}>
            <Text style={cStyles.highlightLabel}>{h.label}</Text>
            <Text
              style={[
                cStyles.highlightValue,
                h.tone === 'green' && { color: colors.success },
                h.tone === 'red' && { color: colors.error },
              ]}>
              {h.value}
            </Text>
          </View>
        ))}

        {!!def.action && (
          <PrimaryButton
            title={def.action.title}
            onPress={() => navigation.navigate(def.action!.route, def.action!.params)}
          />
        )}
        <OutlineButton title="RESET" onPress={() => setValues(initialValues())} />
        {!!def.note && <Text style={ds.note}>{def.note}</Text>}
        <Text style={ds.disclaimer}>
          Results are indicative estimates based on the inputs provided and do not constitute
          investment advice.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

const cStyles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 6 },
  gridCard: {
    width: '48.5%',
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#252b37',
    padding: 12,
    marginBottom: 10,
    minHeight: 128,
  },
  gridIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#141821',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  gridName: { color: colors.text, fontSize: 11, fontWeight: '700', marginBottom: 4 },
  gridDesc: { color: colors.secondaryText, fontSize: 10, lineHeight: 14 },

  calcHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  calcHeadIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#1b1f28',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#252b37',
  },
  calcHeadTitle: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  calcHeadSub: { color: colors.secondaryText, fontSize: 10, lineHeight: 15, marginTop: 3 },

  fieldLabel: { color: colors.text, fontSize: 11, fontWeight: '600', marginBottom: 8, marginTop: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1b1f28',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2c3342',
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  inputAffix: { color: colors.secondaryText, fontSize: 14, fontWeight: '600' },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
    paddingVertical: 13,
    paddingHorizontal: 8,
  },

  highlightBox: {
    backgroundColor: '#1d2540',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.accent,
    paddingVertical: 16,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 12,
  },
  highlightLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 6 },
  highlightValue: { color: colors.accent, fontSize: 20, fontWeight: 'bold', textAlign: 'center' },
});

export { CalculatorsScreen, CalculatorScreen, CALCULATORS };
