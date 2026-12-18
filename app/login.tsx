import auth from '@react-native-firebase/auth';
import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, ChevronDownIcon, ChevronLeftIcon } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    BackHandler,
    Dimensions,
    Keyboard,
    KeyboardAvoidingView,
    Linking,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import CustomAlert from '../Components/ui/CustomAlert';
import GradientButton from '../Components/ui/GradientButton';
import { useAuth } from '../context/AuthContext';
import { verifyFirebaseToken, requestOtp, verifyOtp, switchRole } from '../services/userService';

type SignupRole = 'CREATOR' | 'FREELANCER' | 'BRAND' | 'AGENCY';

// Firebase throws raw, technical error text (e.g. "[auth/invalid-verification-code]
// The sms verification code used to create the phone auth credential is invalid...")
// straight from confirm.confirm(otp) — map the codes users actually hit to plain copy
// instead of surfacing that directly.
function friendlyOtpError(error: any): string {
    const code = error?.code || '';
    if (code.includes('invalid-verification-code')) return 'Invalid OTP. Please check the code and try again.';
    if (code.includes('code-expired')) return 'This OTP has expired. Please request a new one.';
    if (code.includes('session-expired') || code.includes('invalid-verification-id')) return 'Session expired. Please request a new OTP.';
    if (code.includes('too-many-requests')) return 'Too many attempts. Please try again later.';
    if (code.includes('network')) return 'Network error. Please check your connection and try again.';
    if (!code && /timed out/i.test(error?.message || '')) return error.message;
    return 'Invalid OTP. Please try again.';
}

// Dev-build test accounts, one per role (OTP 123456; the backend must list them in TEST_PHONE_NUMBERS).
// AGENCY reuses the Brand test number: the same account, signed in as its Agency profile.
const DEV_TEST_PHONES: Record<string, string> = { BRAND: '9991112228', AGENCY: '9991112228', CREATOR: '9991112229', FREELANCER: '9991112230' };

// Fictional numbers listed in Firebase Console → Authentication → Phone → "Phone numbers for testing".
// For these, Firebase's app-verification step (Play Integrity / reCAPTCHA) is skipped, so the
// fixed code is accepted instantly instead of signInWithPhoneNumber stalling on verification.
const FIREBASE_TEST_PHONES = new Set(['9444444499']);

// signInWithPhoneNumber / confirm() can hang forever when verification stalls; fail instead of spinning.
const FIREBASE_TIMEOUT_MS = 30000;
function withTimeout<T>(p: Promise<T>, message: string): Promise<T> {
    return Promise.race([
        p,
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error(message)), FIREBASE_TIMEOUT_MS)),
    ]);
}

export default function LoginScreen() {
    const router = useRouter();
    const params = useLocalSearchParams<{ role?: string; autoTest?: string }>();
    const paramRole = params.role?.toUpperCase();
    const role: SignupRole = paramRole === 'FREELANCER' || paramRole === 'BRAND' || paramRole === 'AGENCY' ? paramRole : 'CREATOR';
    // Opened from Get Started (no role chosen yet) vs from Role Selection (role chosen before login).
    const roleChosen = Boolean(paramRole);

    const { login } = useAuth();

    const [phoneNumber, setPhoneNumber] = useState('');
    const [otp, setOtp] = useState('');
    const [confirm, setConfirm] = useState<any>(null);
    const [devCode, setDevCode] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [sendingOtp, setSendingOtp] = useState(false);
    const [step, setStep] = useState(1); // 1: Phone, 2: OTP
    const [countdown, setCountdown] = useState(0);
    const otpInputRef = useRef<TextInput>(null);
    // Android's SMS auto-retrieval can sign the user into Firebase in the
    // background (triggering the onAuthStateChanged listener below) at the same
    // moment the user taps Next (triggering handleVerifyOtp) — both call
    // Firebase's confirm/verify independently with no coordination, which can
    // trip Firebase's own "too many requests" abuse guard even though neither
    // side did anything wrong, while the other side quietly finishes and
    // navigates home — hence an error showing right as the app enters Home.
    // This flag makes the two paths mutually exclusive: whichever gets there
    // first wins, the other bails out instead of firing a redundant attempt.
    const verifyingRef = useRef(false);
    const phoneScrollRef = useRef<ScrollView>(null);
    const phoneFieldY = useRef(0);

    const scrollToPhoneField = () => {
        phoneScrollRef.current?.scrollTo({ y: Math.max(phoneFieldY.current - 100, 0), animated: true });
    };

    // Inline validation errors
    const [phoneError, setPhoneError] = useState<string | null>(null);
    const [otpError, setOtpError] = useState<string | null>(null);
    // Drives the tap-catcher overlay below — see its comment for why this
    // exists instead of relying on the TextInput's own tap-to-focus.
    const [otpFocused, setOtpFocused] = useState(false);
    const [agreedToTerms, setAgreedToTerms] = useState(false);

    // Status Modal state
    const [statusModal, setStatusModal] = useState({
        visible: false,
        title: '',
        message: '',
    });

    const showStatus = (title: string, message: string) => {
        setStatusModal({ visible: true, title, message });
    };

    // Countdown timer
    useEffect(() => {
        let interval: ReturnType<typeof setInterval>;
        if (countdown > 0) {
            interval = setInterval(() => {
                setCountdown((prev) => prev - 1);
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [countdown]);

    const { height: windowHeight } = useWindowDimensions();
    const screenHeight = Dimensions.get('screen').height;
    const offScreenY = screenHeight + 100;
    const otpTranslateY = useSharedValue(offScreenY);

    const animatedSetStep = (newStep: number) => {
        if (newStep === 2) {
            setStep(2);
            otpTranslateY.value = withTiming(0, { duration: 400, easing: Easing.out(Easing.cubic) });
        } else if (newStep === 1) {
            otpTranslateY.value = withTiming(offScreenY, { duration: 350, easing: Easing.in(Easing.cubic) });
            setTimeout(() => setStep(1), 350);
        }
    };

    const otpAnimatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: otpTranslateY.value }],
    }));

    // Phone step: go back to the screen that opened Log in; with nothing underneath, the old fallback.
    const leaveLogin = () => {
        if (router.canGoBack()) router.back();
        else router.replace(roleChosen ? '/role-selection' : '/onboarding/splash1?step=4');
    };

    // Android back button
    useEffect(() => {
        const backAction = () => {
            if (step === 2) {
                animatedSetStep(1);
                return true;
            } else {
                leaveLogin();
                return true;
            }
        };
        const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
        return () => backHandler.remove();
    }, [step, screenHeight, roleChosen]);

    /**
     * After the backend accepts the OTP: save the session and open the home screen.
     * With no role chosen before login the backend signs in as Creator, so:
     *  - a returning user with a profile in another role is moved to that role;
     *  - a user with no profile in any role is marked as still needing Role Selection
     *    (common home, sign-up pop-up on actions).
     * With a role chosen first (Role Selection → Login), behaviour is unchanged.
     */
    const finishLogin = async (res: Awaited<ReturnType<typeof verifyFirebaseToken>>, cleanPhone: string) => {
        let session = {
            token: res.token as string | undefined,
            refreshToken: res.refreshToken as string | undefined,
            role: ((res.user?.role as string | undefined) ?? role) as string,
            id: res.user?.id as string | undefined,
            isProfileCompleted: Boolean(res.isProfileCompleted),
            profiles: res.profiles as any,
        };
        let needsRoleSelection = false;

        if (!roleChosen && !session.isProfileCompleted) {
            const available = res.availableRoles ?? [];
            if (available.length && session.token) {
                const switched = await switchRole(session.token, available[0]);
                const d = switched.data;
                if (switched.success && d?.tokens?.accessToken) {
                    session = {
                        token: d.tokens.accessToken,
                        refreshToken: d.tokens.refreshToken,
                        role: d.user?.role ?? available[0],
                        id: d.user?.id ?? session.id,
                        isProfileCompleted: Boolean(d.isProfileCompleted),
                        profiles: d.profiles ?? session.profiles,
                    };
                }
            } else if (!available.length) {
                needsRoleSelection = true;
            }
        }

        login({ phone: cleanPhone, ...session, needsRoleSelection });
        router.replace('/welcome');
    };

    // Listen to Firebase Auth state for automatic SMS verification (Android auto-retrieval)
    useEffect(() => {
        if (step !== 2) return;

        const unsubscribe = auth().onAuthStateChanged(async (user) => {
            if (user && user.phoneNumber === `+91${phoneNumber.replace(/\s+/g, '')}` && !verifyingRef.current) {
                verifyingRef.current = true;
                setLoading(true);
                setOtpError(null);
                try {
                    const idToken = await user.getIdToken();
                    const cleanPhone = phoneNumber.replace(/\s+/g, '');
                    const res = await verifyFirebaseToken(idToken, role);

                    if (!res.success) {
                        setOtpError(res.error || 'Invalid OTP.');
                        return;
                    }

                    await finishLogin(res, cleanPhone);
                } catch (error: any) {
                    setOtpError(friendlyOtpError(error));
                } finally {
                    setLoading(false);
                    verifyingRef.current = false;
                }
            }
        });

        return () => unsubscribe();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [step, phoneNumber, role]);

    // ── Validation ──
    const validatePhone = (v: string): string | null => {
        const digits = v.replace(/\D/g, '');
        if (!digits) return 'Mobile number is required';
        if (digits.length !== 10) return 'Enter a valid 10-digit mobile number';
        if (!/^[6-9]/.test(digits)) return 'Number must start with 6, 7, 8 or 9';
        return null;
    };

    // ── Handlers ──
    const handleRequestOtp = async () => {
        const err = validatePhone(phoneNumber);
        if (err) { setPhoneError(err); return; }
        setPhoneError(null);
        setOtpError(null);

        Keyboard.dismiss();
        setSendingOtp(true);

        try {
            // Sign out of any previous Firebase session to ensure a clean new OTP flow
            // — this alone is enough; a second unconditional signOut() right after was
            // pure dead weight, adding a whole extra network round-trip before the SMS
            // request even started (every bit counts toward how fast the code arrives).
            if (auth().currentUser) {
                await auth().signOut();
            }
            const cleanPhone = phoneNumber.replace(/\s+/g, '');
            console.log("=== START OTP ===");
            console.log("PHONE:", cleanPhone);
            auth().settings.appVerificationDisabledForTesting = FIREBASE_TEST_PHONES.has(cleanPhone);
            const confirmation = await withTimeout(
                auth().signInWithPhoneNumber(`+91${cleanPhone}`),
                'Sending OTP timed out. Please check your connection and try again.',
            );
            console.log("CONFIRMATION:", confirmation);
            setConfirm(confirmation);
            setCountdown(60);
            animatedSetStep(2);
            setTimeout(() => {
                otpInputRef.current?.focus();
            }, 500);
        } catch (error: any) {
            console.log("ERROR MESSAGE:", error?.message);
            console.log("ERROR CODE:", error?.code);
            console.log("ERROR NAME:", error?.name);
            console.log("NATIVE ERROR:", error);
            console.log("ERROR KEYS:", Object.getOwnPropertyNames(error || {}));
            showStatus("Error", error.message || "Failed to send OTP.");
        } finally {
            setSendingOtp(false);
        }
    };

    // TEMPORARY — Brand-testing convenience only, not for production. Skips
    // the phone/OTP screens entirely and logs straight in against the
    // backend's own TEST_PHONE_NUMBERS bypass (see otp.service.js), which is
    // a fixed mobileNumber/code pair the backend accepts with zero real SMS
    // and zero Firebase involvement. This used to round-trip through real
    // Firebase phone-auth against the same test number, but Firebase applies
    // its own rate limiting on top regardless of the number being a fixed
    // test one, which was blocking fast repeated demo access — going
    // straight to the backend's own test-number path avoids Firebase (and
    // its rate limit) entirely. Remove this function and its button once
    // Brand no longer needs fast test access.
    const [skippingBrand, setSkippingBrand] = useState(false);
    const handleSkipBrandLogin = async () => {
        setSkippingBrand(true);
        try {
            // Dev builds: a test account per role (backend TEST_PHONE_NUMBERS). Release: Brand only, as before.
            const testPhone = __DEV__ ? DEV_TEST_PHONES[role] : '9991112228';
            const testRole = __DEV__ ? role : 'BRAND';
            const sendRes = await requestOtp(testPhone, testRole as any);
            if (!sendRes.success) {
                showStatus('Error', sendRes.error || 'Test login failed.');
                return;
            }
            const res = await verifyOtp(testPhone, '123456', testRole as any);
            if (!res.success) {
                showStatus('Error', res.error || 'Test login failed.');
                return;
            }
            login({
                phone: testPhone,
                token: res.token,
                refreshToken: res.refreshToken,
                role: (res.user?.role as string) ?? testRole,
                id: res.user?.id,
                isProfileCompleted: Boolean(res.isProfileCompleted),
                profiles: res.profiles as any,
            });
            router.replace('/welcome');
        } catch (error: any) {
            showStatus('Error', error?.message || 'Test login failed.');
        } finally {
            setSkippingBrand(false);
        }
    };

    // Dev builds only: digitag://login?role=CREATOR&autoTest=1 runs the test login without a tap
    // (lets a connected PC log the phone in over adb, which can open links but not tap on MIUI).
    useEffect(() => {
        if (__DEV__ && params.autoTest === '1') handleSkipBrandLogin();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [params.autoTest]);

    const handleVerifyOtp = async () => {
        if (!otp.trim()) { setOtpError('Please enter the OTP.'); return; }
        if (!/^\d+$/.test(otp)) { setOtpError('OTP must contain digits only.'); return; }
        if (otp.length !== 6) { setOtpError('OTP must be exactly 6 digits.'); return; }
        // Auto-retrieval may already be verifying this same code in the background
        // (see the onAuthStateChanged listener above) — don't fire a redundant,
        // competing verification attempt on top of it.
        if (verifyingRef.current) return;
        verifyingRef.current = true;

        setLoading(true);
        setOtpError(null);
        try {
            const cleanPhone = phoneNumber.replace(/\s+/g, '');
            const expectedPhone = `+91${cleanPhone}`;
            let currentUser = auth().currentUser;

            // If already signed in automatically via SMS retriever, skip confirm.confirm
            if (!currentUser || currentUser.phoneNumber !== expectedPhone) {
                if (!confirm) {
                    setOtpError('Session expired. Request OTP again.');
                    return;
                }
                await withTimeout(confirm.confirm(otp), 'Verification timed out. Please try again.');
                currentUser = auth().currentUser;
            }

            if (!currentUser) throw new Error('Verification failed.');

            const idToken = await currentUser.getIdToken();
            const res = await verifyFirebaseToken(idToken, role);

            if (!res.success) {
                setOtpError(res.error || 'Invalid OTP.');
                return;
            }

            await finishLogin(res, cleanPhone);
        } catch (error: any) {
            setOtpError(friendlyOtpError(error));
        } finally {
            setLoading(false);
            verifyingRef.current = false;
        }
    };

    return (
        <View className="flex-1 bg-black">
            <LinearGradient
                colors={['#020821', '#020821']}
                style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            />
            {/* Bottom Graphic */}
            <Image
                source={require('../assets/login-bottom.png')}
                style={{ position: 'absolute', bottom: -190, left: 0, right: 0, width: '100%', aspectRatio: 1760 / 486 }}
                resizeMode="contain"
            />
            <SafeAreaView className="flex-1" edges={['top', 'left', 'right']}>
                {/* ── STEP 1: Phone ── */}
                <View className="flex-1">
                    {/* Back to wherever Log in was opened from (home, role picker…). */}
                    <TouchableOpacity
                        className="w-11 h-11 rounded-full border border-[#4d4d63] justify-center items-center ml-6 mt-2"
                        onPress={leaveLogin}
                        accessibilityRole="button"
                        accessibilityLabel="Back"
                    >
                        <ChevronLeftIcon color="white" size={22} />
                    </TouchableOpacity>
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        style={{ flex: 1 }}
                    >
                        <ScrollView
                            ref={phoneScrollRef}
                            contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 30 }}
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={false}
                        >
                            {/* Header Area — now inside the ScrollView, at the top of the page */}
                            <View style={{ position: 'relative' }} className="pt-[5%] pb-4">
                                {/* Intro Logo */}
                                <View className="justify-center items-center pt-2">
                                    <Image
                                        source={require('../assets/digitag-Logo.png')}
                                        style={{ width: 130, height: 130 * (159 / 504) }}
                                        resizeMode="contain"
                                    />
                                    <Image
                                        source={require('../assets/login.png')}
                                        style={{ width: 410, height: 280 }}
                                        resizeMode="contain"
                                    />
                                </View>
                            </View>

                            

                          <View className="flex-row items-center justify-center mb-2">
                              <Text className="text-white font-poppins-semibold text-[42px] text-center">Login</Text>
                              <Text className="text-[20px] ml-1 absolute right-0 bottom-20 mr-20">✨</Text>
                          </View>

                            <Text className="text-[#A0A0B0] font-poppins-regular text-[12px] text-center mb-9 leading-5 px-3">
                                Enter your mobile number and we&apos;ll send {`\n`}you a verification code to get started
                            </Text>

                            {/* Phone Input */}
                            <View
                                onLayout={(e) => { phoneFieldY.current = e.nativeEvent.layout.y; }}
                                className={`flex-row rounded-full border-[#766B9C] border px-4 py-[8px] items-center mb-2 w-full min-h-[60px] ${phoneError ? 'border border-red-500' : ''}`}
                            >
                                {/* Country Code */}
                                <View className="flex-row items-center border-r border-[#4f4066] pr-[10px] mr-[10px]">
                                    <View className="w-7 h-7 rounded-full overflow-hidden mr-2 items-center justify-center bg-white">
                                        <Text style={{ fontSize: 20, lineHeight: 22 }}>🇮🇳</Text>
                                    </View>
                                    <Text className="text-white font-poppins-semibold text-[14px] mr-1">+91</Text>
                                    <ChevronDownIcon color="white" size={16} />
                                </View>
                                <TextInput
                                    className="flex-1 text-white text-[16px] min-h-[30px]"
                                    placeholder="Enter Mobile Number"
                                    placeholderTextColor="#999BAC"
                                    keyboardType="phone-pad"
                                    value={phoneNumber}
                                    onChangeText={(v) => {
                                        const digits = v.replace(/\D/g, '').slice(0, 10);
                                        setPhoneNumber(digits);
                                        if (phoneError) setPhoneError(null);
                                    }}
                                    onFocus={scrollToPhoneField}
                                    maxLength={10}
                                />
                            </View>

                            {/* Phone inline error */}
                            {phoneError ? (
                                <Text className="text-red-400 font-poppins-regular text-[12px] text-center mb-3">
                                    {phoneError}
                                </Text>
                            ) : <View className="mb-3" />}

                            <TouchableOpacity
                                activeOpacity={0.8}
                                onPress={() => setAgreedToTerms((prev) => !prev)}
                                className="flex-row items-start mb-5"
                            >
                                <View
                                    style={{
                                        width: 20,
                                        height: 20,
                                        borderRadius: 5,
                                        borderWidth: 1.5,
                                        borderColor: agreedToTerms ? '#7352DD' : '#4d4d63',
                                        backgroundColor: agreedToTerms ? '#7352DD' : 'transparent',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        marginRight: 10,
                                        marginTop: 1,
                                    }}
                                >
                                    {agreedToTerms && <Check color="#FFFFFF" size={13} strokeWidth={3} />}
                                </View>
                                <Text className="text-[#A0A0B0] font-poppins-regular text-[11px] leading-[18px] flex-1">
                                    By continuing, I confirm that i am at least 18 years old, and agree to{' '}
                                    <Text
                                        className="text-[#D1E61A] font-poppins-bold"
                                        onPress={() => Linking.openURL('https://thedigitag.ai/terms-and-conditions').catch(() => { })}
                                    >Terms &amp; Conditions</Text>
                                    {' '}and{' '}
                                    <Text
                                        className="text-[#D1E61A] font-poppins-bold"
                                        onPress={() => Linking.openURL('https://thedigitag.ai/privacy-policy').catch(() => { })}
                                    >Privacy Policy</Text>
                                </Text>
                            </TouchableOpacity>

                            {sendingOtp ? (
                                <View className="items-center my-5">
                                    <ActivityIndicator color="#C3CE21" />
                                    <Text className="text-[#C3CE21] font-poppins-regular text-[13px] mt-2">Sending OTP...</Text>
                                </View>
                            ) : loading ? (
                                <ActivityIndicator color="#C3CE21" className="my-5" />
                            ) : agreedToTerms ? (
                                <GradientButton title="Get OTP" onPress={handleRequestOtp} className="w-full mb-5" />
                            ) : (
                                <TouchableOpacity
                                    activeOpacity={1}
                                    className="w-full h-[60px] rounded-full bg-[#1C1C28] border border-white/5 items-center justify-center mb-5"
                                >
                                    <Text className="text-[#5A5A6D] font-poppins-semibold text-[20px]">Get OTP</Text>
                                </TouchableOpacity>
                            )}

                            {/* TEMPORARY — Brand-testing only, see handleSkipBrandLogin above. */}
                            {(role === 'BRAND' || __DEV__) && (
                                <TouchableOpacity
                                    className="items-center mb-4"
                                    onPress={handleSkipBrandLogin}
                                    disabled={skippingBrand}
                                >
                                    {skippingBrand ? (
                                        <ActivityIndicator color="#214EE7" />
                                    ) : (
                                        <Text className="text-[#214EE7] font-poppins-semibold text-[14px]">
                                            {`Skip — Test Mode (${role === 'BRAND' ? 'Brand' : role === 'AGENCY' ? 'Agency' : role === 'FREELANCER' ? 'Freelancer' : 'Creator'})`}
                                        </Text>
                                    )}
                                </TouchableOpacity>
                            )}

                            <Text className="text-[#3a3a4a] font-poppins-regular text-[11px] text-center mb-8 mt-6">
                                v{Constants.expoConfig?.version}
                            </Text>
                        </ScrollView>
                    </KeyboardAvoidingView>
                </View>

                {/* ── STEP 2: OTP (Animated Slide-In Overlay) ── */}
                <Animated.View
                    style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 100, backgroundColor: '#000000' }, otpAnimatedStyle]}
                >
                    <LinearGradient colors={['#000000', '#201242']} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
                    <View className="flex-1">
                        {/* Fixed Header Area for Step 2 */}
                        <View className="pt-10 px-6">
                            {/* Back Button */}
                            <TouchableOpacity
                                className="w-11 h-11 rounded-full border border-[#4d4d63] justify-center items-center mb-6 mt-[40px]"
                                onPress={() => animatedSetStep(1)}
                            >
                                <ChevronLeftIcon color="white" size={22} />
                            </TouchableOpacity>
                        </View>

                        <KeyboardAvoidingView
                            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                            style={{ flex: 1 }}
                        >
                            <ScrollView
                                contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24 }}
                                keyboardShouldPersistTaps="handled"
                                showsVerticalScrollIndicator={false}
                            >
                                <View className="px-6">
                                    <Text className="text-white font-poppins-semibold text-[26px] mb-[10px]">Enter the Code</Text>
                                    <Text className="text-[#A0A0B0] font-poppins-regular text-[14px] mb-6">
                                        Enter OTP Received on{' '}
                                        <Text className="text-white font-poppins-semibold">+91 {phoneNumber}</Text>
                                    </Text>

                                    {/* Dev OTP Banner */}
                                    {devCode && (
                                        <View
                                            style={{
                                                backgroundColor: 'rgba(195,206,33,0.12)',
                                                borderWidth: 1,
                                                borderColor: 'rgba(195,206,33,0.45)',
                                                borderRadius: 12,
                                                paddingHorizontal: 14,
                                                paddingVertical: 10,
                                                marginBottom: 18,
                                                alignItems: 'center',
                                            }}
                                        >
                                            <Text style={{ color: '#C3CE21', fontSize: 10, fontWeight: '700', letterSpacing: 1 }}>
                                                DEV OTP (no SMS yet)
                                            </Text>
                                            <Text style={{ color: '#fff', fontSize: 22, fontWeight: '700', letterSpacing: 6, marginTop: 4 }}>
                                                {devCode}
                                            </Text>
                                        </View>
                                    )}

                                    {/* 6-Digit OTP Boxes */}
                                    <View className="relative mb-[20px]">
                                        <View
                                            pointerEvents="none"
                                            className="flex-row justify-between gap-[8px] px-[4px]"
                                        >
                                            {[0, 1, 2, 3, 4, 5].map((index) => {
                                                const digit = otp[index];
                                                const isActive = otp.length === index;
                                                return (
                                                    <View
                                                        key={index}
                                                        className={`flex-1 aspect-square rounded-[18px] border justify-center items-center ${isActive ? 'border-white' : 'border-white/10'}`}
                                                    >
                                                        <Text className="text-white text-[22px] font-poppins-semibold">{digit || ''}</Text>
                                                    </View>
                                                );
                                            })}
                                        </View>

                                        {/* Real input overlays the whole row (transparent, not 1px) so tap-to-focus
                                            and the OS long-press "Paste" action both land on an actual text field
                                            instead of a decorative box — pasting a copied OTP now works. */}
                                        <TextInput
                                            ref={otpInputRef}
                                            className="absolute top-0 left-0 right-0 bottom-0 opacity-[0.01]"
                                            value={otp}
                                            onChangeText={(v) => setOtp(v.replace(/[^0-9]/g, '').slice(0, 6))}
                                            onFocus={() => setOtpFocused(true)}
                                            onBlur={() => setOtpFocused(false)}
                                            keyboardType="number-pad"
                                            textContentType="oneTimeCode"
                                            autoComplete="sms-otp"
                                            maxLength={6}
                                            editable={step === 2}
                                            caretHidden
                                            contextMenuHidden={false}
                                        />

                                        {/* Tap-catcher — iOS's own tap-to-focus on this transparent TextInput is
                                            unreliable right after a blur (the first tap after the keyboard closes
                                            can silently miss the native hit-test; a second always lands). Rather
                                            than guess why, this sits on top ONLY while unfocused and guarantees
                                            an explicit .focus() call reaches the ref; the instant it focuses this
                                            unmounts (pointerEvents "none"), handing every later tap — including
                                            the OS long-press "Paste" gesture — straight to the real TextInput. */}
                                        {!otpFocused && (
                                            <Pressable
                                                style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
                                                onPress={() => otpInputRef.current?.focus()}
                                            />
                                        )}
                                    </View>

                                    {/* OTP inline error */}
                                    {otpError ? (
                                        <Text className="text-red-400 font-poppins-regular text-[13px] text-center mb-4">
                                            {otpError}
                                        </Text>
                                    ) : null}

                                    {/* Countdown / resend info */}
                                    {countdown > 0 ? (
                                        <Text className="text-[#D4D4D4] font-poppins-regular text-[14px] text-center mb-8">
                                            You can resend the code in {countdown} seconds
                                        </Text>
                                    ) : (
                                        <Text className="text-[#D4D4D4] font-poppins-regular text-[14px] text-center mb-8">
                                            Did not receive the code?
                                        </Text>
                                    )}

                                    {loading ? (
                                        <ActivityIndicator color="#C3CE21" className="my-5" />
                                    ) : (
                                        <GradientButton title="Next" onPress={handleVerifyOtp} className="w-full mb-5" />
                                    )}

                                    <TouchableOpacity
                                        className="mt-6 mb-10 items-center"
                                        onPress={handleRequestOtp}
                                        disabled={countdown > 0 || loading}
                                        style={{ opacity: countdown > 0 ? 0.5 : 1 }}
                                    >
                                        <Text className="text-[#A58BFF] font-poppins-semibold text-[16px]">Resend OTP</Text>
                                    </TouchableOpacity>
                                </View>
                            </ScrollView>
                        </KeyboardAvoidingView>
                    </View>
                </Animated.View>
            </SafeAreaView>

            {/* ── Custom Status Modal ── */}
            <CustomAlert
                visible={statusModal.visible}
                title={statusModal.title}
                message={statusModal.message}
                onClose={() => setStatusModal({ ...statusModal, visible: false })}
                role={role as any}
            />
        </View>
    );
}