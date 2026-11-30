import { StyleSheet } from 'react-native';
import { colors } from './colors';

export const shadowStyle = StyleSheet.create({
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
})

export const shadowStyleStrong = StyleSheet.create({
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
})

export const textStyle = StyleSheet.create({
    color: colors.text
})

export const cardStyle = StyleSheet.create({
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    ...shadowStyle,
})