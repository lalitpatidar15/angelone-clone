import React from 'react';
import { Text as RNText, TextProps } from 'react-native';

/**
 * App-wide Text wrapper. Font sizes in styles are already compact; this also
 * caps Android's system font scaling so large device font settings don't
 * blow up the layout.
 */
const AppText = (props: TextProps) => (
  <RNText maxFontSizeMultiplier={1.1} {...props} />
);

export default AppText;
