import { useSupabaseClient, useUser } from '@supabase/auth-helpers-react'
import { useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Alert, View, Image } from 'react-native'


export default function StartScreen() {

    // const user = useUser()
    // const supabase = useSupabaseClient()
    //
    // const emailRef = useRef('')
    // const codeRef = useRef('')

    const navigation = useRouter()
    //
    // const [loginLoading, setLoginLoading] = useState(false)
    // const [otpSent, setOtpSent] = useState(false)
    //
    // const [resendOtpCount, setResendOtpCount] = useState(0)
    //
    // useEffect(() => {
    //     if (resendOtpCount > 0) {
    //         setTimeout(() => {
    //             setResendOtpCount(resendOtpCount - 1)
    //         }, 1000)
    //     }
    // }, [resendOtpCount])
    // const loginPressed = async () => {
    //     setLoginLoading(true)
    //
    //     const { data, error } = await supabase.auth.verifyOtp({
    //         email: emailRef.current.trim(),
    //         token: codeRef.current.trim(),
    //         type: 'email'
    //     })
    //
    //     setLoginLoading(false)
    //
    //     if (error) {
    //         console.error(error)
    //         Alert.alert('Error', error.message)
    //         setOtpSent(false)
    //     } else {
    //         // Alert.alert("Success", "You are now logged in.")
    //         console.log(data.session)
    //         navigation.replace('/orders')
    //     }
    // }
    //
    // const getCodePressed = async () => {
    //     setLoginLoading(true)
    //
    //     const { data, error } = await supabase.auth.signInWithOtp({
    //         email: emailRef.current.trim(),
    //         options: {
    //             shouldCreateUser: false
    //         }
    //     })
    //
    //     if (error) {
    //         console.error(error)
    //         Alert.alert('Error', error.message)
    //     } else {
    //         Alert.alert('Success', 'Please check your email for a OTP code.')
    //         setOtpSent(true)
    //         setResendOtpCount(60)
    //     }
    //     setLoginLoading(false)
    // }

    console.log('START')
    useEffect(() => {
        setTimeout(() => {
            navigation.replace('/orders')
        }, 1000)
    })

    return (
        <View className="flex-1 items-center justify-center bg-white">
            <StatusBar style="dark"/>
            <Image source={require('@/assets/images/logos/logo-wide.png')} resizeMode="contain" resizeMethod="scale"
                   className="w-4/5 mx-auto"/>
            <ActivityIndicator size="large" color="rgba(50, 50, 50, 0.5)"/>
        </View>

        // <View className="flex-1 items-center justify-center bg-white">
        //     <StatusBar style="dark"/>
        //     <Image source={require('@/assets/images/logos/logo-wide.png')} resizeMode='contain' resizeMethod='scale'
        // className="w-4/5 mx-auto"/> {user? ( <Text>Hi</Text> ) : ( <View className='p-4'> <Text
        // className='text-center'>Please enter your email and an OTP code</Text> <View className='flex-row rounded-2xl
        // items-center px-4 my-4 w-full border-green-600 border'>  <Icon name='mail' size={26} color={colors.text}/>
        // <TextInput className='py-4 items-center ml-2 mr-0 flex-1' placeholder='Please enter your email.'
        // onChangeText={val => emailRef.current = val} keyboardType="email-address" autoComplete='email'
        // autoCapitalize="none" clearButtonMode='always'/> </View>  {otpSent? (<>  <View className='flex-row
        // rounded-2xl items-center px-4 mt-2 w-full border-green-600 border'>  <Icon name='password' size={26}
        // color={colors.text}/>  <TextInput className='py-4 items-center ml-2 mr-0 flex-1' placeholder='Please enter
        // your OTP code.' onChangeText={val => codeRef.current = val} keyboardType="number-pad" autoCapitalize="none"
        // clearButtonMode='always'/> </View> {resendOtpCount > 0? <Text className='text-right text-xs my-2
        // text-gray-600'>Resend OTP in <Text className='font-bold'>{resendOtpCount} seconds</Text></Text> :
        // <TouchableOpacity onPress={getCodePressed}><Text className='text-right text-xs my-1 p-1 font-extrabold
        // text-green-600'>Resend OTP</Text></TouchableOpacity> }  <LoadingButton text='Log in' loading={loginLoading}
        // onPress={loginPressed}/>  </>) : (<>  <LoadingButton text='Get Code' loading={loginLoading}
        // onPress={getCodePressed}/>  </>)}  </View>) }  </View>
    )
}
