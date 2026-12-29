import { Ionicons } from '@expo/vector-icons';
import { gstinProblem, normalizeGstin } from '@/services/gstin';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StatusBar,
    Text,
    TextInput,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View,
} from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { SafeAreaView } from 'react-native-safe-area-context';
import ProfileTypeDropdown from '../Components/ui/ProfileTypeDropdown';
import { useAuth } from '../context/AuthContext';
import { companyLabel } from '../services/roles';
import { pickImage } from '../services/pickImage';
import { createBrandProfile, getMyBrandProfile, updateBrandProfile, uploadImage } from '../services/userService';

const LANGUAGES = [
    'English',
    'Hindi',
    'Punjabi',
    'Bengali',
    'Tamil',
    'Telugu',
    'Marathi',
    'Gujarati',
    'Kannada',
    'Malayalam',
    'Odia',
];

const CATEGORIES = [
    'E-commerce & Retail',
    'Fashion & Apparel',
    'Tech & Electronics',
    'Beauty & Personal Care',
    'Food & Beverage',
    'Health & Fitness',
    'Travel & Hospitality',
    'Education & EdTech',
    'Entertainment & Media',
    'Finance & Fintech',
];

// What kind of agency it is (shown instead of the brand industries for Agency accounts).
const AGENCY_CATEGORIES = [
    'Influencer Marketing',
    'Digital Marketing',
    'Advertising & Creative',
    'Social Media Management',
    'Talent Management',
    'PR & Communications',
    'Media Buying',
    'Production House',
    'Events & Experiential',
    'Full-service Agency',
];

/** Company registration for Brands and Agencies (both keep a company profile; the copy follows the role). */
export default function BrandsCompleteProfile() {
    const router = useRouter();
    const { token, userId, userRole, setProfileCompleted, setProfiles } = useAuth();
    const isAgency = userRole === 'AGENCY';
    const kind = companyLabel(userRole); // "Brand" / "Agency"
    const categories = isAgency ? AGENCY_CATEGORIES : CATEGORIES;

    // Form fields
    const [firstName, setFirstName] = useState('');
    const [email, setEmail] = useState('');
    const [primaryLanguage, setPrimaryLanguage] = useState('');
    const [secondaryLanguage, setSecondaryLanguage] = useState('');
    const [category, setCategory] = useState('');
    const [businessName, setBusinessName] = useState('');
    const [gstNumber, setGstNumber] = useState('');
    const [isGstVerified, setIsGstVerified] = useState(false);

    // Optional logo — a local uri until Continue uploads it.
    const [logoUri, setLogoUri] = useState<string | null>(null);
    const chooseLogo = async () => {
        const uri = await pickImage({ title: `${kind} Logo`, square: true });
        if (uri) setLogoUri(uri);
    };

    // Social Media Platforms
    const [instagramLink, setInstagramLink] = useState('');
    const [instagramFollowers, setInstagramFollowers] = useState('');
    const [youtubeLink, setYoutubeLink] = useState('');
    const [youtubeFollowers, setYoutubeFollowers] = useState('');
    const [snapchatLink, setSnapchatLink] = useState('');
    const [snapchatFollowers, setSnapchatFollowers] = useState('');
    const [twitterLink, setTwitterLink] = useState('');
    const [twitterFollowers, setTwitterFollowers] = useState('');

    // Modal state
    const [activeModal, setActiveModal] = useState<'primaryLang' | 'secLang' | 'category' | null>(null);
    const [loading, setLoading] = useState(false);

    // Logo already saved on the profile — shown until a new one is picked.
    // Kept apart from logoUri, which is only ever a new local pick to upload.
    const [savedLogoUrl, setSavedLogoUrl] = useState<string | null>(null);

    // The form's fields, by name: what the on-device draft stores and restores.
    const FIELDS = {
        firstName: [firstName, setFirstName], email: [email, setEmail],
        primaryLanguage: [primaryLanguage, setPrimaryLanguage], secondaryLanguage: [secondaryLanguage, setSecondaryLanguage],
        category: [category, setCategory], businessName: [businessName, setBusinessName], gstNumber: [gstNumber, setGstNumber],
        instagramLink: [instagramLink, setInstagramLink], instagramFollowers: [instagramFollowers, setInstagramFollowers],
        youtubeLink: [youtubeLink, setYoutubeLink], youtubeFollowers: [youtubeFollowers, setYoutubeFollowers],
        snapchatLink: [snapchatLink, setSnapchatLink], snapchatFollowers: [snapchatFollowers, setSnapchatFollowers],
        twitterLink: [twitterLink, setTwitterLink], twitterFollowers: [twitterFollowers, setTwitterFollowers],
    } as const satisfies Record<string, readonly [string, React.Dispatch<React.SetStateAction<string>>]>;
    type FieldName = keyof typeof FIELDS;
    const draftKey = userId ? `@company_profile_draft:${userId}` : null;
    // Saving starts only after the draft and the saved profile have been loaded,
    // so an empty form never overwrites a stored draft.
    const [restored, setRestored] = useState(false);

    // Edit Profile opens this same screen: fill the inputs with what's already
    // saved. Two sources: the profile on the server and the on-device draft of this
    // form. The server doesn't keep email, languages or follower counts, and a submit
    // that failed (e.g. on GST) kept nothing, so the draft carries those. A draft
    // that was never submitted is newer than the server copy and wins; after a
    // successful submit the server wins and the draft only fills the gaps.
    // Only empty fields are filled, so anything typed meanwhile is kept.
    useEffect(() => {
        if (!token) return;
        let cancelled = false;
        Promise.all([
            getMyBrandProfile(token),
            draftKey ? AsyncStorage.getItem(draftKey).catch(() => null) : Promise.resolve(null),
        ]).then(([res, rawDraft]) => {
            if (cancelled) return;
            const p = res.success ? res.data : null;
            const text = (v: any) => (v === null || v === undefined ? '' : String(v));
            const fromServer: Partial<Record<FieldName, string>> = {};
            if (p) {
                const langs: string[] = Array.isArray(p.languages) ? p.languages.filter(Boolean) : [];
                Object.assign(fromServer, {
                    firstName: text(p.contactPerson), email: text(p.email),
                    primaryLanguage: text(p.language || langs[0]), secondaryLanguage: text(langs[1] || langs[0] || p.language),
                    category: text(p.industry), businessName: text(p.name), gstNumber: text(p.gstin),
                    instagramLink: text(p.instagramHandle), instagramFollowers: text(p.instagramFollowers),
                    youtubeLink: text(p.youtubeHandle), youtubeFollowers: text(p.youtubeFollowers),
                    snapchatLink: text(p.snapchatHandle), snapchatFollowers: text(p.snapchatFollowers),
                    twitterLink: text(p.twitterHandle), twitterFollowers: text(p.twitterFollowers),
                });
                if (p.profilePicture) setSavedLogoUrl(p.profilePicture);
            }
            let draft: { fields?: Partial<Record<FieldName, string>>; submitted?: boolean } = {};
            try { draft = rawDraft ? JSON.parse(rawDraft) : {}; } catch { /* corrupt draft: ignore */ }
            const fromDraft = draft.fields || {};
            const [first, second] = draft.submitted ? [fromServer, fromDraft] : [fromDraft, fromServer];
            (Object.keys(FIELDS) as FieldName[]).forEach((name) => {
                const val = first[name] || second[name] || '';
                if (val) FIELDS[name][1]((prev) => prev || val);
            });
            setRestored(true);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, draftKey]);

    const formValues = (Object.keys(FIELDS) as FieldName[]).reduce(
        (acc, name) => ({ ...acc, [name]: FIELDS[name][0] }), {} as Record<FieldName, string>);
    const writeDraft = (submitted: boolean) => {
        if (draftKey) AsyncStorage.setItem(draftKey, JSON.stringify({ fields: formValues, submitted })).catch(() => {});
    };
    // Keep the draft up to date while typing (short debounce).
    const formSignature = JSON.stringify(formValues);
    useEffect(() => {
        if (!restored) return;
        const t = setTimeout(() => writeDraft(false), 400);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formSignature, restored]);

    const handleVerifyGst = () => {
        const problem = gstinProblem(gstNumber);
        if (problem) {
            setIsGstVerified(false);
            Alert.alert('Invalid GST Number', problem);
            return;
        }
        setGstNumber(normalizeGstin(gstNumber));
        setIsGstVerified(true);
    };

    const handleContinue = async () => {
        if (!firstName.trim()) {
            Alert.alert('First Name Required', 'Please enter your first name.');
            return;
        }
        if (!email.trim() || !email.includes('@')) {
            Alert.alert('Valid Email Required', 'Please enter a valid email address.');
            return;
        }
        if (!primaryLanguage) {
            Alert.alert('Primary Language Required', 'Please select your primary language.');
            return;
        }
        if (!languageChoice) {
            Alert.alert('Language Required', 'Please select a language.');
            return;
        }
        if (!category) {
            Alert.alert('Category Required', isAgency ? 'Please select your agency type.' : 'Please select a business category.');
            return;
        }
        if (!businessName.trim()) {
            Alert.alert(isAgency ? 'Agency Name Required' : 'Business Name Required', isAgency ? 'Please enter your agency name.' : 'Please enter your business name.');
            return;
        }
        const gstProblem = gstinProblem(gstNumber);
        if (gstProblem) {
            Alert.alert(gstNumber.trim() ? 'Invalid GST Number' : 'GST Number Required', gstProblem);
            return;
        }
        if (!instagramLink.trim()) {
            Alert.alert('Instagram Link Required', 'Please enter your Instagram link.');
            return;
        }

        if (!token) {
            Alert.alert('Sign in required', 'Please sign in again to continue.');
            return;
        }

        // Email isn't sent: the backend only accepts an OTP-verified brand
        // email, and this screen has no verify step yet.
        const payload = {
            name: businessName.trim(),
            contactPerson: firstName.trim(),
            industry: category,
            gstin: normalizeGstin(gstNumber),
            instagramHandle: instagramLink.trim() || undefined,
            youtubeHandle: youtubeLink.trim() || undefined,
        };

        setLoading(true);
        if (logoUri) {
            const up = await uploadImage({ uri: logoUri, name: 'logo.jpg', type: 'image/jpeg' }, token, 'profiles');
            if (!up.success || !up.data?.url) {
                setLoading(false);
                Alert.alert('Logo upload failed', `${up.error || 'Please try again.'}\n\nYou can also remove the logo and add it later.`);
                return;
            }
            Object.assign(payload, { profilePicture: up.data.url, profilePictureKey: up.data.key });
        }
        const existing = await getMyBrandProfile(token);
        const res = existing.success && existing.data
            ? await updateBrandProfile(payload, token)
            : await createBrandProfile(payload, token);
        setLoading(false);

        if (!res.success) {
            Alert.alert('Could Not Submit', res.error || 'Please try again.');
            return;
        }
        writeDraft(true);
        setProfileCompleted(true);
        setProfiles(isAgency ? { AGENCY: true } : { BRAND: true });
        const approved = res.data?.approvalStatus === 'APPROVED';
        Alert.alert(
            approved ? 'Profile Updated' : 'Submitted for Approval',
            approved ? `Your ${kind.toLowerCase()} profile has been updated.` : `Your ${kind.toLowerCase()} profile has been sent to the DigiTag team for approval.`,
            [{ text: 'OK', onPress: () => router.replace('/welcome') }],
        );
    };

    const languageChoice = secondaryLanguage || primaryLanguage;

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#060606' }}>
            <StatusBar barStyle="light-content" backgroundColor="#060606" />

            {/* Header */}
            <View className="flex-row items-center justify-between px-4 pt-3 pb-4 mt-10">
                <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => router.back()}
                    className="w-[42px] h-[42px] rounded-full bg-white/[0.08] items-center justify-center"
                >
                    <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
                </TouchableOpacity>
                <Text className="text-white text-2xl font-medium tracking-tight text-center">
                    Complete Profile
                </Text>
                <View className="w-[42px]" />
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1 }}
            >
                <ScrollView
                    contentContainerClassName="px-4 pb-10 gap-4"
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Profile type (replaces the separate role-selection screen) */}
                    <ProfileTypeDropdown current={isAgency ? 'AGENCY' : 'BRAND'} />

                    {/* Logo (optional) */}
                    <View className="items-center mt-2">
                        <TouchableOpacity activeOpacity={0.8} onPress={chooseLogo} style={{ width: 96, height: 96 }}>
                            <View
                                style={{
                                    width: 96, height: 96, borderRadius: 48, overflow: 'hidden',
                                    backgroundColor: 'rgba(255,255,255,0.06)',
                                    borderWidth: 1.5, borderStyle: (logoUri || savedLogoUrl) ? 'solid' : 'dashed',
                                    borderColor: (logoUri || savedLogoUrl) ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.3)',
                                    alignItems: 'center', justifyContent: 'center',
                                }}
                            >
                                {(logoUri || savedLogoUrl)
                                    ? <Image source={{ uri: (logoUri || savedLogoUrl) as string }} style={{ width: 96, height: 96 }} />
                                    : <Ionicons name="business-outline" size={34} color="#8A8A99" />}
                            </View>
                            <View style={{ position: 'absolute', right: 0, bottom: 0, width: 30, height: 30, borderRadius: 15, backgroundColor: isAgency ? '#E8B04A' : '#5B3FFF', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#060606' }}>
                                <Ionicons name={(logoUri || savedLogoUrl) ? 'pencil' : 'camera'} size={14} color="#fff" />
                            </View>
                        </TouchableOpacity>
                        <Text className="text-white text-sm mt-2">{kind} Logo <Text className="text-[#8A8A99]">(optional)</Text></Text>
                        {logoUri && (
                            <TouchableOpacity onPress={() => setLogoUri(null)} hitSlop={8}>
                                <Text className="text-[#8A8A99] text-xs mt-1 underline">Remove</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* First Name * */}
                    <View className="gap-2">
                        <Text className="text-white text-sm">
                            First Name <Text className="text-[#E92E4A]">*</Text>
                        </Text>
                        <View className="bg-white/10 border border-neutral-700/50 rounded-xl h-14 px-4 justify-center">
                            <TextInput
                                className="text-white text-base flex-1"
                                value={firstName}
                                onChangeText={setFirstName}
                                placeholder="First Name"
                                placeholderTextColor="#6E7180"
                            />
                        </View>
                    </View>

                    {/* Email Id * */}
                    <View className="gap-2">
                        <Text className="text-white text-sm">
                            Email Id <Text className="text-[#E92E4A]">*</Text>
                        </Text>
                        <View className="bg-white/10 border border-neutral-700/50 rounded-xl h-14 px-4 justify-center">
                            <TextInput
                                className="text-white text-base flex-1"
                                value={email}
                                onChangeText={setEmail}
                                placeholder="Email Id"
                                placeholderTextColor="#6E7180"
                                keyboardType="email-address"
                                autoCapitalize="none"
                            />
                        </View>
                    </View>

                    {/* Primary Language * */}
                    <View className="gap-2">
                        <Text className="text-white text-sm">
                            Primary Language <Text className="text-[#E92E4A]">*</Text>
                        </Text>
                        <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => setActiveModal('primaryLang')}
                            className="bg-white/10 border border-neutral-700/50 rounded-xl h-14 px-4 flex-row items-center justify-between"
                        >
                            <Text className={primaryLanguage ? 'text-white text-base' : 'text-[#6E7180] text-base'}>
                                {primaryLanguage || 'Select Language'}
                            </Text>
                            <Ionicons name="chevron-down" size={18} color="#FFFFFF" />
                        </TouchableOpacity>
                    </View>

                    {/* Language * */}
                    <View className="gap-2">
                        <Text className="text-white text-sm">
                            Language <Text className="text-[#E92E4A]">*</Text>
                        </Text>
                        <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => setActiveModal('secLang')}
                            className="bg-white/10 border border-neutral-700/50 rounded-xl h-14 px-4 flex-row items-center justify-between"
                        >
                            <Text className={secondaryLanguage ? 'text-white text-base' : 'text-[#6E7180] text-base'}>
                                {secondaryLanguage || 'Select Language'}
                            </Text>
                            <Ionicons name="chevron-down" size={18} color="#FFFFFF" />
                        </TouchableOpacity>
                    </View>

                    {/* Category * */}
                    <View className="gap-2">
                        <Text className="text-white text-sm">
                            {isAgency ? 'Agency Type' : 'Category'} <Text className="text-[#E92E4A]">*</Text>
                        </Text>
                        <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => setActiveModal('category')}
                            className="bg-white/10 border border-neutral-700/50 rounded-xl h-14 px-4 flex-row items-center justify-between"
                        >
                            <Text className={category ? 'text-white text-base' : 'text-[#6E7180] text-base'}>
                                {category || (isAgency ? 'Select agency type' : 'Select category')}
                            </Text>
                            <Ionicons name="chevron-down" size={18} color="#FFFFFF" />
                        </TouchableOpacity>
                    </View>

                    {/* Business Name * */}
                    <View className="gap-2">
                        <Text className="text-white text-sm">
                            {isAgency ? 'Agency Name' : 'Business Name'} <Text className="text-[#E92E4A]">*</Text>
                        </Text>
                        <View className="bg-white/10 border border-neutral-700/50 rounded-xl h-14 px-4 justify-center">
                            <TextInput
                                className="text-white text-base flex-1"
                                value={businessName}
                                onChangeText={setBusinessName}
                                placeholder={isAgency ? 'Agency Name' : 'Business Name'}
                                placeholderTextColor="#6E7180"
                            />
                        </View>
                    </View>

                    {/* GST Number * */}
                    <View className="gap-2">
                        <Text className="text-white text-sm">
                            GST Number <Text className="text-[#E92E4A]">*</Text>
                        </Text>
                        <View className="flex-row gap-3 items-center">
                            <View className="flex-1 bg-white/10 border border-neutral-700/50 rounded-xl h-14 px-4 justify-center">
                                <TextInput
                                    className="text-white text-base flex-1"
                                    value={gstNumber}
                                    onChangeText={(val) => {
                                        setGstNumber(val);
                                        setIsGstVerified(false);
                                    }}
                                    placeholder="e.g. 22AAAAA0000A1ZC"
                                    maxLength={18}
                                    placeholderTextColor="#6E7180"
                                    autoCapitalize="characters"
                                />
                            </View>
                            <TouchableOpacity
                                activeOpacity={0.8}
                                onPress={handleVerifyGst}
                                className={isGstVerified
                                    ? 'bg-[#10B981] border border-[#059669] h-14 rounded-xl px-5 items-center justify-center'
                                    : 'bg-[#6C47FF] border border-[#253E93] h-14 rounded-xl px-5 items-center justify-center'}
                            >
                                <Text className="text-white text-base font-medium">
                                    {isGstVerified ? 'Valid ✓' : 'Check'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Social media Platforms Section */}
                    <Text className="text-white text-2xl font-semibold tracking-tight mt-3 mb-1">
                        Social media Platforms
                    </Text>

                    {/* Instagram * */}
                    <View className="gap-2">
                        <Text className="text-white text-sm">
                            Instagram <Text className="text-[#E92E4A]">*</Text>
                        </Text>
                        <View className="flex-row gap-3">
                            <View className="flex-[3] bg-white/10 border border-neutral-700/50 rounded-xl h-14 px-4 justify-center">
                                <TextInput
                                    className="text-white text-base flex-1"
                                    value={instagramLink}
                                    onChangeText={setInstagramLink}
                                    placeholder="Instagram links"
                                    placeholderTextColor="#6E7180"
                                    autoCapitalize="none"
                                />
                            </View>
                            <View className="flex-1 bg-white/10 border border-neutral-700/50 rounded-xl h-14 px-4 justify-center">
                                <TextInput
                                    className="text-white text-center text-[13px] flex-1"
                                    value={instagramFollowers}
                                    onChangeText={setInstagramFollowers}
                                    placeholder="Followers"
                                    placeholderTextColor="#6E7180"
                                    keyboardType="numeric"
                                />
                            </View>
                        </View>
                    </View>

                    {/* Youtube */}
                    <View className="gap-2">
                        <Text className="text-white text-sm">Youtube</Text>
                        <View className="flex-row gap-3">
                            <View className="flex-[3] bg-white/10 border border-neutral-700/50 rounded-xl h-14 px-4 justify-center">
                                <TextInput
                                    className="text-white text-base flex-1"
                                    value={youtubeLink}
                                    onChangeText={setYoutubeLink}
                                    placeholder="Youtube links"
                                    placeholderTextColor="#6E7180"
                                    autoCapitalize="none"
                                />
                            </View>
                            <View className="flex-1 bg-white/10 border border-neutral-700/50 rounded-xl h-14 px-4 justify-center">
                                <TextInput
                                    className="text-white text-center text-[13px] flex-1"
                                    value={youtubeFollowers}
                                    onChangeText={setYoutubeFollowers}
                                    placeholder="Followers"
                                    placeholderTextColor="#6E7180"
                                    keyboardType="numeric"
                                />
                            </View>
                        </View>
                    </View>

                    {/* Snapchat */}
                    <View className="gap-2">
                        <Text className="text-white text-sm">Snapchat</Text>
                        <View className="flex-row gap-3">
                            <View className="flex-[3] bg-white/10 border border-neutral-700/50 rounded-xl h-14 px-4 justify-center">
                                <TextInput
                                    className="text-white text-base flex-1"
                                    value={snapchatLink}
                                    onChangeText={setSnapchatLink}
                                    placeholder="Snapchat links"
                                    placeholderTextColor="#6E7180"
                                    autoCapitalize="none"
                                />
                            </View>
                            <View className="flex-1 bg-white/10 border border-neutral-700/50 rounded-xl h-14 px-4 justify-center">
                                <TextInput
                                    className="text-white text-center text-[13px] flex-1"
                                    value={snapchatFollowers}
                                    onChangeText={setSnapchatFollowers}
                                    placeholder="Followers"
                                    placeholderTextColor="#6E7180"
                                    keyboardType="numeric"
                                />
                            </View>
                        </View>
                    </View>

                    {/* Twitter */}
                    <View className="gap-2">
                        <Text className="text-white text-sm">Twitter</Text>
                        <View className="flex-row gap-3">
                            <View className="flex-[3] bg-white/10 border border-neutral-700/50 rounded-xl h-14 px-4 justify-center">
                                <TextInput
                                    className="text-white text-base flex-1"
                                    value={twitterLink}
                                    onChangeText={setTwitterLink}
                                    placeholder="Twitter links"
                                    placeholderTextColor="#6E7180"
                                    autoCapitalize="none"
                                />
                            </View>
                            <View className="flex-1 bg-white/10 border border-neutral-700/50 rounded-xl h-14 px-4 justify-center">
                                <TextInput
                                    className="text-white text-center text-[13px] flex-1"
                                    value={twitterFollowers}
                                    onChangeText={setTwitterFollowers}
                                    placeholder="Followers"
                                    placeholderTextColor="#6E7180"
                                    keyboardType="numeric"
                                />
                            </View>
                        </View>
                    </View>

                    {/* Continue Button */}
                    <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={handleContinue}
                        disabled={loading}
                        style={{
                            marginTop: 24,
                            borderRadius: 28,
                            shadowColor: isAgency ? '#E8B04A' : '#1A8CFF',
                            shadowOpacity: 0.35,
                            shadowRadius: 12,
                            shadowOffset: { width: 0, height: 6 },
                            elevation: 6,
                            opacity: loading ? 0.7 : 1,
                        }}
                    >
                        {/* LinearGradient ignores className — layout must go in style. */}
                        <LinearGradient
                            colors={isAgency ? ['#F2C46B', '#D9932A'] : ['#1A8CFF', '#6633E5']}
                            start={{ x: 0, y: 0.5 }}
                            end={{ x: 1, y: 0.5 }}
                            style={{ height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' }}
                        >
                            {loading ? (
                                <ActivityIndicator color={isAgency ? '#1A1206' : '#FFFFFF'} size="small" />
                            ) : (
                                <Text style={{ color: isAgency ? '#1A1206' : '#FFFFFF', fontSize: 17, fontFamily: 'Poppins_600SemiBold' }}>Continue</Text>
                            )}
                        </LinearGradient>
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>

            {/* Modal Selectors */}
            <Modal
                visible={activeModal !== null}
                transparent
                animationType="fade"
                onRequestClose={() => setActiveModal(null)}
            >
                <TouchableWithoutFeedback onPress={() => setActiveModal(null)}>
                    <View className="flex-1 bg-black/75 justify-center items-center px-5">
                        <TouchableWithoutFeedback>
                            <View className="w-full bg-[#181820] rounded-2xl p-5 border border-white/10">
                                <View className="flex-row items-center justify-between mb-4 pb-3 border-b border-white/10">
                                    <Text className="text-white text-lg font-medium">
                                        {activeModal === 'primaryLang' && 'Select Primary Language'}
                                        {activeModal === 'secLang' && 'Select Language'}
                                        {activeModal === 'category' && (isAgency ? 'Select Agency Type' : 'Select Category')}
                                    </Text>
                                    <TouchableOpacity onPress={() => setActiveModal(null)}>
                                        <Ionicons name="close" size={22} color="#FFFFFF" />
                                    </TouchableOpacity>
                                </View>

                                <ScrollView className="max-h-[320px]">
                                    {(activeModal === 'primaryLang' || activeModal === 'secLang') &&
                                        LANGUAGES.map((lang) => {
                                            const current = activeModal === 'primaryLang' ? primaryLanguage : secondaryLanguage;
                                            const isSelected = current === lang;
                                            return (
                                                <TouchableOpacity
                                                    key={lang}
                                                    className="py-3.5 px-3 flex-row items-center justify-between border-b border-white/5"
                                                    onPress={() => {
                                                        if (activeModal === 'primaryLang') setPrimaryLanguage(lang);
                                                        else setSecondaryLanguage(lang);
                                                        setActiveModal(null);
                                                    }}
                                                >
                                                    <Text className={isSelected ? 'text-[#1A8CFF] text-base font-medium' : 'text-[#B8B8C6] text-base'}>
                                                        {lang}
                                                    </Text>
                                                    {isSelected && <Ionicons name="checkmark" size={18} color="#1A8CFF" />}
                                                </TouchableOpacity>
                                            );
                                        })}

                                    {activeModal === 'category' &&
                                        categories.map((cat) => (
                                            <TouchableOpacity
                                                key={cat}
                                                className="py-3.5 px-3 flex-row items-center justify-between border-b border-white/5"
                                                onPress={() => {
                                                    setCategory(cat);
                                                    setActiveModal(null);
                                                }}
                                            >
                                                <Text className={category === cat ? 'text-[#1A8CFF] text-base font-medium' : 'text-[#B8B8C6] text-base'}>
                                                    {cat}
                                                </Text>
                                                {category === cat && <Ionicons name="checkmark" size={18} color="#1A8CFF" />}
                                            </TouchableOpacity>
                                        ))}
                                </ScrollView>
                            </View>
                        </TouchableWithoutFeedback>
                    </View>
                </TouchableWithoutFeedback>
            </Modal>
        </SafeAreaView>
    );
}
