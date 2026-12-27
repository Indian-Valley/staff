import { showProblem } from '@/lib/toast'
import { useTheme } from '@/theme/ThemeContext'
import { useState } from 'react'
import { RefreshControl } from 'react-native'

/** The `refreshControl` for a scrolling list, which calls `refresh` when it's pulled down. */
export default function usePullToRefresh(refresh) {

    const { colors } = useTheme()
    const [refreshing, setRefreshing] = useState(false)

    const onRefresh = async () => {
        setRefreshing(true)
        try {
            await refresh()
        } catch (error) {
            showProblem(error.message)
        } finally {
            setRefreshing(false)
        }
    }

    return <RefreshControl refreshing={refreshing}
                           onRefresh={onRefresh}
                           colors={[colors.accent]}
                           tintColor={colors.accent}
                           progressBackgroundColor={colors.card}/>
}
