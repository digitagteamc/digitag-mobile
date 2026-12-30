import { Ionicons } from '@expo/vector-icons';
import KeyboardAvoid from '@/Components/ui/KeyboardAvoid';
import { LinearGradient } from 'expo-linear-gradient';
import { isAgencyRole } from '../services/roles';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    SafeAreaView,
    ScrollView,
    StatusBar,
    Text,
    TextInput,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View,
} from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { useAuth } from '../context/AuthContext';
import { useProfileGate } from '../context/ProfileGateContext';
import DeliverablePicker from '../Components/campaign/DeliverablePicker';
import { BUDGET_RANGES, CREATOR_COUNTS, DEADLINE_OPTIONS } from '../Components/campaign/options';
import { pickImage } from '../services/pickImage';
import { createBrandRequirement, getBrandRequirementById, getCategories, getMyBrandProfile, uploadImage } from '../services/userService';

const MAX_CAMPAIGN_IMAGES = 3;

// Brand = blue/violet, Agency = gold (matches each role's home).
const BRAND_ACCENT = { accent: '#1A8CFF', cta: ['#1A8CFF', '#6633E5'] as const, chip: ['#8E44FF', '#CC1AE5'] as const, ctaText: '#FFFFFF', glow: 'rgba(26,140,255,0.4)' };
const AGENCY_ACCENT = { accent: '#E8B04A', cta: ['#F2C46B', '#D9932A'] as const, chip: ['#F2C46B', '#C98A1E'] as const, ctaText: '#1A1206', glow: 'rgba(232,176,74,0.4)' };

const OBJECTIVES = ['Awareness', 'Engagement', 'Conversions', 'App Installs', 'Product Launch', 'Sales', 'Website Traffic', 'Other'] as const;



const NICHES = [
    'Tech & Gadgets',
    'Fashion & Lifestyle',
    'Beauty & Skincare',
    'Food & Beverage',
    'Fitness & Health',
    'Travel & Hospitality',
    'Gaming & Esports',
    'Education & Career',
    'Finance & Real Estate',
    'Entertainment & Music',
];

// Used only if GET /categories fails. Campaign category names must match profile categories
// exactly — that's how "Auto-invite matching creators" finds who to notify.
const FALLBACK_CREATOR_CATEGORIES = ['Beauty', 'Fashion', 'Fitness', 'Food', 'Tech', 'Travel', 'Lifestyle', 'Entertainment', 'Education', 'Gaming'];
const CATEGORIES = [
    'Photography',
    'Videography',
    'Editor',
    'Script Writers',
    'Models',
    'Social Media Manager',
    'Styling & Makeup',
    'Growth Specialist',
    'Voice Over',
];



/** "5 - 10 creators" → { min: 5, max: 10 }; "50+ creators" → { min: 50 }. */
function parseCreatorCount(label: string): { min?: number; max?: number } {
    const nums = (label.match(/\d+/g) || []).map(Number);
    if (nums.length >= 2) return { min: nums[0], max: nums[1] };
    if (nums.length === 1) return { min: nums[0] };
    return {};
}

export default function BrandCreateCampaign() {
    const router = useRouter();
    // "Post again" from the Campaign tab: pre-fill from that campaign instead of the draft.
    const { duplicateId } = useLocalSearchParams<{ duplicateId?: string }>();
    const { requireProfile } = useProfileGate();
    const { token, userRole } = useAuth();
    const isAgency = isAgencyRole(userRole);
    const A = isAgency ? AGENCY_ACCENT : BRAND_ACCENT;
    const [launching, setLaunching] = useState(false);
    // A new brand waits for DigiTag approval before it can launch; say so up front
    // instead of only after the whole form is filled in.
    const [approval, setApproval] = useState<string | null>(null);
    useEffect(() => {
        if (!token) return;
        getMyBrandProfile(token).then((res) => { if (res.success) setApproval(res.data?.approvalStatus ?? null); });
    }, [token]);
    // Reference images (product shots, mood board) — local uris, uploaded on launch.
    const [images, setImages] = useState<string[]>([]);
    const addImage = async () => {
        if (images.length >= MAX_CAMPAIGN_IMAGES) return;
        const uri = await pickImage({ title: 'Add Campaign Image' });
        if (uri) setImages((prev) => (prev.length >= MAX_CAMPAIGN_IMAGES ? prev : [...prev, uri]));
    };

    // Form state
    const [brief, setBrief] = useState('');
    const [targetNiche, setTargetNiche] = useState('');
    const [objective, setObjective] = useState<typeof OBJECTIVES[number]>('Awareness');
    const [otherObjective, setOtherObjective] = useState('');
    // Collapse whitespace; ':' / newlines would break the "Objective: X" line in the brief.
    const objectiveText = objective === 'Other' ? otherObjective.replace(/[\n:]/g, ' ').replace(/\s+/g, ' ').trim() : objective;
    const [budget, setBudget] = useState('₹50,000 - ₹1,00,000');
    const [category, setCategory] = useState('');
    const [numCreators, setNumCreators] = useState('5 - 10 creators');
    const [autoInvite, setAutoInvite] = useState(true);
    const [deliverables, setDeliverables] = useState<string[]>(['Story', 'Collab Reel', 'Non-Collab Reel']);
    // Shows the requirement under "Brand Posts" for freelancers as well as creators.
    const [freelancersCanSee, setFreelancersCanSee] = useState(true);
    // Applications close after N days (0 = stays open until filled/closed by you).
    const [deadlineDays, setDeadlineDays] = useState(14);

    // Draft: kept on this phone per role, restored the next time the form opens.
    const draftKey = `campaignDraft:${userRole ?? 'BRAND'}`;
    useEffect(() => {
        if (duplicateId) return; // the "Post again" effect below fills the form
        AsyncStorage.getItem(draftKey).then((raw) => {
            if (!raw) return;
            try {
                const d = JSON.parse(raw);
                if (typeof d.brief === 'string') setBrief(d.brief);
                if (typeof d.targetNiche === 'string') setTargetNiche(d.targetNiche);
                if (OBJECTIVES.includes(d.objective)) setObjective(d.objective);
                if (typeof d.otherObjective === 'string') setOtherObjective(d.otherObjective);
                if (typeof d.budget === 'string') setBudget(d.budget);
                if (typeof d.category === 'string') setCategory(d.category);
                if (typeof d.numCreators === 'string') setNumCreators(d.numCreators);
                if (typeof d.autoInvite === 'boolean') setAutoInvite(d.autoInvite);
                if (Array.isArray(d.deliverables)) setDeliverables(d.deliverables);
                if (typeof d.freelancersCanSee === 'boolean') setFreelancersCanSee(d.freelancersCanSee);
                if (DEADLINE_OPTIONS.some((o) => o.days === d.deadlineDays)) setDeadlineDays(d.deadlineDays);
            } catch { /* ignore a corrupt draft */ }
        }).catch(() => {});
    }, [draftKey, duplicateId]);

    // "Post again": copy an earlier campaign. The brief is stored as
    // "<brief>\n\nTarget niche: X\n\nObjective: Y" (see handleLaunchCampaign) — split it back.
    useEffect(() => {
        if (!duplicateId || !token) return;
        getBrandRequirementById(token, duplicateId).then((res) => {
            const c = res.success ? res.data : null;
            if (!c) return;
            const parts = String(c.message || '').split(/\n\n/);
            const niche = parts.find((x) => x.startsWith('Target niche: '))?.slice('Target niche: '.length);
            const obj = parts.find((x) => x.startsWith('Objective: '))?.slice('Objective: '.length);
            setBrief(parts.filter((x) => !x.startsWith('Target niche: ') && !x.startsWith('Objective: ')).join('\n\n'));
            if (niche) setTargetNiche(niche);
            if (obj && (OBJECTIVES as readonly string[]).includes(obj)) setObjective(obj as typeof OBJECTIVES[number]);
            else if (obj) { setObjective('Other'); setOtherObjective(obj); }
            if (c.budget) setBudget(c.budget);
            if (c.category) setCategory(c.category);
            const count = CREATOR_COUNTS.find((l) => {
                const p = parseCreatorCount(l);
                return p.min === (c.creatorCountMin ?? undefined) && p.max === (c.creatorCountMax ?? undefined);
            });
            if (count) setNumCreators(count);
            if (c.deliverables) setDeliverables(String(c.deliverables).split(/\s*\+\s*/).filter(Boolean));
            if (typeof c.freelancersCanSee === 'boolean') setFreelancersCanSee(c.freelancersCanSee);
        }).catch(() => {});
    }, [duplicateId, token]);

    // Category options come from the same list profiles use, per audience.
    const [creatorCats, setCreatorCats] = useState<string[]>(FALLBACK_CREATOR_CATEGORIES);
    const [freelancerCats, setFreelancerCats] = useState<string[]>(CATEGORIES);
    useEffect(() => {
        const names = (res: any) => (res.success && Array.isArray(res.data) ? res.data.map((c: any) => c?.name).filter(Boolean) : []);
        getCategories({ role: 'CREATOR' }).then((r) => { const n = names(r); if (n.length) setCreatorCats(n); });
        getCategories({ role: 'FREELANCER' }).then((r) => { const n = names(r); if (n.length) setFreelancerCats(n); });
    }, []);
    // A freelancer-only category makes no sense once freelancers can't see the campaign.
    useEffect(() => {
        if (!freelancersCanSee && category && !creatorCats.includes(category) && freelancerCats.includes(category)) setCategory('');
    }, [freelancersCanSee, category, creatorCats, freelancerCats]);
    const categorySections: { title: string; items: string[] }[] = [
        { title: 'Creators', items: creatorCats },
        ...(freelancersCanSee ? [{ title: 'Freelancers', items: freelancerCats.filter((c) => !creatorCats.includes(c)) }] : []),
    ];

    // Modal pickers state
    const [activeModal, setActiveModal] = useState<'niche' | 'budget' | 'category' | 'creators' | null>(null);

    const handleLaunchCampaign = async () => {
        if (!requireProfile('launch a campaign')) return;
        if (!category) {
            Alert.alert('Category Required', 'Please select a category for your campaign.');
            return;
        }
        if (objective === 'Other' && !objectiveText) {
            Alert.alert('Objective Required', 'Tell creators what this campaign is for, or pick one of the objectives.');
            return;
        }
        if (!token || launching) return;
        const count = parseCreatorCount(numCreators);
        const details = [
            brief.trim(),
            targetNiche ? `Target niche: ${targetNiche}` : '',
            `Objective: ${objectiveText}`,
        ].filter(Boolean).join('\n\n');
        setLaunching(true);
        const imageUrls: string[] = [];
        const imageKeys: string[] = [];
        for (const uri of images) {
            const up = await uploadImage({ uri, name: 'campaign.jpg', type: 'image/jpeg' }, token!, 'posts');
            if (!up.success || !up.data?.url) {
                setLaunching(false);
                Alert.alert('Image upload failed', up.error || 'Please try again, or remove the image.');
                return;
            }
            imageUrls.push(up.data.url);
            if (up.data.key) imageKeys.push(up.data.key);
        }
        const res = await createBrandRequirement({
            ...(imageUrls.length ? { imageUrls, imageKeys } : {}),
            targetType: 'CREATORS',
            freelancersCanSee,
            autoInvite,
            applyBy: deadlineDays ? new Date(Date.now() + deadlineDays * 86400000).toISOString() : null,
            title: `${objectiveText} campaign${targetNiche ? ` · ${targetNiche}` : ''}`,
            category,
            budget,
            creatorCountMin: count.min,
            creatorCountMax: count.max,
            deliverables: deliverables.join(' + ') || undefined,
            visibility: freelancersCanSee ? 'CREATORS_AND_FREELANCERS' : 'CREATORS',
            message: details,
        }, token);
        setLaunching(false);
        if (!res.success) {
            Alert.alert('Could not launch campaign', res.error || 'Please try again.');
            return;
        }
        AsyncStorage.removeItem(draftKey).catch(() => {});
        Alert.alert(
            'Campaign Launched!',
            freelancersCanSee
                ? `Creators and freelancers can now see it. ${isAgency ? 'Shortlist from the responses in your Campaign tab and TeamC will connect you.' : 'Responses will appear in your Campaign tab.'}`
                : `Creators can now see it. ${isAgency ? 'Shortlist from the responses in your Campaign tab and TeamC will connect you.' : 'Responses will appear in your Campaign tab.'}`,
            [{ text: 'OK', onPress: () => router.replace('/brands/campaign' as any) }]
        );
    };

    const handleSaveDraft = async () => {
        try {
            await AsyncStorage.setItem(draftKey, JSON.stringify({
                brief, targetNiche, objective, otherObjective, budget, category, numCreators, autoInvite, deliverables, freelancersCanSee, deadlineDays,
            }));
        } catch {
            Alert.alert('Could not save draft', 'Please try again.');
            return;
        }
        Alert.alert(
            'Draft Saved',
            'Your campaign is saved on this phone. It will be filled in the next time you open Create Campaign.',
            [{ text: 'OK', onPress: () => router.back() }]
        );
    };

    return (
        <SafeAreaView className="flex-1 bg-[#060606]" style={{ flex: 1 }}>
            <StatusBar barStyle="light-content" backgroundColor="#060606" />

            {/* Header Bar */}
            <View className="flex-row items-center justify-between px-4 pt-3 pb-4 mt-2">
                <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => router.back()}
                    className="w-10 h-10 rounded-full bg-white/10 items-center justify-center"
                >
                    <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
                </TouchableOpacity>

                <Text className="text-white text-2xl font-medium tracking-tight text-center">
                    Create Campaign
                </Text>

                {/* Right spacer for symmetrical centering */}
                <View className="w-10" />
            </View>

            <KeyboardAvoid>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerClassName="px-4 pb-10 gap-5"
                keyboardShouldPersistTaps="handled"
            >
                {(approval === 'PENDING' || approval === 'REJECTED') && (
                    <View className="flex-row gap-3 rounded-2xl border p-3.5" style={{ borderColor: 'rgba(245,158,11,0.4)', backgroundColor: 'rgba(245,158,11,0.10)' }}>
                        <Ionicons name={approval === 'PENDING' ? 'time-outline' : 'alert-circle-outline'} size={20} color="#F59E0B" />
                        <Text className="flex-1 text-[13px] leading-5" style={{ color: '#FCD9A0' }}>
                            {approval === 'PENDING'
                                ? `Your ${isAgency ? 'agency' : 'brand'} is waiting for DigiTag approval. You can fill this in and Save as Draft now; Launch works once you're approved.`
                                : `Your ${isAgency ? 'agency' : 'brand'} profile wasn't approved, so campaigns can't go live yet. Update your profile or contact DigiTag support.`}
                        </Text>
                    </View>
                )}

                {/* 1. Campaign Brief (Optional) */}
                <View className="gap-2">
                    <Text className="text-[#D6D6D6] text-sm tracking-tight">Campaign Brief (Optional)</Text>
                    <View className="bg-white/10 border border-neutral-700/50 rounded-xl h-40 p-3.5">
                        <TextInput
                            multiline
                            numberOfLines={5}
                            value={brief}
                            onChangeText={setBrief}
                            placeholder={isAgency ? 'Describe the campaign, your client, or specific requirements...' : 'Describe your campaign goals, brand context, or specific requirements...'}
                            placeholderTextColor="#6E7180"
                            className="flex-1 text-white text-base leading-snug"
                            style={{ textAlignVertical: 'top' }}
                        />
                    </View>
                </View>

                {/* Campaign images (optional) */}
                <View className="gap-2">
                    <Text className="text-[#D6D6D6] text-sm tracking-tight">
                        Images <Text className="text-[#6E7180]">(Optional · up to {MAX_CAMPAIGN_IMAGES})</Text>
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                        {images.map((uri) => (
                            <View key={uri} style={{ width: 92, height: 92, borderRadius: 12, overflow: 'hidden', backgroundColor: '#1c1c1c' }}>
                                <Image source={{ uri }} style={{ width: '100%', height: '100%' }} />
                                <TouchableOpacity
                                    onPress={() => setImages((prev) => prev.filter((u) => u !== uri))}
                                    hitSlop={8}
                                    style={{ position: 'absolute', top: 5, right: 5, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center' }}
                                >
                                    <Ionicons name="close" size={14} color="#fff" />
                                </TouchableOpacity>
                            </View>
                        ))}
                        {images.length < MAX_CAMPAIGN_IMAGES && (
                            <TouchableOpacity
                                activeOpacity={0.8}
                                onPress={addImage}
                                style={{ width: 92, height: 92, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#404052', backgroundColor: 'rgba(255,255,255,0.04)', alignItems: 'center', justifyContent: 'center', gap: 4 }}
                            >
                                <Ionicons name="image-outline" size={24} color={A.accent} />
                                <Text style={{ color: '#A1A2A4', fontSize: 11 }}>Add image</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                    <Text className="text-[#6E7180] text-xs">Product shots or reference posts help creators pitch better.</Text>
                </View>

                {/* 2. Target Niche */}
                <View className="gap-2">
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => setActiveModal('niche')}
                        className="bg-white/10 border border-neutral-700/50 rounded-xl h-14 px-4 flex-row items-center justify-between"
                    >
                        <View className="flex-row items-center gap-3">
                            <Ionicons name="location-outline" size={22} color="#FFFFFF" />
                            <Text className={targetNiche ? 'text-white text-base' : 'text-white text-base'}>
                                {targetNiche || 'Target Niche'}
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
                    </TouchableOpacity>
                </View>

                {/* 3. Campaign Objective */}
                <View className="gap-2">
                    <Text className="text-white text-sm tracking-tight mb-1">Campaign Objective</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 4 }}>
                        {OBJECTIVES.map((item) => {
                            const isSelected = objective === item;
                            return (
                                <TouchableOpacity
                                    key={item}
                                    activeOpacity={0.85}
                                    onPress={() => setObjective(item)}
                                    className="rounded-xl overflow-hidden"
                                >
                                    {isSelected ? (
                                        <LinearGradient
                                            colors={A.chip}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 1, y: 1 }}
                                            style={{ height: 40, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}
                                        >
                                            <Text className="text-xs font-medium" style={{ color: A.ctaText }}>{item}</Text>
                                        </LinearGradient>
                                    ) : (
                                        <View className="px-4 rounded-xl bg-[#24242E] border border-[#404052] items-center justify-center" style={{ height: 40 }}>
                                            <Text className="text-white text-xs">{item}</Text>
                                        </View>
                                    )}
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                    {objective === 'Other' && (
                        <TextInput
                            value={otherObjective}
                            onChangeText={setOtherObjective}
                            placeholder="e.g. Store footfall, Event sign-ups"
                            placeholderTextColor="#6E7180"
                            maxLength={40}
                            autoFocus
                            className="bg-white/10 border border-neutral-700/50 rounded-xl h-12 px-4 text-white text-sm mt-1"
                        />
                    )}
                </View>

                {/* 4. Budget * */}
                <View className="gap-2">
                    <Text className="text-[#D6D6D6] text-sm tracking-tight">
                        Budget <Text className="text-[#E92E4A]">*</Text>
                    </Text>
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => setActiveModal('budget')}
                        className="bg-white/10 border border-neutral-700/50 rounded-xl h-14 px-4 flex-row items-center justify-between"
                    >
                        <Text className="text-white text-base">{budget || 'Select Budget Range'}</Text>
                        <Ionicons name="chevron-down" size={18} color="#6E7180" />
                    </TouchableOpacity>
                </View>

                {/* 5. Category * */}
                <View className="gap-2">
                    <Text className="text-[#D6D6D6] text-sm tracking-tight">
                        Category <Text className="text-[#E92E4A]">*</Text>
                    </Text>
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => setActiveModal('category')}
                        className="bg-white/10 border border-neutral-700/50 rounded-xl h-14 px-4 flex-row items-center justify-between"
                    >
                        <Text className={category ? 'text-white text-base' : 'text-[#6E7180] text-base'}>
                            {category || 'Select category'}
                        </Text>
                        <Ionicons name="chevron-down" size={18} color="#FFFFFF" />
                    </TouchableOpacity>
                </View>

                {/* 6. No. of Creators * */}
                <View className="gap-2">
                    <Text className="text-[#D6D6D6] text-sm tracking-tight">
                        No. of Creators <Text className="text-[#E92E4A]">*</Text>
                    </Text>
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => setActiveModal('creators')}
                        className="bg-white/10 border border-neutral-700/50 rounded-xl h-14 px-4 flex-row items-center justify-between"
                    >
                        <Text className="text-white text-base">{numCreators || 'Select Number of Creators'}</Text>
                        <Ionicons name="chevron-down" size={18} color="#6E7180" />
                    </TouchableOpacity>
                </View>

                {/* Applications close on */}
                <View className="gap-2">
                    <Text className="text-white text-sm tracking-tight mb-1">Applications close in</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 py-1">
                        {DEADLINE_OPTIONS.map((o) => {
                            const isSelected = deadlineDays === o.days;
                            return (
                                <TouchableOpacity key={o.days} activeOpacity={0.85} onPress={() => setDeadlineDays(o.days)} className="rounded-xl overflow-hidden">
                                    {isSelected ? (
                                        <LinearGradient
                                            colors={A.chip}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 1, y: 1 }}
                                            style={{ height: 40, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}
                                        >
                                            <Text className="text-xs font-medium" style={{ color: A.ctaText }}>{o.label}</Text>
                                        </LinearGradient>
                                    ) : (
                                        <View className="px-4 rounded-xl bg-[#24242E] border border-[#404052] items-center justify-center" style={{ height: 40 }}>
                                            <Text className="text-white text-xs">{o.label}</Text>
                                        </View>
                                    )}
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>
                    <Text className="text-[#8A8A99] text-xs">
                        {deadlineDays
                            ? `Closes ${new Date(Date.now() + deadlineDays * 86400000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}. Invited people get a reminder a day before.`
                            : 'Stays open until you close it or fill every slot.'}
                    </Text>
                </View>

                {/* 7. Auto-invite matching creators */}
                <View className="gap-2">
                    <Text className="text-white text-base tracking-tight mb-1">Auto-invite matching creators</Text>
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => setAutoInvite(!autoInvite)}
                        className="flex-row items-center gap-2.5 mt-1"
                    >
                        <View className={autoInvite ? 'w-5 h-5 rounded border items-center justify-center' : 'w-5 h-5 rounded border border-white/40 items-center justify-center bg-transparent'} style={autoInvite ? { backgroundColor: A.accent, borderColor: A.accent } : undefined}>
                            {autoInvite && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
                        </View>
                        <Text className="text-white text-base">{autoInvite ? 'On' : 'Off'}</Text>
                    </TouchableOpacity>
                    <Text className="text-[12px]" style={{ color: '#8A8A99' }}>
                        {autoInvite ? 'Creators whose category matches get an invite as soon as you launch.' : 'No invites are sent. People find the campaign in their feed.'}
                    </Text>
                </View>

                {/* 7b. Freelancer visibility */}
                <View className="gap-2">
                    <Text className="text-white text-base tracking-tight mb-1">Who can see this post</Text>
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => setFreelancersCanSee(!freelancersCanSee)}
                        className="flex-row items-center gap-2.5 mt-1"
                    >
                        <View className={freelancersCanSee ? 'w-5 h-5 rounded border items-center justify-center' : 'w-5 h-5 rounded border border-white/40 items-center justify-center bg-transparent'} style={freelancersCanSee ? { backgroundColor: A.accent, borderColor: A.accent } : undefined}>
                            {freelancersCanSee && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
                        </View>
                        <Text className="text-white text-base">Freelancers can also see this</Text>
                    </TouchableOpacity>
                    <Text className="text-[#6E7180] text-xs">Creators always see it.</Text>
                </View>

                {/* 8. Deliverables */}
                <View className="gap-2">
                    <Text className="text-white text-base tracking-tight mb-1">Deliverables</Text>
                    <DeliverablePicker value={deliverables} onChange={setDeliverables} accent={A.accent} />
                </View>

                {/* CTA Action Buttons */}
                <View className="mt-5 gap-4">
                    {/* Primary Button: Launch Campaign */}
                    <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={handleLaunchCampaign}
                        disabled={launching}
                        style={{ borderRadius: 999, overflow: 'hidden', boxShadow: `0px 8px 16px -6px ${A.glow}` }}
                    >
                        <LinearGradient
                            colors={A.cta}
                            start={{ x: 0.1, y: 0.5 }}
                            end={{ x: 0.9, y: 0.5 }}
                            style={{ height: 56, borderRadius: 999, alignItems: 'center', justifyContent: 'center' }}
                        >
                            {launching
                                ? <ActivityIndicator color={A.ctaText} />
                                : <Text className="text-lg font-semibold" style={{ color: A.ctaText }}>Launch Campaign</Text>}
                        </LinearGradient>
                    </TouchableOpacity>

                    {/* Secondary Button: Save as Draft */}
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={handleSaveDraft}
                        className="h-14 rounded-full border-[1.5px] items-center justify-center"
                        style={{ borderColor: A.accent }}
                    >
                        <Text className="text-lg font-medium" style={{ color: A.accent }}>Save as Draft</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
            </KeyboardAvoid>

            {/* Selector Modal for Dropdowns */}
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
                                        {activeModal === 'niche' && 'Select Target Niche'}
                                        {activeModal === 'budget' && 'Select Budget Range'}
                                        {activeModal === 'category' && 'Select Category'}
                                        {activeModal === 'creators' && 'Select Number of Creators'}
                                    </Text>
                                    <TouchableOpacity onPress={() => setActiveModal(null)}>
                                        <Ionicons name="close" size={22} color="#FFFFFF" />
                                    </TouchableOpacity>
                                </View>

                                <ScrollView className="max-h-[320px]">
                                    {activeModal === 'niche' &&
                                        NICHES.map((n) => (
                                            <TouchableOpacity
                                                key={n}
                                                className="py-3.5 px-3 flex-row items-center justify-between border-b border-white/5"
                                                onPress={() => {
                                                    setTargetNiche(n);
                                                    setActiveModal(null);
                                                }}
                                            >
                                                <Text className={targetNiche === n ? 'text-base font-medium' : 'text-[#B8B8C6] text-base'} style={targetNiche === n ? { color: A.accent } : undefined}>
                                                    {n}
                                                </Text>
                                                {targetNiche === n && <Ionicons name="checkmark" size={18} color={A.accent} />}
                                            </TouchableOpacity>
                                        ))}

                                    {activeModal === 'budget' &&
                                        BUDGET_RANGES.map((b) => (
                                            <TouchableOpacity
                                                key={b}
                                                className="py-3.5 px-3 flex-row items-center justify-between border-b border-white/5"
                                                onPress={() => {
                                                    setBudget(b);
                                                    setActiveModal(null);
                                                }}
                                            >
                                                <Text className={budget === b ? 'text-base font-medium' : 'text-[#B8B8C6] text-base'} style={budget === b ? { color: A.accent } : undefined}>
                                                    {b}
                                                </Text>
                                                {budget === b && <Ionicons name="checkmark" size={18} color={A.accent} />}
                                            </TouchableOpacity>
                                        ))}

                                    {activeModal === 'category' &&
                                        categorySections.map((sec) => [
                                            <Text key={`h-${sec.title}`} className="text-xs uppercase tracking-widest pt-4 pb-1 px-3" style={{ color: A.accent }}>
                                                {sec.title}
                                            </Text>,
                                            ...sec.items.map((c) => (
                                            <TouchableOpacity
                                                key={c}
                                                className="py-3.5 px-3 flex-row items-center justify-between border-b border-white/5"
                                                onPress={() => {
                                                    setCategory(c);
                                                    setActiveModal(null);
                                                }}
                                            >
                                                <Text className={category === c ? 'text-base font-medium' : 'text-[#B8B8C6] text-base'} style={category === c ? { color: A.accent } : undefined}>
                                                    {c}
                                                </Text>
                                                {category === c && <Ionicons name="checkmark" size={18} color={A.accent} />}
                                            </TouchableOpacity>
                                            )),
                                        ])}

                                    {activeModal === 'creators' &&
                                        CREATOR_COUNTS.map((cnt) => (
                                            <TouchableOpacity
                                                key={cnt}
                                                className="py-3.5 px-3 flex-row items-center justify-between border-b border-white/5"
                                                onPress={() => {
                                                    setNumCreators(cnt);
                                                    setActiveModal(null);
                                                }}
                                            >
                                                <Text className={numCreators === cnt ? 'text-base font-medium' : 'text-[#B8B8C6] text-base'} style={numCreators === cnt ? { color: A.accent } : undefined}>
                                                    {cnt}
                                                </Text>
                                                {numCreators === cnt && <Ionicons name="checkmark" size={18} color={A.accent} />}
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
