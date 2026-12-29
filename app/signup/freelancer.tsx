import AsyncStorage from '@react-native-async-storage/async-storage';
import EmailVerifyModal from '@/Components/EmailVerifyModal';
import { useFocusField } from '@/Components/useFocusField';
import IgVerifyModal from '@/Components/IgVerifyModal';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import * as ExpoLinking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { ChevronDownIcon, ChevronLeftIcon, ImageIcon } from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    BackHandler,
    KeyboardAvoidingView,
    Linking,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import ProfileTypeDropdown from '../../Components/ui/ProfileTypeDropdown';
import { useAuth } from '../../context/AuthContext';
import { useLocationSuggestions } from '../../hooks/useLocationSuggestions';
import { prepareImageForUpload } from '../../services/imageResize';
import {
    createFreelancerProfile,
    getCategories,
    getInstagramVerificationStatus,
    getMyFreelancerProfile,
    getReusableInstagramAccount,
    getMySocialVerifications,
    getSocialVerificationStatus,
    listInstagramAccounts,
    reuseInstagramAccount,
    startInstagramVerification,
    startSocialVerification,
    updateFreelancerProfile,
    uploadImage,
} from '../../services/userService';
import { toStoredHandle } from '../../services/socialLinks';

const EMAIL_FORMAT_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LANGUAGES = ['English', 'Hindi', 'Telugu', 'Tamil', 'Kannada', 'Marathi', 'Malayalam', 'Bengali'];
const LEVELS = [
    { key: 'BEGINNER', label: '1-2 yrs exp' },
    { key: 'INTERMEDIATE', label: '2-5 yrs exp' },
    { key: 'EXPERT', label: '5+ yrs experience' },
];
const AVAILABILITY_OPTIONS = [
    { key: 'AVAILABLE', label: 'Available' },
    { key: 'BUSY', label: 'Busy' },
    { key: 'NOT_AVAILABLE', label: 'Not Available' },
];

// Input length limits — frontend-only guardrails so users can't submit
// absurdly short/long values; kept generous enough not to block real names/bios.
const NAME_MIN_LENGTH = 2;
const NAME_MAX_LENGTH = 50;
const EMAIL_MAX_LENGTH = 254; // RFC 5321 max mailbox length
const BIO_MIN_LENGTH = 10;
const BIO_MAX_LENGTH = 1000;
const SKILLS_MIN_LENGTH = 2;
const SKILLS_MAX_LENGTH = 150;

// Character-set guardrails — strip disallowed characters as the user types
// rather than only flagging them on submit.
// Name: letters (incl. non-Latin scripts) and spaces only, no digits/symbols.
const sanitizeName = (v: string) => v.replace(/[^\p{L}\s]/gu, '');
// Bio: letters/digits/spaces plus ordinary prose punctuation — free text
// still needs periods, commas, apostrophes etc. to be usable.
const sanitizeBio = (v: string) => v.replace(/[^\p{L}\p{N}\s.,!?'"()\-:;&\n]/gu, '');
// Email: only characters valid in an email address.
const sanitizeEmail = (v: string) => v.replace(/[^a-zA-Z0-9@._%+-]/g, '');
// Skills: comma-separated list — letters/digits/spaces plus the handful of
// symbols real skill names use (C++, UI/UX, SEO & Marketing).
const sanitizeSkills = (v: string) => v.replace(/[^\p{L}\p{N}\s,&+/-]/gu, '');
// Splits/trims/dedupes the raw comma list into the actual skill entries that
// get submitted — shared by validation and the submit payload so they never
// disagree about what counts as "at least one skill".
const parseSkills = (v: string) => Array.from(new Set(v.split(',').map(s => s.trim()).filter(Boolean)));

const ACCENT = '#F26930';

// --- Sub-components ---

const CircularProgress = ({ current, total }: { current: number; total: number }) => {
    const size = 64;
    const strokeWidth = 4;
    const center = size / 2;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const progress = (current / total) * circumference;

    return (
        <View className="items-center justify-center">
            <Svg width={size} height={size}>
                <Circle
                    cx={center}
                    cy={center}
                    r={radius}
                    stroke="#2A2A2A"
                    strokeWidth={strokeWidth}
                    fill="none"
                />
                <Circle
                    cx={center}
                    cy={center}
                    r={radius}
                    stroke={ACCENT}
                    strokeWidth={strokeWidth}
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference - progress}
                    strokeLinecap="round"
                    fill="none"
                    transform={`rotate(-90, ${center}, ${center})`}
                />
            </Svg>
            <View className="absolute">
                <Text className="text-white text-[16px] font-poppins-semibold">
                    {current}/{total}
                </Text>
            </View>
        </View>
    );
};

const FormField = ({
    label,
    required,
    placeholder,
    value,
    onChangeText,
    multiline,
    keyboardType = 'default',
    error,
    maxLength,
    minLength,
}: any) => {
    const len = (value || '').length;
    const belowMin = !!minLength && len > 0 && len < minLength;
    // Submit-time error takes priority; otherwise surface a live "too short"
    // hint as the user types, so they don't have to hit Next to learn a
    // field is too short. Overflow past maxLength is intentionally NOT
    // blocked here — the counter below just goes red — so nobody loses text
    // they already typed; the real cap is enforced on submit instead.
    const minHint = !error && belowMin ? `Minimum ${minLength} characters required (${len}/${minLength}).` : null;

    return (
        <View className="mb-5">
            <Text className="text-white font-poppins-regular text-[13px] mb-2 ml-1">
                {label} {required && <Text className="text-red-500">*</Text>}
            </Text>
            <TextInput
                placeholder={placeholder}
                placeholderTextColor="#555"
                multiline={multiline}
                numberOfLines={multiline ? 4 : 1}
                textAlignVertical={multiline ? 'top' : 'auto'}
                keyboardType={keyboardType}
                value={value}
                onChangeText={onChangeText}
                className={`bg-[#1A1A1A] text-white px-4 rounded-[12px] font-poppins-regular ${multiline ? 'py-4 h-32' : 'h-[56px]'
                    } ${error ? 'border border-red-500' : ''}`}
            />
            <View className="flex-row justify-between items-start mt-1.5 ml-1 mr-1">
                {error ? (
                    <Text className="text-red-500 text-[12px] flex-1">{error}</Text>
                ) : minHint ? (
                    <Text className="text-red-500 text-[12px] flex-1">{minHint}</Text>
                ) : <View />}
                {maxLength ? (
                    <Text className={`text-[11px] ${len > maxLength ? 'text-red-500' : 'text-[#666]'}`}>
                        {len}/{maxLength}
                    </Text>
                ) : null}
            </View>
        </View>
    );
};

const LocationField = ({ label = 'Location', required, placeholder, value, onChangeText, error }: any) => {
    const [focused, setFocused] = useState(false);
    const { suggestions } = useLocationSuggestions(value);

    return (
        <View className="mb-5" style={{ zIndex: focused ? 1000 : 1 }}>
            <Text className="text-white font-poppins-regular text-[13px] mb-2 ml-1">
                {label} {required && <Text className="text-red-500">*</Text>}
            </Text>
            <TextInput
                placeholder={placeholder}
                placeholderTextColor="#555"
                value={value}
                onChangeText={onChangeText}
                onFocus={() => setFocused(true)}
                onBlur={() => setTimeout(() => setFocused(false), 150)}
                className={`bg-[#1A1A1A] text-white px-4 rounded-[12px] font-poppins-regular h-[56px] ${error ? 'border border-red-500' : ''}`}
            />
            {error ? <Text className="text-red-500 text-[12px] mt-1.5 ml-1">{error}</Text> : null}
            {focused && suggestions.length > 0 && (
                <View
                    style={{
                        position: 'absolute', top: 86, left: 0, right: 0, maxHeight: 220,
                        backgroundColor: '#1E1E1E', borderRadius: 16, borderWidth: 1,
                        borderColor: 'rgba(255,255,255,0.15)', overflow: 'hidden', zIndex: 1000,
                    }}
                >
                    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                        {suggestions.map((place) => (
                            <TouchableOpacity
                                key={place.id}
                                onPress={() => { onChangeText(place.label); setFocused(false); }}
                                activeOpacity={0.7}
                                style={{ paddingHorizontal: 16, paddingVertical: 12 }}
                            >
                                <Text style={{ fontFamily: 'Poppins_500Medium', fontSize: 15, color: '#fff' }} numberOfLines={1}>{place.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>
            )}
        </View>
    );
};

const SelectField = ({ label, required, placeholder, options, selected, onSelect, multiSelect, itemKey = (i: any) => i, itemLabel = (i: any) => i, error }: any) => {
    const [modalVisible, setModalVisible] = useState(false);
    const [layout, setLayout] = useState({ x: 0, y: 0, width: 0, height: 0 });
    const triggerRef = useRef<View>(null);

    const isSelected = (option: any) => {
        const key = itemKey(option);
        if (multiSelect) return (selected as any[]).includes(key);
        return selected === key;
    };

    const handleSelect = (option: any) => {
        const key = itemKey(option);
        if (multiSelect) {
            const current = [...(selected as any[])];
            if (current.includes(key)) {
                onSelect(current.filter((item) => item !== key));
            } else {
                onSelect([...current, key]);
            }
        } else {
            onSelect(key);
            setModalVisible(false);
        }
    };

    const handleOpen = () => {
        if (triggerRef.current) {
            triggerRef.current.measureInWindow((x, y, width, height) => {
                setLayout({ x, y, width, height });
                setModalVisible(true);
            });
        }
    };

    const displayValue = useMemo(() => {
        if (multiSelect) {
            if (!selected || selected.length === 0) return placeholder;
            return options
                .filter((o: any) => selected.includes(itemKey(o)))
                .map((o: any) => itemLabel(o))
                .join(', ');
        }
        if (!selected) return placeholder;
        const found = options.find((o: any) => itemKey(o) === selected);
        return found ? itemLabel(found) : (typeof selected === 'string' ? selected : placeholder);
    }, [selected, options, placeholder]);

    return (
        <View className="mb-5" style={{ zIndex: modalVisible ? 1000 : 1 }}>
            <Text className="text-white font-poppins-regular text-[13px] mb-2 ml-1">
                {label} {required && <Text className="text-red-500">*</Text>}
            </Text>
            <TouchableOpacity
                ref={triggerRef}
                activeOpacity={0.8}
                onPress={handleOpen}
                className={`bg-[#131313] h-[64px] px-5 rounded-[16px] border flex-row items-center justify-between ${error ? 'border-red-500' : 'border-[#1E1E1E]'}`}
            >
                <Text className={`font-poppins-regular text-[15px] ${selected && (multiSelect ? selected.length > 0 : true) ? 'text-white' : 'text-[#555]'}`} numberOfLines={1}>
                    {displayValue}
                </Text>
                <ChevronDownIcon color="#FFFFFF" size={24} />
            </TouchableOpacity>
            {error ? <Text className="text-red-500 text-[12px] mt-1.5 ml-1">{error}</Text> : null}

            <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={() => setModalVisible(false)}>
                <Pressable
                    style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }}
                    onPress={() => setModalVisible(false)}
                >
                    <Pressable
                        onPress={(e) => e.stopPropagation()}
                        style={{
                            position: 'absolute',
                            top: layout.y + layout.height + 4,
                            left: layout.x,
                            width: layout.width,
                            maxHeight: 260,
                            borderRadius: 16,
                            overflow: 'hidden',
                            borderWidth: 1,
                            borderColor: 'rgba(255,255,255,0.15)',
                            backgroundColor: '#1E1E1E',
                        }}
                    >
                        <LinearGradient
                            colors={['rgba(40,40,40,0.98)', 'rgba(20,20,20,1)']}
                            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
                        />
                        <View style={{ padding: 8 }}>
                            <TouchableOpacity
                                onPress={() => setModalVisible(false)}
                                style={{ position: 'absolute', top: 8, right: 8, zIndex: 10, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }}
                                activeOpacity={0.7}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                                <Text style={{ color: '#fff', fontSize: 14, lineHeight: 16 }}>✕</Text>
                            </TouchableOpacity>
                            <ScrollView showsVerticalScrollIndicator={false} style={{ paddingTop: 8, maxHeight: 220 }} indicatorStyle="white">
                                {options.map((option: any) => {
                                    const key = itemKey(option);
                                    const lbl = itemLabel(option);
                                    const sel = isSelected(option);
                                    return (
                                        <TouchableOpacity
                                            key={key}
                                            onPress={() => handleSelect(option)}
                                            activeOpacity={0.7}
                                            style={{ paddingHorizontal: 16, paddingVertical: 14, marginBottom: 2, borderRadius: 10, backgroundColor: sel ? 'rgba(242,105,48,0.15)' : 'transparent' }}
                                        >
                                            <Text style={{ fontFamily: 'Poppins_500Medium', fontSize: 15, color: sel ? '#F26930' : '#fff' }}>
                                                {lbl}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </ScrollView>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>
        </View>
    );
};

const InstagramVerifyRow = ({
    value, onValueChange, verified, onVerifyPress, verifying,
}: any) => (
    <View className="mb-4">
        <Text className="text-white font-poppins-regular text-[13px] mb-2 ml-1">Instagram <Text className="text-[#EF4444]">*</Text></Text>
        <View className={`h-[56px] px-4 rounded-[12px] justify-center mb-2 ${verified ? 'bg-[#1a1200] border border-[#F26930]/30' : 'bg-[#1A1A1A]'}`}>
            <TextInput
                placeholder="instagram.com/username or @handle"
                placeholderTextColor="#555"
                value={value}
                onChangeText={onValueChange}
                className="text-white font-poppins-regular"
                autoCapitalize="none"
                autoCorrect={false}
                // Kill OS autofill — after the email field above, Android/iOS
                // otherwise suggest (or inject) the email into this field.
                autoComplete="off"
                textContentType="none"
                importantForAutofill="no"
                editable={!verified}
            />
        </View>
        <TouchableOpacity
            onPress={onVerifyPress}
            disabled={verified || verifying || !value.trim()}
            activeOpacity={0.8}
            style={{
                backgroundColor: verified ? '#16a34a' : verifying ? '#374151' : ACCENT,
                borderRadius: 10, height: 40,
                alignItems: 'center', justifyContent: 'center',
                flexDirection: 'row', gap: 6,
                opacity: !value.trim() && !verified ? 0.4 : 1,
            }}
        >
            {verifying ? (
                <ActivityIndicator size="small" color="#fff" />
            ) : (
                <Text className="text-white font-poppins-semibold text-[13px]">
                    {verified ? '✓ Verified' : 'Verify via Instagram DM'}
                </Text>
            )}
        </TouchableOpacity>
    </View>
);

const EmailVerifyRow = ({ value, onValueChange, verified, onVerifyPress, error, maxLength }: any) => {
    const validFormat = EMAIL_FORMAT_RE.test(value.trim());
    return (
        <View className="mb-5">
            <Text className="text-white font-poppins-regular text-[13px] mb-2 ml-1">
                Email Id <Text className="text-[#EF4444]">*</Text>
            </Text>
            <View className={`h-[56px] px-4 rounded-[12px] justify-center mb-2 ${verified ? 'bg-[#1a1200] border border-[#F26930]/30' : 'bg-[#1A1A1A]'} ${error ? 'border border-red-500' : ''}`}>
                <TextInput
                    placeholder="Email Id"
                    placeholderTextColor="#555"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={value}
                    onChangeText={onValueChange}
                    maxLength={maxLength}
                    className="text-white font-poppins-regular"
                />
            </View>
            {error ? <Text className="text-red-500 text-[12px] mb-2 ml-1">{error}</Text> : null}
            <TouchableOpacity
                onPress={onVerifyPress}
                disabled={verified || !validFormat}
                activeOpacity={0.8}
                style={{
                    backgroundColor: verified ? '#16a34a' : ACCENT,
                    borderRadius: 10,
                    height: 40,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: !validFormat && !verified ? 0.4 : 1,
                }}
            >
                <Text className="text-white font-poppins-semibold text-[13px]">
                    {verified ? '✓ Verified' : 'Verify Email'}
                </Text>
            </TouchableOpacity>
        </View>
    );
};

const SocialRow = ({ platform, linkValue, followersValue, onLinkChange, onFollowersChange, error }: any) => (
    <View className="mb-4">
        <Text className="text-white font-poppins-regular text-[13px] mb-2 ml-1">
            {platform} <Text className="text-[#666] text-[12px]">(Optional)</Text>
        </Text>
        <View className="flex-row gap-2">
            <View className={`flex-[3] bg-[#1A1A1A] h-[56px] px-4 rounded-[12px] justify-center ${error ? 'border border-red-500' : ''}`}>
                <TextInput
                    placeholder={`${platform} links`}
                    placeholderTextColor="#555"
                    value={linkValue}
                    onChangeText={onLinkChange}
                    className="text-white font-poppins-regular"
                    autoCapitalize="none"
                />
            </View>
            <View className="flex-1 bg-[#1A1A1A] h-[56px] px-3 rounded-[12px] justify-center items-center">
                <TextInput
                    placeholder="Followers"
                    placeholderTextColor="#555"
                    keyboardType="numeric"
                    value={followersValue}
                    onChangeText={onFollowersChange}
                    className="text-white font-poppins-regular text-[12px] text-center"
                />
            </View>
        </View>
        {error ? <Text className="text-red-500 text-[12px] mt-1.5 ml-1">{error}</Text> : null}
    </View>
);

// ── YouTube / Facebook OAuth Verification ──────────────────────
// No manual inputs — the OAuth flow fills the handle (and follower count where
// the platform provides it) automatically, so the row is just a Verify button
// that turns into a "connected account" chip once verified.
type SocialVerifyRowProps = {
    platform: 'YouTube' | 'Facebook';
    verified: boolean;
    verifying: boolean;
    accountLabel?: string;
    onVerifyPress: () => void;
    // Optional manual entry field shown above the Verify button — lets the user
    // paste/type their profile link directly instead of only having the OAuth
    // button as the sole way to provide it.
    linkValue?: string;
    onLinkChange?: (v: string) => void;
    linkPlaceholder?: string;
    error?: string;
};

const SocialVerifyRow = ({
    platform,
    verified,
    verifying,
    accountLabel,
    onVerifyPress,
    linkValue,
    onLinkChange,
    linkPlaceholder,
    error,
}: SocialVerifyRowProps) => (
    <View className="mb-4">
        <Text className="text-white font-poppins-regular text-[13px] mb-2 ml-1">
            {platform} <Text className="text-[#666] text-[12px]">(Optional)</Text>
        </Text>
        {!verified && onLinkChange ? (
            <TextInput
                placeholder={linkPlaceholder || `${platform} profile link`}
                placeholderTextColor="#555"
                value={linkValue}
                onChangeText={onLinkChange}
                autoCapitalize="none"
                className={`bg-[#1A1A1A] h-[48px] px-4 rounded-[12px] text-white font-poppins-regular mb-2.5 ${error ? 'border border-red-500' : ''}`}
            />
        ) : null}
        {!verified && error ? <Text className="text-red-500 text-[12px] -mt-1.5 mb-2.5 ml-1">{error}</Text> : null}
        {verified ? (
            <View className="bg-[#0f2a0f] h-[56px] px-4 rounded-[12px] flex-row items-center justify-between">
                <Text className="text-white font-poppins-regular flex-1" numberOfLines={1}>
                    {accountLabel || `${platform} account connected`}
                </Text>
                <Text className="text-[#16a34a] font-poppins-semibold text-[13px] ml-2">✓ Verified</Text>
            </View>
        ) : (
            <TouchableOpacity
                onPress={onVerifyPress}
                disabled={verifying}
                activeOpacity={0.8}
                style={{
                    backgroundColor: verifying ? '#374151' : '#F02C8C',
                    borderRadius: 12,
                    height: 48,
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                    gap: 6,
                }}
            >
                {verifying ? (
                    <ActivityIndicator size="small" color="#fff" />
                ) : (
                    <Text className="text-white font-poppins-semibold text-[13px]">
                        {`Verify with ${platform}`}
                    </Text>
                )}
            </TouchableOpacity>
        )}
    </View>
);

// --- Main Component ---

const FREELANCER_DRAFT_KEY = '@draft_freelancer_profile';

export default function FreelancerSignup() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const initialStep = params.step ? parseInt(params.step as string) : 1;

    const { userPhone, token, setProfileCompleted, setProfiles } = useAuth();
    const [loading, setLoading] = useState(false);
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [prefilling, setPrefilling] = useState(true);
    const [step, setStep] = useState(initialStep);
    // Profile checklist links open the form at one field (?focus=rate).
    const { scrollRef, anchor } = useFocusField(params.focus as string | undefined, !prefilling, step);
    const [mode, setMode] = useState<'create' | 'update'>('create');
    const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [showSaveConfirm, setShowSaveConfirm] = useState(false);

    // Email verification state — originalEmail is whatever was already on the
    // server (already verified when it was first saved), so re-editing an
    // unrelated field doesn't force re-verifying an unchanged address.
    // verifiedEmail is whatever's been freshly verified via the modal this
    // session. The current value counts as "ok" if it matches either.
    const [originalEmail, setOriginalEmail] = useState<string | null>(null);
    const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
    const [emailVerifyModalVisible, setEmailVerifyModalVisible] = useState(false);

    // Instagram verification states
    const [igVerified, setIgVerified] = useState(false);
    const [igVerifying, setIgVerifying] = useState(false);
    const [igVerification, setIgVerification] = useState<{ id: string; code: string; instagramUsername: string; digiTagInstagram: string; expiresAt: string } | null>(null);
    const [igVerifyModalVisible, setIgVerifyModalVisible] = useState(false);
    const [igModalStatus, setIgModalStatus] = useState<string>('PENDING');
    const igPollRef = useRef<ReturnType<typeof setInterval> | null>(null);
    // Stop the Instagram status poll if the user leaves signup mid-verification
    // (same as creator signup) — otherwise it keeps hitting the API every 4s.
    useEffect(() => () => { if (igPollRef.current) clearInterval(igPollRef.current); }, []);

    // YouTube / Facebook OAuth verification state
    const [socialVerified, setSocialVerified] = useState<{ YOUTUBE: boolean; FACEBOOK: boolean }>({ YOUTUBE: false, FACEBOOK: false });
    const [socialVerifying, setSocialVerifying] = useState<{ YOUTUBE: boolean; FACEBOOK: boolean }>({ YOUTUBE: false, FACEBOOK: false });
    const [socialAccountNames, setSocialAccountNames] = useState<{ YOUTUBE: string; FACEBOOK: string }>({ YOUTUBE: '', FACEBOOK: '' });
    // Verified only through Google / Facebook login; a typed or pasted link is not verification.
    useEffect(() => {
        if (!token) return;
        getMySocialVerifications(token).then((r) => {
            if (!r.success || !r.data) return;
            setSocialVerified(prev => ({ YOUTUBE: prev.YOUTUBE || !!r.data.YOUTUBE, FACEBOOK: prev.FACEBOOK || !!r.data.FACEBOOK }));
            setSocialAccountNames(prev => ({
                YOUTUBE: prev.YOUTUBE || r.data.YOUTUBE?.accountName || '',
                FACEBOOK: prev.FACEBOOK || r.data.FACEBOOK?.accountName || '',
            }));
        }).catch(() => {});
    }, [token]);

    const [form, setForm] = useState({
        name: '',
        email: '',
        primaryLanguage: '',
        otherLanguages: [] as string[],
        category: '',
        bio: '',
        portfolioUrl: '',
        skillsInput: '',
        experienceLevel: '',
        // Optional; digits only (₹ per hour). Shown on cards as "₹500/hr".
        hourlyRate: '',
        availability: '',
        location: '',
        profilePicture: null as string | null,
        profilePictureMimeType: 'image/jpeg',
        // Socials (if backend supports)
        instagramHandle: '',
        instagramFollowers: '',
        youtubeHandle: '',
        youtubeFollowers: '',
        facebookHandle: '',
        facebookFollowers: '',
        snapchatHandle: '',
        snapchatFollowers: '',
        twitterHandle: '',
        twitterFollowers: '',
        // Social Media Manager only — independent checkboxes, not a single choice.
        workTypes: [] as string[],
    });

    // Restores in-progress signup data after the OS kills/reloads the app (e.g. while
    // the user is away taking an IG screenshot or backgrounded mid-form) so they don't
    // have to retype everything. Only applies when no server profile is found below.
    const draftRestoredRef = useRef(false);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            // Fetch categories
            const catsRes = await getCategories({ role: 'FREELANCER' });
            if (!cancelled && catsRes.success && Array.isArray(catsRes.data)) {
                setCategories(catsRes.data.map((c: any) => ({ id: c.id, name: c.name })));
            }

            // Prefill existing profile
            if (token) {
                const existing = await getMyFreelancerProfile(token);
                if (!cancelled && existing.success && existing.data) {
                    const p = existing.data;
                    setMode('update');
                    draftRestoredRef.current = true; // editing real data — never overwrite with a stale draft
                    AsyncStorage.removeItem(FREELANCER_DRAFT_KEY).catch(() => {});
                    setOriginalEmail(p.email || null);
                    const skills = Array.isArray(p.skills) ? p.skills : [];
                    setForm(prev => ({
                        ...prev,
                        name: p.name || '',
                        email: p.email || '',
                        category: p.categories?.[0] || '',
                        primaryLanguage: p.language || p.languages?.[0] || '',
                        otherLanguages: p.language
                            ? (p.languages || []).filter((l: string) => l !== p.language)
                            : (p.languages?.slice(1) || []),
                        bio: p.bio || '',
                        location: p.location || '',
                        profilePicture: p.profilePicture || null,
                        skillsInput: skills.join(', '),
                        experienceLevel: p.experienceLevel || '',
                        hourlyRate: p.hourlyRate != null && Number(p.hourlyRate) > 0 ? String(Math.round(Number(p.hourlyRate))) : '',
                        availability: p.availability || 'AVAILABLE',
                        portfolioUrl: p.portfolioUrl || '',
                        instagramHandle: p.instagramHandle || '',
                        instagramFollowers: p.instagramFollowers?.toString() || '',
                        youtubeHandle: p.youtubeHandle || '',
                        youtubeFollowers: p.youtubeFollowers?.toString() || '',
                        facebookHandle: p.facebookHandle || '',
                        facebookFollowers: p.facebookFollowers?.toString() || '',
                        twitterHandle: p.twitterHandle || '',
                        twitterFollowers: p.twitterFollowers?.toString() || '',
                        snapchatHandle: p.snapchatHandle || '',
                        snapchatFollowers: p.snapchatFollowers?.toString() || '',
                        workTypes: Array.isArray(p.workTypes) ? p.workTypes : [],
                    }));
                } else if (!cancelled) {
                    // No server profile — restore an in-progress draft, if any.
                    try {
                        const raw = await AsyncStorage.getItem(FREELANCER_DRAFT_KEY);
                        if (raw && !cancelled) {
                            const draft = JSON.parse(raw);
                            if (draft?.form) setForm(prev => ({ ...prev, ...draft.form }));
                            if (draft?.step) setStep(draft.step);
                        }
                    } catch {}
                    draftRestoredRef.current = true;

                    // No profile yet, but this exact user may have already verified
                    // an Instagram account on a previous, incomplete signup attempt
                    // (app killed/backgrounded mid-flow, etc). Without this, the
                    // screen always starts igVerified=false and re-attempting the
                    // same handle just bounces off the backend's own duplicate
                    // check ("You have already connected this Instagram account"),
                    // permanently blocking Next with no way forward.
                    try {
                        const accountsRes = await listInstagramAccounts(token);
                        if (!cancelled && accountsRes.success && accountsRes.data.length > 0) {
                            const verified = accountsRes.data[0];
                            setForm(prev => ({
                                ...prev,
                                instagramHandle: prev.instagramHandle || verified.instagramUsername,
                                instagramFollowers: prev.instagramFollowers || verified.followers?.toString() || '',
                            }));
                            setIgVerified(true);
                        }
                    } catch {}
                }
            }
            if (!cancelled) setPrefilling(false);
        })();

        return () => {
            cancelled = true;
        };
    }, [token]);

    // Debounced draft autosave — only while creating a brand-new profile, so an
    // app kill (backgrounding for the IG verify flow, low-memory reclaim, etc.)
    // doesn't wipe out everything the user already typed.
    useEffect(() => {
        if (prefilling || mode !== 'create' || !draftRestoredRef.current) return;
        const t = setTimeout(() => {
            AsyncStorage.setItem(FREELANCER_DRAFT_KEY, JSON.stringify({ form, step })).catch(() => {});
        }, 500);
        return () => clearTimeout(t);
    }, [form, step, prefilling, mode]);

    useEffect(() => {
        const backAction = () => {
            if (step === 2) {
                setStep(1);
                return true;
            }
            return false;
        };
        const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
        return () => backHandler.remove();
    }, [step]);

    // Instantly links an Instagram account already verified under this same
    // person's other role-profile (e.g. verified as a Creator, now signing up
    // as Freelancer) — no new DM needed since ownership was already proven.
    const applyReusedInstagram = (username: string, followers: number | null) => {
        setForm(prev => ({
            ...prev,
            instagramHandle: username,
            instagramFollowers: followers != null ? String(followers) : prev.instagramFollowers,
        }));
        setIgVerified(true);
    };

    const handleIgVerify = async () => {
        if (!form.instagramHandle.trim() || !token) return;

        // If this account already verified a different (or the same) Instagram
        // handle under a sibling role-profile, offer to reuse it instantly
        // instead of always requiring a fresh DM round-trip.
        const reusableRes = await getReusableInstagramAccount(token);
        if (reusableRes.success && reusableRes.data?.instagramUsername) {
            const { instagramUsername, followers } = reusableRes.data;
            Alert.alert(
                'Instagram already verified',
                `You already verified @${instagramUsername} for your other profile. Use it here too, or verify a different account?`,
                [
                    {
                        text: `Use @${instagramUsername}`,
                        onPress: async () => {
                            setIgVerifying(true);
                            try {
                                const res = await reuseInstagramAccount(token, instagramUsername);
                                if (res.success && res.data) {
                                    applyReusedInstagram(res.data.instagramUsername, res.data.followers ?? followers ?? null);
                                } else {
                                    Alert.alert('Error', res.error || 'Could not link this Instagram account');
                                }
                            } finally {
                                setIgVerifying(false);
                            }
                        },
                    },
                    { text: 'Verify a different account', onPress: () => startFreshIgVerification() },
                    { text: 'Cancel', style: 'cancel' },
                ]
            );
            return;
        }

        await startFreshIgVerification();
    };

    const startFreshIgVerification = async () => {
        if (!form.instagramHandle.trim() || !token) return;
        // A stale interval from a previous attempt would still be polling the
        // old (now server-side expired) record and could race with this new
        // one, intermittently overwriting a fresh PENDING with a stale EXPIRED.
        if (igPollRef.current) { clearInterval(igPollRef.current); igPollRef.current = null; }
        setIgVerifying(true);
        try {
            const res = await startInstagramVerification(token, form.instagramHandle.trim());
            if (res.success && res.data) {
                setIgVerification(res.data);
                setIgModalStatus('PENDING');
                setIgVerifyModalVisible(true);
                igPollRef.current = setInterval(async () => {
                    if (!res.data?.id) return;
                    const statusRes = await getInstagramVerificationStatus(token, res.data.id);
                    if (statusRes.success && statusRes.data) {
                        const s = statusRes.data.status;
                        setIgModalStatus(s);
                        if (s === 'VERIFIED') {
                            clearInterval(igPollRef.current!);
                            igPollRef.current = null;
                            setIgVerified(true);
                            setIgVerifyModalVisible(true);
                            const profileRes = await getMyFreelancerProfile(token);
                            if (profileRes.success && profileRes.data?.instagramFollowers != null) {
                                setForm(prev => ({ ...prev, instagramFollowers: String(profileRes.data.instagramFollowers) }));
                            }
                        } else if (s === 'EXPIRED' || s === 'FAILED') {
                            clearInterval(igPollRef.current!);
                            igPollRef.current = null;
                        }
                    }
                }, 4000);
            } else {
                Alert.alert('Error', res.error || 'Could not start verification');
            }
        } catch (e: any) {
            Alert.alert('Error', e?.message || 'Could not start verification');
        } finally {
            setIgVerifying(false);
        }
    };

    const handleIgModalClose = () => {
        setIgVerifyModalVisible(false);
        if (igModalStatus === 'EXPIRED' || igModalStatus === 'FAILED') {
            setIgVerification(null);
            setIgModalStatus('PENDING');
        }
    };

    // ── YouTube / Facebook OAuth verification ──
    // Unlike Instagram's DM flow, the OAuth callback completes server-side before the
    // browser redirects back to the app, so a short bounded retry loop is enough —
    // no need for a long-lived poll interval.
    const handleSocialVerify = async (platform: 'YOUTUBE' | 'FACEBOOK') => {
        if (!token) return;
        const label = platform === 'YOUTUBE' ? 'YouTube' : 'Facebook';
        setSocialVerifying(prev => ({ ...prev, [platform]: true }));
        try {
            const res = await startSocialVerification(token, platform);
            if (!res.success || !res.data) {
                Alert.alert('Error', res.error || `${label} verification is not available right now`);
                return;
            }
            const { id, authorizationUrl } = res.data;
            const redirectUrl = ExpoLinking.createURL('social-verify');
            const result = await WebBrowser.openAuthSessionAsync(authorizationUrl, redirectUrl);
            // Android's auth session often reports "dismiss" even when the OAuth
            // redirect fired and the server finished verifying — poll the server
            // for the real outcome instead of trusting result.type. A genuine
            // cancel just polls briefly and gives up silently.
            const completed = result.type === 'success';
            const maxAttempts = completed ? 6 : 2;

            for (let attempt = 0; attempt < maxAttempts; attempt++) {
                await new Promise(r => setTimeout(r, 1200));
                const statusRes = await getSocialVerificationStatus(token, id);
                if (!statusRes.success || !statusRes.data) continue;
                const s = statusRes.data.status;
                if (s === 'VERIFIED') {
                    setSocialVerified(prev => ({ ...prev, [platform]: true }));
                    if (statusRes.data.accountName) {
                        setSocialAccountNames(prev => ({ ...prev, [platform]: statusRes.data.accountName }));
                    }
                    const profileRes = await getMyFreelancerProfile(token);
                    if (profileRes.success && profileRes.data) {
                        if (platform === 'YOUTUBE') {
                            setForm(prev => ({
                                ...prev,
                                youtubeHandle: profileRes.data.youtubeHandle || prev.youtubeHandle,
                                youtubeFollowers: profileRes.data.youtubeFollowers != null ? String(profileRes.data.youtubeFollowers) : prev.youtubeFollowers,
                            }));
                        } else {
                            setForm(prev => ({ ...prev, facebookHandle: profileRes.data.facebookHandle || prev.facebookHandle }));
                        }
                    }
                    return;
                }
                if (s === 'EXPIRED' || s === 'FAILED') {
                    Alert.alert('Verification failed', statusRes.data.failureReason || `We couldn't verify your ${label} account. Please try again.`);
                    return;
                }
            }
            if (completed) {
                Alert.alert('Still verifying', `We're still confirming your ${label} account. This can take a moment — try reopening this screen shortly.`);
            } else {
                // Browser closed/dismissed before reaching our server (user backed out,
                // or the platform itself blocked the dialog) — say so instead of
                // silently reverting the button with no explanation.
                Alert.alert('Verification not completed', `${label} login didn't finish. If ${label} showed an error, please try again in a few minutes.`);
            }
        } finally {
            setSocialVerifying(prev => ({ ...prev, [platform]: false }));
        }
    };

    const isSocialMediaManager = categories.find((c) => c.id === form.category)?.name === 'Social Media Manager';

    const emailOk = useMemo(() => {
        const current = form.email.trim().toLowerCase();
        if (!EMAIL_FORMAT_RE.test(current)) return false;
        return current === (originalEmail || '').trim().toLowerCase() || current === (verifiedEmail || '').trim().toLowerCase();
    }, [form.email, originalEmail, verifiedEmail]);

    const isStep1Valid = useMemo(() => {
        return (
            form.name.trim().length >= NAME_MIN_LENGTH &&
            emailOk &&
            form.primaryLanguage !== '' &&
            form.category !== '' &&
            form.bio.trim().length >= BIO_MIN_LENGTH &&
            (!isSocialMediaManager || form.workTypes.length > 0)
            // portfolioUrl is intentionally optional — not every freelancer has one.
        );
    }, [form, isSocialMediaManager, emailOk]);

    const isStep2Valid = useMemo(() => {
        return (
            form.profilePicture !== null &&
            form.experienceLevel !== '' &&
            parseSkills(form.skillsInput).length > 0 &&
            form.location.trim() !== '' &&
            form.availability !== ''
        );
    }, [form]);

    const pickImage = async () => {
        Alert.alert(
            'Profile Photo',
            'Choose a source',
            [
                {
                    text: 'Camera',
                    onPress: async () => {
                        try {
                            const { status } = await ImagePicker.requestCameraPermissionsAsync();
                            if (status !== 'granted') {
                                Alert.alert('Permission Required', 'Camera access is needed to take a photo.');
                                return;
                            }
                            const result = await ImagePicker.launchCameraAsync({
                                allowsEditing: true,
                                aspect: [1, 1],
                                quality: 0.8,
                            });
                            if (!result.canceled && result.assets?.[0]) {
                                const asset = result.assets[0];
                                const uri = await prepareImageForUpload(asset.uri, asset.width, asset.height);
                                setForm(prev => ({ ...prev, profilePicture: uri, profilePictureMimeType: 'image/jpeg' }));
                            }
                        } catch (e) {
                            console.error('[pickImage] Camera error:', e);
                            Alert.alert('Camera Error', 'Could not open the camera. Please try again.');
                        }
                    },
                },
                {
                    text: 'Gallery',
                    onPress: async () => {
                        try {
                            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
                            if (status !== 'granted') {
                                Alert.alert('Permission Required', 'Gallery access is needed to pick a photo.');
                                return;
                            }
                            const result = await ImagePicker.launchImageLibraryAsync({
                                mediaTypes: ['images'],
                                allowsEditing: true,
                                aspect: [1, 1],
                                quality: 0.8,
                            });
                            if (!result.canceled && result.assets?.[0]) {
                                const asset = result.assets[0];
                                const uri = await prepareImageForUpload(asset.uri, asset.width, asset.height);
                                setForm(prev => ({ ...prev, profilePicture: uri, profilePictureMimeType: 'image/jpeg' }));
                            }
                        } catch (e) {
                            console.error('[pickImage] Gallery error:', e);
                            Alert.alert('Gallery Error', 'Could not open the gallery. Please try again.');
                        }
                    },
                },
                { text: 'Cancel', style: 'cancel' },
            ]
        );
    };

    // Accepts a bare handle, "@handle", or a full profile link (with or
    // without "https://") and reduces it to the bare handle either way —
    // the placeholders on these fields explicitly invite "site.com/username"
    // input, so the protocol can't be required.
    const stripHandle = (v: string) => toStoredHandle(v);

    const isValidUrl = (v: string) => {
        try { new URL(v); return true; } catch { return false; }
    };

    const isValidHandle = (v: string) => /^[a-zA-Z0-9._\-]{1,50}$/.test(v);

    // A bare handle just needs the right character set (isValidHandle above).
    // But if what was typed actually looks like a link (has a slash, or a
    // domain-style ending like ".com"), it must resolve to a URL whose host
    // is really one of that platform's domains — otherwise a Snapchat link
    // pasted into the Facebook field (or any random URL) would slip through
    // just because it happened to contain only "safe" characters.
    const isValidPlatformInput = (v: string, domains: string[]) => {
        const trimmed = v.trim().replace(/^@/, '');
        if (!trimmed) return true;
        const looksLikeLink = trimmed.includes('/') || /\.[a-z]{2,}$/i.test(trimmed);
        if (looksLikeLink) {
            const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
            try {
                const host = new URL(withProtocol).hostname.replace(/^www\./i, '').toLowerCase();
                return domains.some((d) => host === d || host.endsWith(`.${d}`));
            } catch {
                return false;
            }
        }
        return isValidHandle(trimmed);
    };

    // Stricter than isValidPlatformInput above — only a genuine facebook.com/
    // fb.com link counts here. Used solely to decide whether the manual entry
    // field should show the "✓ Verified/connected" state: a bare word like
    // "asdkjh" passes the plain character-set check (it's a syntactically
    // fine handle) but was never actually confirmed to belong to Facebook, so
    // it shouldn't visually look verified — only a real profile link (or the
    // actual OAuth flow) should.
    const isKnownPlatformLink = (v: string, domains: string[]) => {
        const trimmed = v.trim().replace(/^@/, '');
        if (!trimmed) return false;
        const looksLikeLink = trimmed.includes('/') || /\.[a-z]{2,}$/i.test(trimmed);
        if (!looksLikeLink) return false;
        const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
        try {
            const host = new URL(withProtocol).hostname.replace(/^www\./i, '').toLowerCase();
            return domains.some((d) => host === d || host.endsWith(`.${d}`));
        } catch {
            return false;
        }
    };

    const handleNext = () => {
        const next: Record<string, string> = {};
        if (!form.name.trim()) {
            next.name = 'Full name is required.';
        } else if (form.name.trim().length < NAME_MIN_LENGTH) {
            next.name = `Full name must be at least ${NAME_MIN_LENGTH} characters.`;
        }
        if (!form.email.trim() || !EMAIL_FORMAT_RE.test(form.email.trim())) {
            next.email = 'Please enter a valid email address.';
        } else if (!emailOk) {
            next.email = 'Please verify your email address.';
        }
        if (!form.primaryLanguage) next.primaryLanguage = 'Please select a primary language.';
        if (!form.category) next.category = 'Please select a category.';
        if (isSocialMediaManager && form.workTypes.length === 0) {
            next.workTypes = 'Please select at least one work type.';
        }
        if (!form.bio.trim()) {
            next.bio = 'Bio is required.';
        } else if (form.bio.trim().length < BIO_MIN_LENGTH) {
            next.bio = `Bio must be at least ${BIO_MIN_LENGTH} characters.`;
        } else if (form.bio.trim().length > BIO_MAX_LENGTH) {
            next.bio = `Bio must be ${BIO_MAX_LENGTH} characters or less.`;
        }
        // portfolioUrl is intentionally optional — not every freelancer has one,
        // but if something was typed it should look like an actual URL.
        const portfolio = form.portfolioUrl.trim();
        if (portfolio) {
            const withProtocol = /^https?:\/\//i.test(portfolio) ? portfolio : `https://${portfolio}`;
            if (!isValidUrl(withProtocol)) next.portfolioUrl = 'Please enter a valid URL.';
        }
        if (mode === 'create') {
            if (!form.instagramHandle.trim()) {
                next.instagram = 'Please verify your Instagram account to continue.';
            } else if (!isValidPlatformInput(form.instagramHandle, ['instagram.com'])) {
                next.instagram = 'Please enter a valid Instagram username or instagram.com profile link.';
            } else if (!igVerified) {
                next.instagram = 'Please verify your Instagram account to continue.';
            }
        }
        // The manual social fields (Facebook/Twitter/Snapchat) also live on
        // this step — validate them here, not at final submit, or the error
        // would show on a step the user already left. All are optional, so
        // only flag a bad format when something was actually typed.
        // (Instagram's own format is guaranteed by the verify step above; in
        // update mode the handle is read-only, already-verified. YouTube has
        // no manual field here — it's OAuth-only.)
        if (form.facebookHandle.trim() && !isValidPlatformInput(form.facebookHandle, ['facebook.com', 'fb.com'])) {
            next.facebookHandle = 'Please enter a valid Facebook username or facebook.com profile link.';
        }
        if (form.twitterHandle.trim() && !isValidPlatformInput(form.twitterHandle, ['twitter.com', 'x.com'])) {
            next.twitterHandle = 'Please enter a valid Twitter/X username or twitter.com / x.com profile link.';
        }
        if (form.snapchatHandle.trim() && !isValidPlatformInput(form.snapchatHandle, ['snapchat.com'])) {
            next.snapchatHandle = 'Please enter a valid Snapchat username or snapchat.com profile link.';
        }
        setErrors(next);
        if (Object.keys(next).length > 0) return;
        setStep(2);
    };

    // Step 2 validation, run on every Next/Submit press so fixed fields drop
    // out and newly-invalid ones appear — no per-keystroke clearing needed.
    const validateStep2 = () => {
        const next: Record<string, string> = {};
        if (!form.profilePicture) next.profilePicture = 'Please add a profile photo.';
        if (!form.experienceLevel) next.experienceLevel = 'Please select your experience level.';
        if (parseSkills(form.skillsInput).length === 0) next.skillsInput = 'Please list at least one skill.';
        if (!form.location.trim()) next.location = 'Location is required.';
        if (!form.availability) next.availability = 'Please select your availability.';
        return next;
    };

    const handleSignup = () => {
        const next = validateStep2();
        setErrors(next);
        if (Object.keys(next).length > 0) return;
        // Editing an existing profile gets a confirm step; first-time signup
        // doesn't need one — there's nothing to accidentally overwrite yet.
        if (mode === 'update') setShowSaveConfirm(true);
        else submitProfile();
    };

    const submitProfile = async () => {
        if (!token) return;
        setShowSaveConfirm(false);
        setLoading(true);
        try {
            let profilePictureUrl = form.profilePicture;
            if (profilePictureUrl && !profilePictureUrl.startsWith('http')) {
                const upRes = await uploadImage(
                    { uri: profilePictureUrl, name: `profile_${Date.now()}.jpg`, type: form.profilePictureMimeType },
                    token,
                    'profiles',
                );
                if (upRes.success && upRes.data?.url) {
                    profilePictureUrl = upRes.data.url;
                } else {
                    Alert.alert('Upload Failed', (upRes as any).error || 'Could not upload profile picture. Please try again.');
                    setLoading(false);
                    return;
                }
            }

            const skills = parseSkills(form.skillsInput);
            const payload: any = {
                name: form.name.trim(),
                email: form.email.trim().toLowerCase(),
                categories: form.category ? [form.category] : [],
                language: form.primaryLanguage,
                languages: form.primaryLanguage
                    ? [form.primaryLanguage, ...form.otherLanguages.filter(l => l !== form.primaryLanguage)]
                    : form.otherLanguages,
                bio: form.bio.trim(),
                location: form.location.trim(),
                profilePicture: profilePictureUrl,
                skills,
                experienceLevel: form.experienceLevel,
                // Empty clears it (null); otherwise whole rupees per hour.
                hourlyRate: form.hourlyRate ? Number(form.hourlyRate) : null,
                availability: form.availability,
                portfolioUrl: form.portfolioUrl.trim(),
                // Social Media Manager only — empty for every other category so a
                // stale selection never lingers if the user switches category away
                // from Social Media Manager after having checked one.
                workTypes: isSocialMediaManager ? form.workTypes : [],
            };

            // Add socials if backend supports them for freelancers
            const ig = stripHandle(form.instagramHandle);
            if (ig) payload.instagramHandle = ig;
            const igF = parseInt(form.instagramFollowers);
            if (!isNaN(igF)) payload.instagramFollowers = igF;

            const yt = stripHandle(form.youtubeHandle);
            if (yt) payload.youtubeHandle = yt;
            const ytF = parseInt(form.youtubeFollowers);
            if (!isNaN(ytF)) payload.youtubeFollowers = ytF;

            const fb = stripHandle(form.facebookHandle);
            if (fb) payload.facebookHandle = fb;
            const fbF = parseInt(form.facebookFollowers);
            if (!isNaN(fbF)) payload.facebookFollowers = fbF;

            const tw = stripHandle(form.twitterHandle);
            if (tw) payload.twitterHandle = tw;
            const twF = parseInt(form.twitterFollowers);
            if (!isNaN(twF)) payload.twitterFollowers = twF;

            const sc = stripHandle(form.snapchatHandle);
            if (sc) payload.snapchatHandle = sc;
            const scF = parseInt(form.snapchatFollowers);
            if (!isNaN(scF)) payload.snapchatFollowers = scF;

            const result = mode === 'update'
                ? await updateFreelancerProfile(payload, token)
                : await createFreelancerProfile(payload, token);

            if (result.success) {
                AsyncStorage.removeItem(FREELANCER_DRAFT_KEY).catch(() => {});
                setProfileCompleted(true);
                setProfiles({ FREELANCER: true });
                setShowSuccessModal(true);
            } else {
                Alert.alert('Error', result.error || 'Failed to save profile');
            }
        } catch (e: any) {
            Alert.alert('Error', e.message || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    };

    const handleBack = () => {
        if (step === 2) {
            setStep(1);
        } else {
            router.back();
        }
    };

    const handleSuccessClose = () => {
        setShowSuccessModal(false);
        router.replace('/welcome');
    };

    if (prefilling) {
        return (
            <SafeAreaView className="flex-1 bg-black items-center justify-center">
                <ActivityIndicator color={ACCENT} size="large" />
            </SafeAreaView>
        );
    }

    // Live format errors — recomputed every render off the current form
    // values, so a bad link/handle shows up immediately as the user types
    // instead of only after they press Next. Falls back to the submit-time
    // error (e.g. "required") when nothing invalid is currently typed.
    const instagramLiveError = form.instagramHandle.trim() && !isValidPlatformInput(form.instagramHandle, ['instagram.com'])
        ? 'Please enter a valid Instagram username or instagram.com profile link.'
        : errors.instagram;
    const facebookLiveError = form.facebookHandle.trim() && !isValidPlatformInput(form.facebookHandle, ['facebook.com', 'fb.com'])
        ? 'Please enter a valid Facebook username or facebook.com profile link.'
        : errors.facebookHandle;
    const twitterLiveError = form.twitterHandle.trim() && !isValidPlatformInput(form.twitterHandle, ['twitter.com', 'x.com'])
        ? 'Please enter a valid Twitter/X username or twitter.com / x.com profile link.'
        : errors.twitterHandle;
    const snapchatLiveError = form.snapchatHandle.trim() && !isValidPlatformInput(form.snapchatHandle, ['snapchat.com'])
        ? 'Please enter a valid Snapchat username or snapchat.com profile link.'
        : errors.snapchatHandle;

    return (
        <SafeAreaView className="flex-1 bg-black" edges={['top', 'left', 'right', 'bottom']}>
            <LinearGradient colors={['#3B1F13', '#000000']} className="absolute inset-0 h-[33%]" />

            {/* Header */}
            <View className="flex-row items-center px-4 py-2 border-b border-white/5">
                <TouchableOpacity onPress={handleBack} className="p-2">
                    <ChevronLeftIcon color="white" size={24} />
                </TouchableOpacity>
                <Text className="text-white font-poppins-semibold text-lg ml-2">Complete Profile</Text>
            </View>

            <KeyboardAvoidingView
                behavior="padding"
                className="flex-1"
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
            >
                <ScrollView
                    ref={scrollRef}
                    className="flex-1 px-6"
                    contentContainerStyle={{   }}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Progress Header */}
                    <View className="flex-row items-center gap-6 mt-8 mb-10">
                        <CircularProgress current={step} total={2} />
                        <View className="flex-1">
                            <Text className="text-white font-poppins-bold text-2xl">Complete Your Profile</Text>
                            <Text className="text-white/60 font-poppins-regular text-sm">
                                Fill in your details to start collaborating
                            </Text>
                        </View>
                    </View>

                    {/* Profile type (replaces the separate role-selection screen) */}
                    {step === 1 && mode === 'create' && <ProfileTypeDropdown current="FREELANCER" />}

                    {step === 1 ? (
                        <>
                            {/* Basic Info */}
                            <FormField
                                label="Full Name"
                                required
                                placeholder="Full Name"
                                value={form.name}
                                onChangeText={(v: string) => setForm({ ...form, name: sanitizeName(v) })}
                                error={errors.name}
                                maxLength={NAME_MAX_LENGTH}
                                minLength={NAME_MIN_LENGTH}
                            />
                            <EmailVerifyRow
                                value={form.email}
                                onValueChange={(v: string) => setForm({ ...form, email: sanitizeEmail(v) })}
                                verified={emailOk}
                                onVerifyPress={() => setEmailVerifyModalVisible(true)}
                                error={errors.email}
                                maxLength={EMAIL_MAX_LENGTH}
                            />
                            <SelectField
                                label="Primary Language"
                                required
                                placeholder="Select primary language"
                                options={LANGUAGES}
                                selected={form.primaryLanguage}
                                onSelect={(v: string) => setForm({ ...form, primaryLanguage: v, otherLanguages: form.otherLanguages.filter(l => l !== v) })}
                                error={errors.primaryLanguage}
                            />
                            <SelectField
                                label="Other Languages"
                                placeholder="Select other languages (optional)"
                                options={LANGUAGES.filter(l => l !== form.primaryLanguage)}
                                selected={form.otherLanguages}
                                onSelect={(v: string[]) => setForm({ ...form, otherLanguages: v })}
                                multiSelect
                            />
                            <SelectField
                                label="Category"
                                required
                                placeholder="Select category"
                                options={categories}
                                selected={form.category}
                                onSelect={(v: string) => setForm({ ...form, category: v })}
                                itemKey={(i: any) => i.id}
                                itemLabel={(i: any) => i.name}
                                error={errors.category}
                            />
                            {isSocialMediaManager && (
                                <View className="mb-5">
                                    <Text className="text-white font-poppins-regular text-[13px] mb-2 ml-1">
                                        Work Type <Text className="text-red-500">*</Text>
                                    </Text>
                                    <View className="flex-row gap-3">
                                        {([
                                            { key: 'PART_TIME', label: 'Part Time' },
                                            { key: 'FULL_TIME', label: 'Full Time' },
                                        ] as const).map(({ key, label }) => {
                                            const checked = form.workTypes.includes(key);
                                            return (
                                                <TouchableOpacity
                                                    key={key}
                                                    activeOpacity={0.8}
                                                    onPress={() => setForm({
                                                        ...form,
                                                        workTypes: checked
                                                            ? form.workTypes.filter((w) => w !== key)
                                                            : [...form.workTypes, key],
                                                    })}
                                                    className={`flex-row items-center gap-2 bg-[#131313] px-4 py-3 rounded-[12px] border ${errors.workTypes ? 'border-red-500' : 'border-[#1E1E1E]'}`}
                                                >
                                                    <View className={`w-5 h-5 rounded-[4px] border items-center justify-center ${checked ? 'bg-white border-white' : 'border-[#555]'}`}>
                                                        {checked && <View className="w-2.5 h-2.5 rounded-[2px] bg-black" />}
                                                    </View>
                                                    <Text className="text-white font-poppins-regular text-[14px]">{label}</Text>
                                                </TouchableOpacity>
                                            );
                                        })}
                                    </View>
                                    {errors.workTypes ? <Text className="text-red-500 text-[12px] mt-2 ml-1">{errors.workTypes}</Text> : null}
                                </View>
                            )}
                            <View {...anchor('bio')} />
                            <FormField
                                label="Bio / Description"
                                required
                                placeholder="Tell us about your services..."
                                multiline
                                value={form.bio}
                                onChangeText={(v: string) => setForm({ ...form, bio: sanitizeBio(v) })}
                                error={errors.bio}
                                maxLength={BIO_MAX_LENGTH}
                                minLength={BIO_MIN_LENGTH}
                            />
                            <View {...anchor('portfolio')} />
                            <FormField
                                label="Portfolio URL"
                                placeholder="https://yourportfolio.com (optional)"
                                value={form.portfolioUrl}
                                onChangeText={(v: string) => setForm({ ...form, portfolioUrl: v })}
                                error={errors.portfolioUrl}
                            />

                            {/* Social Media Section */}
                            <View className="mt-4 mb-8" {...anchor('instagram')}>
                                <Text className="text-white font-poppins-bold text-xl mb-6">Social media Platforms</Text>

                                {mode === 'update' ? (
                                    <View className="mb-4">
                                        <Text className="text-white font-poppins-regular text-[13px] mb-2 ml-1">Instagram <Text className="text-[#EF4444]">*</Text></Text>
                                        <View className="bg-[#1A1A1A] h-[56px] px-4 rounded-[12px] justify-center flex-row items-center">
                                            <Text className="text-[#888] font-poppins-regular flex-1">@{form.instagramHandle || '—'}</Text>
                                            <Text className="text-[#555] text-[11px] font-poppins-regular">Verified · Not editable</Text>
                                        </View>
                                    </View>
                                ) : (
                                    <>
                                        <InstagramVerifyRow
                                            value={form.instagramHandle}
                                            onValueChange={(v: string) => setForm({ ...form, instagramHandle: v })}
                                            verified={igVerified}
                                            onVerifyPress={handleIgVerify}
                                            verifying={igVerifying}
                                        />
                                        {instagramLiveError ? <Text className="text-red-500 text-[12px] -mt-3 mb-4 ml-1">{instagramLiveError}</Text> : null}
                                    </>
                                )}
                                <SocialVerifyRow
                                    platform="YouTube"
                                    verified={socialVerified.YOUTUBE}
                                    verifying={socialVerifying.YOUTUBE}
                                    accountLabel={socialAccountNames.YOUTUBE || form.youtubeHandle}
                                    onVerifyPress={() => handleSocialVerify('YOUTUBE')}
                                />
                                <SocialVerifyRow
                                    platform="Facebook"
                                    verified={socialVerified.FACEBOOK}
                                    verifying={socialVerifying.FACEBOOK}
                                    accountLabel={socialAccountNames.FACEBOOK || form.facebookHandle}
                                    onVerifyPress={() => handleSocialVerify('FACEBOOK')}
                                    linkValue={form.facebookHandle}
                                    onLinkChange={(v: string) => setForm({ ...form, facebookHandle: v })}
                                    linkPlaceholder="facebook.com/username or profile link"
                                    error={facebookLiveError}
                                />
                                <SocialRow
                                    platform="Twitter / X"
                                    linkValue={form.twitterHandle}
                                    followersValue={form.twitterFollowers}
                                    onLinkChange={(v: string) => setForm({ ...form, twitterHandle: v })}
                                    onFollowersChange={(v: string) => setForm({ ...form, twitterFollowers: v.replace(/[^0-9]/g, '') })}
                                    error={twitterLiveError}
                                />
                                <SocialRow
                                    platform="Snapchat"
                                    linkValue={form.snapchatHandle}
                                    followersValue={form.snapchatFollowers}
                                    onLinkChange={(v: string) => setForm({ ...form, snapchatHandle: v })}
                                    onFollowersChange={(v: string) => setForm({ ...form, snapchatFollowers: v.replace(/[^0-9]/g, '') })}
                                    error={snapchatLiveError}
                                />
                            </View>

                            <TouchableOpacity
                                onPress={handleNext}
                                className={`h-[60px] rounded-full items-center justify-center mb-0 shadow-lg mt-2 mb-5 ${isStep1Valid && (mode === 'update' || igVerified) ? 'bg-[#F26930] shadow-orange-500/30' : 'bg-[#2A2A2A]'
                                    }`}
                            >
                                <Text className={`font-poppins-bold text-lg  ${isStep1Valid && (mode === 'update' || igVerified) ? 'text-white' : 'text-[#F5F5F5]'}`}>Next</Text>
                            </TouchableOpacity>
                        </>
                    ) : (
                        <>
                            {/* Step 2 View */}
                            <View className="mb-4" {...anchor('photo')}>
                                <Text className="text-white font-poppins-regular text-[13px] mb-4 ml-1 -mt-6">
                                    Profile Photo <Text className="text-red-500">*</Text>
                                </Text>

                                <View className="items-center">
                                    <TouchableOpacity
                                        onPress={pickImage}
                                        activeOpacity={0.8}
                                        className="w-full aspect-square bg-[#1A1A1A] rounded-[32px] items-center justify-center overflow-hidden border-2 border-dashed border-[#333]"
                                    >
                                        {form.profilePicture ? (
                                            <Image source={{ uri: form.profilePicture }} className="w-full h-full" />
                                        ) : (
                                            <View className="items-center">
                                                <ImageIcon color="#555" size={48} />
                                                <Text className="text-white font-poppins-semibold text-lg mt-4">Upload a Photo</Text>
                                                <Text className="text-[#555] font-poppins-regular text-sm mt-2 text-center px-6">
                                                    Support Formats: jpg, png{"\n"}Maximum Size: 2MB
                                                </Text>
                                            </View>
                                        )}
                                    </TouchableOpacity>

                                    {form.profilePicture && (
                                        <View className="flex-row justify-between w-full mt-4 px-2">
                                            <TouchableOpacity onPress={pickImage}>
                                                <Text className="text-white font-poppins-medium text-[16px]">Re-Upload</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity onPress={() => setForm({ ...form, profilePicture: null })}>
                                                <Text className="text-white font-poppins-medium text-[16px]">Delete</Text>
                                            </TouchableOpacity>
                                        </View>
                                    )}
                                    {errors.profilePicture ? <Text className="text-red-500 text-[12px] mt-2 ml-1">{errors.profilePicture}</Text> : null}
                                </View>
                            </View>

                            <SelectField
                                label="Experience Level"
                                required
                                placeholder="Select Your level"
                                options={LEVELS}
                                selected={form.experienceLevel}
                                onSelect={(v: string) => setForm({ ...form, experienceLevel: v })}
                                itemKey={(i: any) => i.key}
                                itemLabel={(i: any) => i.label}
                                error={errors.experienceLevel}
                            />

                            <View {...anchor('rate')} />
                            <FormField
                                label="Hourly Rate (₹, optional)"
                                placeholder="e.g. 500"
                                value={form.hourlyRate}
                                onChangeText={(v: string) => setForm({ ...form, hourlyRate: v.replace(/[^0-9]/g, '').slice(0, 6) })}
                                keyboardType="number-pad"
                                maxLength={6}
                            />
                            <Text className="text-[#8E8E9A] text-[12px] -mt-2 mb-4 ml-1">
                                Shown on your card (e.g. ₹500/hr) so brands can see your price.
                            </Text>

                            <SelectField
                                label="Availability"
                                required
                                placeholder="Select Availability"
                                options={AVAILABILITY_OPTIONS}
                                selected={form.availability}
                                onSelect={(v: string) => setForm({ ...form, availability: v })}
                                itemKey={(i: any) => i.key}
                                itemLabel={(i: any) => i.label}
                                error={errors.availability}
                            />

                            <View {...anchor('skills')} />
                            <FormField
                                label="Skills"
                                required
                                placeholder="e.g. Logo Design, Copywriting (comma separated)"
                                value={form.skillsInput}
                                onChangeText={(v: string) => setForm({ ...form, skillsInput: sanitizeSkills(v) })}
                                error={errors.skillsInput}
                                maxLength={SKILLS_MAX_LENGTH}
                                minLength={SKILLS_MIN_LENGTH}
                            />

                            <LocationField
                                label="Location"
                                required
                                placeholder="Start typing your city"
                                value={form.location}
                                onChangeText={(v: string) => setForm({ ...form, location: v })}
                                error={errors.location}
                            />
                            <TouchableOpacity
                                onPress={handleSignup}
                                disabled={loading}
                                className={`h-[60px] rounded-full items-center justify-center mb-0 shadow-lg mt-8 ${isStep2Valid && !loading ? 'bg-[#F26930] shadow-orange-500/30' : 'bg-[#2A2A2A]'
                                    }`}
                            >
                                {loading ? (
                                    <ActivityIndicator color="white" />
                                ) : (
                                    <Text className={`font-poppins-bold text-lg ${isStep2Valid ? 'text-white' : 'text-[#F5F5F5]'}`}>
                                        {mode === 'update' ? 'Update Profile' : 'Complete Profile'}
                                    </Text>
                                )}
                            </TouchableOpacity>
                        </>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
            <SuccessModal visible={showSuccessModal} onClose={handleSuccessClose} />
            <SaveChangesConfirmModal
                visible={showSaveConfirm}
                onCancel={() => setShowSaveConfirm(false)}
                onConfirm={submitProfile}
                saving={loading}
            />
            <IgVerifyModal
                visible={igVerifyModalVisible}
                code={igVerification?.code}
                instagramUsername={igVerification?.instagramUsername}
                digiTagInstagram={igVerification?.digiTagInstagram}
                expiresAt={igVerification?.expiresAt}
                status={igModalStatus}
                accentColor={ACCENT}
                onClose={handleIgModalClose}
            />
            {token && (
                <EmailVerifyModal
                    visible={emailVerifyModalVisible}
                    token={token}
                    email={form.email.trim().toLowerCase()}
                    accentColor={ACCENT}
                    onVerified={(verified: string) => { setVerifiedEmail(verified); setEmailVerifyModalVisible(false); }}
                    onClose={() => setEmailVerifyModalVisible(false)}
                />
            )}
        </SafeAreaView>
    );
}

const SuccessModal = ({ visible, onClose }: { visible: boolean; onClose: () => void }) => {
    useEffect(() => {
        if (visible) {
            const timer = setTimeout(() => {
                onClose();
            }, 1400);
            return () => clearTimeout(timer);
        }
    }, [visible, onClose]);

    return (
        <Modal visible={visible} transparent animationType="fade">
            <TouchableOpacity
                activeOpacity={1}
                onPress={onClose}
                className="flex-1 bg-black/80 items-center justify-center px-6"
            >
                <TouchableOpacity
                    activeOpacity={1}
                    className="bg-[#1A1A1A] w-full rounded-[32px] p-8 items-center border border-white/10"
                >
                    <View className="w-56 h-56 mb-2 items-center justify-center">
                        <Image
                            source={require('../../assets/images/success.gif')}
                            className="w-full h-full"
                            resizeMode="contain"
                        />
                    </View>

                    <Text className="text-white font-poppins-bold text-[32px] mb-2 text-center leading-tight">
                        You&apos;re all set!
                    </Text>

                    <Text className="text-white/60 font-poppins-regular text-center text-[16px] mb-8">
                        You are ready to collaborate as
                    </Text>

                    <View
                        className="bg-[#F9D1C5] px-8 py-2 rounded-full"
                    >
                        <Text className="text-[#F26930] font-poppins-semibold text-lg">Freelancer</Text>
                    </View>
                </TouchableOpacity>
            </TouchableOpacity>
        </Modal>
    );
};

const SaveChangesConfirmModal = ({ visible, onCancel, onConfirm, saving }: { visible: boolean; onCancel: () => void; onConfirm: () => void; saving: boolean }) => (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
        <View className="flex-1 bg-black/70 items-center justify-center px-6">
            <View className="bg-[#1A1A1A] w-full rounded-[28px] p-7 border border-white/10">
                <Text className="text-white font-poppins-bold text-[20px] mb-2 text-center">Save Changes?</Text>
                <Text className="text-white/60 font-poppins-regular text-center text-[14px] mb-7 leading-5">
                    Your profile will be updated with the changes you made.
                </Text>
                <View className="flex-row gap-3">
                    <TouchableOpacity
                        onPress={onCancel}
                        disabled={saving}
                        activeOpacity={0.8}
                        className="flex-1 h-[52px] rounded-full items-center justify-center border border-white/15"
                    >
                        <Text className="text-white font-poppins-semibold text-[15px]">Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={onConfirm}
                        disabled={saving}
                        activeOpacity={0.8}
                        className="flex-1 h-[52px] rounded-full items-center justify-center bg-[#F26930]"
                    >
                        {saving ? <ActivityIndicator color="#fff" /> : <Text className="text-white font-poppins-semibold text-[15px]">Save Changes</Text>}
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    </Modal>
);
