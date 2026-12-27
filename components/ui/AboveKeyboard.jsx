import { useCallback, useEffect, useRef, useState } from 'react'
import { Keyboard, View } from 'react-native'

/**
 * Keeps its contents clear of the keyboard, with a `gap` above it. React Native's
 * KeyboardAvoidingView measures from its parent, so under a header it comes up short.
 */
export default function AboveKeyboard({ gap = 0, style, children }) {

    const view = useRef(null)
    const [covered, setCovered] = useState(0)

    const update = useCallback(() => {
        const keyboard = Keyboard.metrics()
        if (!keyboard) return setCovered(0)
        view.current?.measureInWindow((x, y, width, height) => {
            const overlap = y + height - keyboard.screenY
            setCovered(overlap > 0? overlap + gap : 0)
        })
    }, [gap])

    useEffect(() => {
        const subscriptions = ['keyboardDidShow', 'keyboardDidHide'].map(event => Keyboard.addListener(event, update))
        return () => subscriptions.forEach(subscription => subscription.remove())
    }, [update])

    return <View ref={view} onLayout={update} style={[style, { paddingBottom: covered }]}>{children}</View>
}
