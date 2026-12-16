import { ScrollView, StyleSheet } from 'react-native';

import type { ListProps } from './types';

/**
 * A vertical container of rows.
 * Typically populated with [`ListItem`](#listitem) children.
 */
export function List({ children, testID }: ListProps) {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      testID={testID}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  contentContainer: {
    flexDirection: 'column',
  },
});

export * from './types';
