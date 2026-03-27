import { View, Text, StyleSheet } from 'react-native';
import { Redirect } from 'expo-router';

export default function ExploreScreen() {
  return <Redirect href="/(tabs)/home" />;
}
