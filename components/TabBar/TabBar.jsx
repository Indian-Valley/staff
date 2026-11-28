import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import React from "react";
import TabBarButton from "@/components/TabBar/TabBarButton";
import { colors } from '@/constants/colors';

export default function TabBar({ state, descriptors, navigation }) {

    const insets = useSafeAreaInsets();

    return (
        <View style={[styles.container, { paddingBottom: insets.bottom }]}>
            {state.routes.map((route, i) => {
                const { options } = descriptors[route.key]

                if (options?.tabBarIcon !== undefined) {

                    const label =
                        options.tabBarLabel !== undefined ? options.tabBarLabel :
                        options.title !== undefined ? options.title :
                        route.name

                    const onPress = () => {
                        const event = navigation.emit({
                            type: 'tabPress',
                            target: route.key,
                            canPreventDefault: true
                        })

                        if (!isFocused && !event.defaultPrevented) {
                            navigation.navigate(route.name, route.params)
                        }
                    }

                    const onLongPress = () => {
                        navigation.emit({
                            type: 'tabLongPress',
                            target: route.key,
                        })
                    }

                    const isFocused = state.index === i

                    return (
                        <TabBarButton key={label}
                                      label={label}
                                      tabBarIcon={options.tabBarIcon}
                                      tabBarBadge={options.tabBarBadge}
                                      tabBarBadgeStyle={options.tabBarBadgeStyle}
                                      onPress={onPress}
                                      onLongPress={onLongPress}
                                      isFocused={isFocused} />
                    );

                }
            })}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        paddingTop: 10,
        paddingBottom: 4,
        borderTopWidth: 1,
        borderTopColor: colors.divider,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        elevation: 8,
    },
})