import { Alert } from 'react-native'

/** Ask which copy to print, then call onChoose with { kitchen, customer }. */
export function choosePrintCopies(title, onChoose) {
    Alert.alert(title, 'Which copy do you need?', [
        { text: 'Kitchen', onPress: () => onChoose({ kitchen: 1, customer: 0 }) },
        { text: 'Customer', onPress: () => onChoose({ kitchen: 0, customer: 1 }) },
        { text: 'Both', onPress: () => onChoose({ kitchen: 1, customer: 1 }) }
    ], { cancelable: true })
}
