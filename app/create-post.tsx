import { Ionicons } from '@expo/vector-icons';
import KeyboardAvoid from '@/Components/ui/KeyboardAvoid';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { goHome } from '../services/homeNavigation';
 import {
    ActivityIndicator,
    Alert,
    Modal,
    Platform,
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import Animated, { useAnimatedKeyboard, useAnimatedStyle } from 'react-native-reanimated';
import { matchesPortfolioCategory } from '../constants/portfolioCategories';
import { useAuth } from '../context/AuthContext';
import { useProfileGate } from '../context/ProfileGateContext';
import { useLocationSuggestions } from '../hooks/useLocationSuggestions';
import { deleteDraft, getDraft, newDraftId, saveDraft as persistDraft } from '../services/drafts';
import { prepareImageForUpload } from '../services/imageResize';
import { createPost, getFullProfile, getPostById, updatePost } from '../services/userService';
import { useRoleTheme } from '../theme/useRoleTheme';

type CollabChoice = 'UNPAID' | 'PAID';

const CREATOR_CATEGORIES = [
  'Photography',
  'Editor',
  'Videography',
  'Growth Specialist',
  'Script Writers',
  'Styling & makeup',
  'Fashion Designers',
  'Property Rental',
  'Voice Over',
  'Models',
  'Social Media Manager',
];

const FREELANCER_CATEGORIES = [
  'Lifestyle & Living',
  'Tech',
  'Education',
  'Photography',
  'Food',
  'Health',
  'Automotive',
  'Comedy & Memes',
  'Entertainment',
  'Gaming & Anime',
  'Learning',
  'News/Media/Magazins',
  'Sports',
  'Travel',
  'Beauty',
  'Fitness',
  'Fashion',
  'Finance & Investments',
  'Arts',
  'Business & Startups',
  'Community Pages',
  'Family/Kids/Pets',
  'Home & Decor',
  'Law/Rights/Activism',
  'Pets & Animals',
  'Politics',
];

export default function CreatePost() {
  const router = useRouter();
  const { token, userRole } = useAuth();
  const { requireProfile, isProfileCompleted } = useProfileGate();
  const theme = useRoleTheme();
  // draftId → resume a saved draft; editPostId → edit an already-published post.
  const { draftId: paramDraftId, editPostId, category: paramCategory, prefill } = useLocalSearchParams<{ draftId?: string; editPostId?: string; category?: string; prefill?: string }>();
  const isEditMode = Boolean(editPostId);
  // Stable identity for this composing session's draft — either the one being
  // resumed, or a fresh id so autosave/manual-save keep updating one entry
  // instead of piling up duplicates.
  const draftIdRef = useRef<string>(paramDraftId || newDraftId());

  const isCreator = userRole === 'CREATOR';

  // Role-specific copy
  const collabPlaceholder = isCreator
    ? 'What do you want from freelancer?'
    : 'What do you want from creator?';

  const categoryOptions = isCreator ? CREATOR_CATEGORIES : FREELANCER_CATEGORIES;

  // windowSoftInputMode="adjustResize" doesn't actually resize this screen (translucent/
  // edge-to-edge status bar), so KeyboardAvoidingView does nothing on Android. Instead,
  // track the keyboard's real height on the UI thread and pad the bottom of the scroll
  // content by that amount, so the last fields/buttons can scroll up above the keyboard.
  const keyboard = useAnimatedKeyboard();
  const keyboardSpacerStyle = useAnimatedStyle(() => ({
    height: 40 + keyboard.height.value,
  }));

  const [body, setBody] = useState('');
  const [location, setLocation] = useState('');
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const { suggestions: locationSuggestions } = useLocationSuggestions(location);
  const locationInputRef = useRef<TextInput>(null);
  const [collab, setCollab] = useState<CollabChoice | null>(null);
  const [isCollabOpen, setIsCollabOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [ownerCategories, setOwnerCategories] = useState<string[]>([]);
  const [postImages, setPostImages] = useState<{ uri: string; name?: string; type?: string }[]>([]);
  const [budget, setBudget] = useState('');
  // null = user's choice not to boost — the post stays visible forever.
  const [visibilityHours, setVisibilityHours] = useState<number | null>(null);
  const [instantRequirement, setInstantRequirement] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  // Popup state
  const [popupVisible, setPopupVisible] = useState(false);
  const [popupType, setPopupType] = useState<'success' | 'error'>('success');
  const [popupMessage, setPopupMessage] = useState('');

  useEffect(() => {
    if (!isProfileCompleted) {
      requireProfile('create a post');
      router.back();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isProfileCompleted]);

  // Only a freelancer whose own profile profession is one of the portfolio-style
  // categories (Photography, Property Rental, etc.) gets the image-upload option.
  // The backend exposes the profile's category under a few different shapes
  // (a single `category` object, a `categoryNames` array, slugs, ...) — collect
  // every string we can find and match against any of them.
  useEffect(() => {
    if (isCreator || !token) return;
    getFullProfile(token).then(res => {
      const p = res.success ? res.data?.profile : null;
      if (!p) return;
      const found: string[] = [
        ...(Array.isArray(p.categoryNames) ? p.categoryNames : []),
        ...(Array.isArray(p.categorySlugs) ? p.categorySlugs : []),
        ...(Array.isArray(p.categories) ? p.categories : []),
        p.category?.name,
        p.category?.slug,
        typeof p.category === 'string' ? p.category : null,
      ].filter((v): v is string => typeof v === 'string' && v.length > 0);
      setOwnerCategories(found);
    });
  }, [isCreator, token]);

  const canUploadImage = !isCreator && matchesPortfolioCategory(ownerCategories);

  // Opened from a home "Create Post" chip (Video edit / Thumbnail / Script): start with that
  // category picked (when it's one of this role's options) and a starter line in the body.
  useEffect(() => {
    if (paramDraftId || editPostId) return;
    if (paramCategory && categoryOptions.includes(paramCategory)) setSelectedCategory(paramCategory);
    if (prefill) setBody(prefill);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramCategory, prefill]);

  // Resume a saved draft (opened from My Posts > Drafts).
  useEffect(() => {
    if (!paramDraftId) return;
    getDraft(paramDraftId).then(draft => {
      if (!draft) return;
      // Legacy drafts saved before the Title field was removed may still
      // carry a title — fold it into the body so that text isn't lost.
      setBody(draft.title ? [draft.title, draft.body].filter(Boolean).join('\n\n') : draft.body);
      setLocation(draft.location);
      if (draft.collab) setCollab(draft.collab);
      if (draft.category) setSelectedCategory(draft.category);
      if (draft.budget) setBudget(draft.budget);
    });
  }, [paramDraftId]);

  // Edit mode: prefill from the live post.
  useEffect(() => {
    if (!editPostId) return;
    getPostById(String(editPostId), token).then(res => {
      if (!res.success || !res.data) return;
      const post = res.data;
      setBody(String(post.description || ''));
      setLocation(post.location || '');
      setCollab(post.collaborationType === 'PAID' ? 'PAID' : 'UNPAID');
      if (post.category) setSelectedCategory(post.category);
      if (post.budget) setBudget(post.budget);
    });
  }, [editPostId, token]);

  const buildDraft = () => ({
    id: draftIdRef.current,
    title: '', body, location, collab,
    category: selectedCategory,
    budget,
    savedAt: new Date().toISOString(),
  });

  const saveDraft = async () => {
    if (!body.trim()) {
      Alert.alert('Nothing to save', 'Add some content before saving a draft.');
      return;
    }
    await persistDraft(buildDraft());
    Alert.alert('Draft Saved', 'Find it any time in My Posts > Drafts.');
  };

  // Silent debounced autosave — if the OS kills the app while the user is away
  // (e.g. switched apps to grab a reference photo), the manual "Save Draft"
  // button alone wouldn't have caught it, so persist on every change too.
  // Not in edit mode: silently turning edits of a live post into a draft copy
  // would be confusing.
  useEffect(() => {
    if (isEditMode) return;
    if (!body.trim()) return;
    const t = setTimeout(() => {
      persistDraft(buildDraft()).catch(() => {});
    }, 500);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [body, location, collab, selectedCategory, budget, isEditMode]);

  const MAX_POST_IMAGES = 3;

  const pickPostImage = async () => {
    Alert.alert(
      'Add Photo',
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
              const result = await ImagePicker.launchCameraAsync({ quality: 0.8 });
              if (!result.canceled && result.assets?.[0]) {
                const asset = result.assets[0];
                const uri = await prepareImageForUpload(asset.uri, asset.width, asset.height);
                setPostImages(prev => prev.length >= MAX_POST_IMAGES ? prev : [...prev, { uri, name: 'post.jpg', type: 'image/jpeg' }]);
              }
            } catch (e) {
              console.error('[pickPostImage] Camera error:', e);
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
              const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
              if (!result.canceled && result.assets?.[0]) {
                const asset = result.assets[0];
                const uri = await prepareImageForUpload(asset.uri, asset.width, asset.height);
                setPostImages(prev => prev.length >= MAX_POST_IMAGES ? prev : [...prev, { uri, name: 'post.jpg', type: 'image/jpeg' }]);
              }
            } catch (e) {
              console.error('[pickPostImage] Gallery error:', e);
              Alert.alert('Gallery Error', 'Could not open the gallery. Please try again.');
            }
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const collabLabel = collab === 'PAID' ? 'Paid Collab' : collab === 'UNPAID' ? 'Free Collab' : collabPlaceholder;

  // Required to post: post requirement, category, collab type — and budget,
  // but only for paid collabs, since the budget field isn't even shown for
  // free ones.
  const requiredFilled = Boolean(
    body.trim() && selectedCategory && collab && (collab !== 'PAID' || budget.trim())
  );
  const categoryLabel = selectedCategory ?? 'Select Category';

  const handlePost = async () => {
    if (!requireProfile('create a post')) return;
    if (!token) { Alert.alert('Sign In Required', 'Please sign in to post.'); return; }

    const description = body.trim();
    if (!description) { Alert.alert('Missing Content', 'Add your post requirement before posting.'); return; }

    setSubmitting(true);
    try {
      const payload = {
        description,
        location: location.trim() || undefined,
        collaborationType: collab ?? 'UNPAID',
        category: selectedCategory || undefined,
        budget: budget.trim() || undefined,
        // Editing never touches boost/expiry — only send it on create.
        ...(isEditMode ? {} : { boostHours: (visibilityHours ?? undefined) as 4 | 12 | 24 | 48 | undefined }),
      };
      // Editing a post's photo set isn't supported yet — updatePost stays
      // single-image; create sends every staged image (up to 3).
      const res = isEditMode
        ? await updatePost(String(editPostId), payload, token)
        : await createPost(payload, token, postImages.length ? postImages : undefined);
      if (res.success) {
        await deleteDraft(draftIdRef.current).catch(() => {});
        setPopupType('success');
        setPopupMessage(isEditMode ? 'Your post has been updated.' : 'Your post is now live.');
        setPopupVisible(true);
      } else {
        setPopupType('error');
        setPopupMessage(res.error || 'Something went wrong.');
        setPopupVisible(true);
      }
    } catch (e: any) {
      setPopupType('error');
      setPopupMessage(e.message || 'Could not reach the server.');
      setPopupVisible(true);
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimeEndsAt = (hours: number) => {
    const end = new Date(Date.now() + hours * 60 * 60 * 1000);
    return end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          {/* <Ionicons name="chevron-back" size={20} color="#fff" /> */}
          <Image source={require('../assets/backicon.png')} style={styles.backBtn} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isEditMode ? 'Edit post' : 'Create a post'}
        </Text>
      </View>

      <KeyboardAvoid>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Role label ── */}
        <View style={[styles.roleBadge, { backgroundColor: theme.soft, borderColor: theme.border }]}>
          <Ionicons name={isCreator ? 'person-outline' : 'briefcase-outline'} size={14} color={theme.primary} />
          <Text style={[styles.roleText, { color: theme.primary }]}>
            {isCreator ? 'Posting as Creator' : 'Posting as Freelancer'}
          </Text>
        </View>

        {/* ── Text Input Card ── */}
        <Text style={styles.sectionTitle}>{isCreator ? 'Your post' : 'What do you offer?'}</Text>
        <View style={styles.inputCard}>
          <TextInput
            style={styles.bodyInput}
            placeholder={isCreator ? 'Share your work, an update or what you are looking for' : 'Your skills, past work and when you are available'}
            placeholderTextColor="#6E7180"
            value={body}
            onChangeText={setBody}
            multiline
            textAlignVertical="top"
            maxLength={1800}
          />
        </View>

        {/* ── Location ── */}
        <TouchableOpacity
          activeOpacity={1}
          style={[styles.listBtn, isLocationOpen && { borderColor: theme.primary }]}
          onPress={() => locationInputRef.current?.focus()}
        >
          <View style={styles.listBtnLeft}>
            {/* <Ionicons name="location-outline" size={20} color="#fff" /> */}
            <Image
              source={require('../assets/location.png')}
              style={{ width: 20, height: 20 }}
            />
            <TextInput
              ref={locationInputRef}
              style={[styles.listBtnText, { marginLeft: 12, flex: 1, padding: 0 }]}
              placeholder="Add Location"
              placeholderTextColor="#8A8A99"
              value={location}
              onChangeText={(v) => { setLocation(v); setIsLocationOpen(true); }}
              onFocus={() => setIsLocationOpen(true)}
              maxLength={120}
            />
          </View>
        </TouchableOpacity>
        {isLocationOpen && locationSuggestions.length > 0 && (
          <LinearGradient colors={['rgba(30,30,36,0.98)', theme.softStrong]} style={styles.dropdownOptions}>
            {locationSuggestions.map((s) => (
              <TouchableOpacity
                key={s.id}
                style={styles.optionItem}
                onPress={() => { setLocation(s.label); setIsLocationOpen(false); }}
              >
                <Ionicons name="location-outline" size={16} color={theme.primary} />
                <Text style={styles.optionText} numberOfLines={1}>{s.label}</Text>
              </TouchableOpacity>
            ))}
          </LinearGradient>
        )}

        {/* ── Collab Type ── */}
        <View style={styles.dropdownContainer}>
          <TouchableOpacity
            style={[styles.listBtn, isCollabOpen && { borderColor: theme.primary }]}
            onPress={() => setIsCollabOpen(v => !v)}
          >
            <View style={styles.listBtnLeft}>
              {/* <Ionicons name="people-outline" size={20} color="#fff" /> */}
              <Text style={[styles.listBtnText, { marginLeft: 12 }]}>{collabLabel}</Text>
            </View>
            <Ionicons name={isCollabOpen ? 'chevron-up' : 'chevron-forward'} size={20} color="#fff" />
          </TouchableOpacity>
          {isCollabOpen && (
            <LinearGradient colors={['rgba(30,30,36,0.98)', theme.softStrong]} style={styles.dropdownOptions}>
              {[
                { value: 'PAID' as CollabChoice, label: 'Paid Collab', icon: 'cash-outline' },
                { value: 'UNPAID' as CollabChoice, label: 'Free Collab', icon: 'gift-outline' },
              ].map(opt => (
                <TouchableOpacity key={opt.value} style={styles.optionItem} onPress={() => { setCollab(opt.value); if (opt.value === 'UNPAID') setBudget(''); setIsCollabOpen(false); }}>
                  <Ionicons name={opt.icon as any} size={16} color={theme.primary} />
                  <Text style={styles.optionText}>{opt.label}</Text>
                </TouchableOpacity>
              ))}
            </LinearGradient>
          )}
        </View>

        {/* ── Category (opposite role) ── */}
        <Text style={styles.sectionTitle}>Category</Text>
        <View style={styles.dropdownContainer}>
          <TouchableOpacity
            style={[styles.listBtn, isCategoryOpen && { borderColor: theme.primary }]}
            onPress={() => setIsCategoryOpen(v => !v)}
          >
            <View style={styles.listBtnLeft}>
              {/* <Ionicons name="pricetag-outline" size={20} color="#fff" /> */}
              <Text style={[styles.listBtnText, { marginLeft: 12, color: selectedCategory ? '#fff' : '#A1A1A1' }]}>
                {categoryLabel}
              </Text>
            </View>
            <Ionicons name={isCategoryOpen ? 'chevron-up' : 'chevron-forward'} size={20} color="#fff" />
          </TouchableOpacity>
          {isCategoryOpen && (
            <LinearGradient colors={['rgba(30,30,36,0.98)', theme.softStrong]} style={styles.dropdownOptions}>
              {categoryOptions.map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.optionItem, selectedCategory === cat && { backgroundColor: theme.soft }]}
                  onPress={() => { setSelectedCategory(cat); setIsCategoryOpen(false); }}
                >
                  {selectedCategory === cat && <Ionicons name="checkmark" size={14} color={theme.primary} />}
                  <Text style={[styles.optionText, selectedCategory === cat && { color: theme.primary }]}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </LinearGradient>
          )}
        </View>

        {/* ── Upload Photos (Freelancer, portfolio-style categories only) ── */}
        {canUploadImage && (
          <>
            <Text style={styles.sectionTitle}>Upload Photos</Text>
            {postImages.length === 0 ? (
              <TouchableOpacity style={styles.imageUploadBox} onPress={pickPostImage} activeOpacity={0.85}>
                <View style={styles.imageUploadPlaceholder}>
                  <LinearGradient
                    colors={['#C9A6FF', '#F29BD8']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.imageUploadIcon}
                  >
                    <Ionicons name="image" size={22} color="#fff" />
                  </LinearGradient>
                  <Text style={styles.imageUploadText}>Upload Your work Images</Text>
                </View>
              </TouchableOpacity>
            ) : (
              <View style={styles.imageThumbRow}>
                {postImages.map((img, i) => (
                  <View key={img.uri} style={styles.imageThumbWrap}>
                    <Image source={{ uri: img.uri }} style={styles.imageThumb} />
                    <TouchableOpacity
                      style={styles.imageRemoveBtn}
                      onPress={() => setPostImages(prev => prev.filter((_, idx) => idx !== i))}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons name="close" size={14} color="#fff" />
                    </TouchableOpacity>
                  </View>
                ))}
                {postImages.length < 3 && (
                  <TouchableOpacity style={styles.imageThumbAdd} onPress={pickPostImage} activeOpacity={0.85}>
                    <Ionicons name="add" size={26} color={theme.primary} />
                  </TouchableOpacity>
                )}
              </View>
            )}
          </>
        )}

        {/* ── Budget (Paid Collab only) ── */}
        {collab === 'PAID' && (
          <>
            <Text style={styles.sectionTitle}>Budget</Text>
            <View style={styles.budgetInputContainer}>
              <TextInput
                style={styles.budgetInput}
                placeholder="₹1000-5000"
                placeholderTextColor="#555"
                value={budget}
                onChangeText={setBudget}
                // Was "numeric" — iOS's number-pad keyboard (UIKeyboardTypeNumberPad)
                // has no hyphen key at all, so a range like "4000-5000" was
                // physically impossible to type on iOS. Android's on-screen
                // numeric keyboard is more permissive depending on the device's
                // IME, which is why this only ever showed up on iOS. This field
                // needs a hyphen by design (it's a range), so the plain keyboard
                // is the correct choice here regardless of platform.
                keyboardType="default"
              />
            </View>
          </>
        )}

        {/* ── Boost Duration (Creator only, create mode only — editing never
             touches the original boost window) ── */}
        {isCreator && !isEditMode && (
        <View style={styles.boostCard}>
          {/* Background Blobs (Clipped to card shape) */}
          <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', borderRadius: 24 }]}>
            <View style={styles.blob1} />
            <View style={styles.blob2} />
          </View>
          
          <View style={styles.boostHeader}>
            <View style={styles.boostIconContainer}>
              {/* <Ionicons name="flash" size={18} color="#9632FF" /> */}
              <Image 
                source={require('../assets/spark.gif')} 
                style={{ width: 34, height: 34 }} 
              />
            </View>
            <View>
              <Text style={styles.boostTitle}>Post Visibility</Text>
              <Text style={styles.boostSubtitle}>How long should your post stay live?</Text>
            </View>
          </View>

          <View style={styles.durationRow}>
            {[
              { h: 4, label: '4 hr', sub: 'Quick boost', icon: '🚀' },
              { h: 12, label: '12 hr', sub: 'Half day', icon: '☀️' },
              { h: 24, label: '24 hr', sub: 'Full day', icon: '🌕' },
              { h: 48, label: '48 hr', sub: 'Extended reach', icon: '🔥' },
            ].map(item => {
              const active = visibilityHours === item.h;
              return (
                <TouchableOpacity
                  key={item.h}
                  onPress={() => setVisibilityHours(active ? null : item.h)}
                  style={[styles.durationPill, active && styles.activeDurationPill]}
                >
                  {active ? (
                    <LinearGradient
                      colors={['#CC00FF', '#7000FF']}
                      style={[StyleSheet.absoluteFill, { borderRadius: 16 }]}
                    />
                  ) : null}
                  <Text style={styles.durationIcon}>{item.icon}</Text>
                  <Text style={[styles.durationText, active && styles.activeDurationText]} numberOfLines={1}>{item.label}</Text>
                  <Text style={[styles.durationSub, active && styles.activeDurationSub]} numberOfLines={1} adjustsFontSizeToFit>{item.sub}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {visibilityHours === null ? (
            <View style={styles.boostFooter}>
              <Text style={styles.footerLabel}>No duration selected — this post will stay visible forever until you delete it.</Text>
            </View>
          ) : (
            <>
              <View style={styles.sliderContainer}>
                <View style={styles.sliderLine}>
                  <LinearGradient
                    colors={['#CC00FF', '#7000FF']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.sliderFill, { width: `${(visibilityHours / 48) * 100}%` }]}
                  />
                  <View style={[styles.sliderThumb, { left: `${(visibilityHours / 48) * 100}%` }]} />
                </View>
              </View>

              <View style={styles.boostFooter}>
                <View>
                  <Text style={styles.footerLabel}>Active for</Text>
                  <Text style={styles.footerValue}>{visibilityHours} hours</Text>
                </View>
                <View style={styles.endsAtPill}>
                  <Text style={styles.endsAtLabel}>Ends at</Text>
                  <Text style={styles.endsAtValue}>{formatTimeEndsAt(visibilityHours)}</Text>
                </View>
              </View>
            </>
          )}

          {/* ── Instant Requirement Checkbox (Commented out as requested) ── */}
          {/* <TouchableOpacity 
            style={styles.requirementContainer} 
            onPress={() => setInstantRequirement(!instantRequirement)}
            activeOpacity={0.7}
          >
            <View style={[styles.checkbox, instantRequirement && styles.checkboxActive]}>
              {instantRequirement && <Ionicons name="checkmark" size={16} color="#000" />}
            </View>
            <Text style={styles.requirementText}>Instant Requirement</Text>
          </TouchableOpacity> */}
        </View>
        )}

        {/* ── Post + Draft buttons (inside scroll so nothing is hidden) ── */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.postBtn, { backgroundColor: theme.primary }, (submitting || !requiredFilled) && styles.postBtnDisabled]}
            onPress={handlePost}
            disabled={submitting || !requiredFilled}
          >
            {submitting
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.postBtnText}>{isEditMode ? 'Update Post' : 'Post'}</Text>
            }
          </TouchableOpacity>
          {!isEditMode && (
            <TouchableOpacity
              style={[styles.draftBtn, { borderColor: theme.primary }]}
              onPress={saveDraft}
              disabled={submitting}
            >
              <Text style={[styles.draftBtnText, { color: theme.primary }]}>Save as Draft</Text>
            </TouchableOpacity>
          )}
        </View>

        <Animated.View style={keyboardSpacerStyle} />
      </ScrollView>
      </KeyboardAvoid>

      {/* ── Custom Success/Error Popup ── */}
      <Modal
        visible={popupVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPopupVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIconCircle}>
              {popupType === 'success' ? (
                <>
                   
                  <Image 
                    source={require('../assets/images/success.gif')} 
                    style={{ width: 60, height: 60 }} 
                  />
                </>
              ) : (
                <Ionicons name="alert-circle" size={44} color="#FF4D4D" />
              )}
            </View>
            
            <Text style={styles.modalTitle}>
              {popupType === 'success' ? (isEditMode ? 'Post Updated!' : 'Posted!') : 'Failed'}
            </Text>
            
            <Text style={styles.modalMessage}>{popupMessage}</Text>
            
            <TouchableOpacity 
              style={styles.modalButton}
              onPress={() => {
                setPopupVisible(false);
                if (popupType === 'success') {
                  // After editing, land back where the user came from (My Posts)
                  // so they see the updated card; after creating, go home.
                  if (isEditMode && router.canGoBack()) router.back();
                  else goHome(router);
                }
              }}
            >
              <LinearGradient
                colors={popupType === 'success' ? [theme.primary, theme.primary + 'CC'] : ['#FF4D4D', '#FF8080']}
                style={styles.modalButtonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Text style={styles.modalButtonText}>OK</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#060606' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    // SafeAreaView (react-native) already reserves the iOS status-bar/notch
    // inset, so stacking the old flat 60 on top of it left a large gap on
    // iOS. Android's SafeAreaView is a no-op, so it still needs the full
    // manual value to clear the status bar.
    paddingTop: Platform.OS === 'ios' ? 20 : 60,
    paddingBottom: 16,
    gap: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
   
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: '600' },

  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20 },

  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 16,
  },
  roleText: { fontSize: 12, fontFamily: 'Poppins_500Medium' },

  inputCard: {
    backgroundColor: '#1E1E24',
    borderRadius: 16,
    padding: 20,
    minHeight: 180,
    marginBottom: 10,
  },
  bodyInput: {  color: '#E0E0E0', fontSize: 12, minHeight: 140, fontFamily: 'Poppins_400Regular' },
  listBtn: {
    backgroundColor: '#1E1E24',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  listBtnLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  listBtnText: { color: '#fff', fontSize: Platform.OS === 'android' ? 12 : 14, fontFamily: 'Poppins_400Regular', flexShrink: 1 },

  inlineInput: {
    backgroundColor: '#1E1E24',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: '#fff',
    fontSize: 14,
    marginBottom: 12,
    marginTop: -4,
    borderWidth: 1,
  },

  dropdownContainer: { marginBottom: 4 },
  dropdownOptions: {
    borderRadius: 14,
    marginTop: -4,
    marginBottom: 12,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  optionText: { color: '#fff', fontSize: 14, fontFamily: 'Poppins_400Regular' },

  sectionTitle: {
    color: '#fff',
    fontSize: 13,
    fontFamily: 'Poppins_400Regular',
    marginTop: 8,
    marginBottom: 5,
    opacity: 0.8,
  },

  budgetInputContainer: {
    backgroundColor: '#1E1E24',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 4,
    marginBottom: 16,
  },
  budgetInput: { color: '#fff', fontSize: 14, fontFamily: 'Poppins_400Regular', paddingVertical: 10 },

  imageUploadBox: {
    backgroundColor: '#1E1E24',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    height: 150,
    marginBottom: 16,
    overflow: 'hidden',
  },
  imageUploadPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  imageUploadIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageUploadText: { color: '#C8C8CE', fontSize: 14, fontFamily: 'Poppins_400Regular' },
  imageThumbRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  imageThumbWrap: {
    width: 96,
    height: 96,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#1E1E24',
  },
  imageThumb: { width: '100%', height: '100%' },
  imageThumbAdd: {
    width: 96,
    height: 96,
    borderRadius: 14,
    backgroundColor: '#1E1E24',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageRemoveBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  boostCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(150, 50, 255, 0.2)', // Subtle purple border
    padding: 15,
    marginVertical: 16,
    marginBottom: 24,
    backgroundColor: '#14141a', // Slightly darker background
  },
  blob1: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(100, 50, 255, 0.08)', // More subtle purple/blue
  },
  blob2: {
    position: 'absolute',
    bottom: -30,
    left: -30,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 50, 255, 0.05)', // Very subtle magenta
  },
  boostHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  boostIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#27272a',
  },
  boostTitle: {
    color: '#fff',
    fontSize: 18,
    fontFamily: 'Poppins_700Bold',
  },
  boostSubtitle: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'Poppins_400Regular',
    
  },

  durationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap:4,
    marginBottom: 24,
  },
  durationPill: {
    flex: 1,
    height: 72,
    backgroundColor: '#24242e',
    borderWidth: 1,
    borderColor: '#404052',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    overflow: 'hidden',
  },
  activeDurationPill: {
    borderColor: 'transparent',
    // box-shadow: 0 4px 16px 0 rgba(142, 68, 255, 0.60);
    shadowColor: '#8E44FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 8, // For Android
  },
  durationIcon: {
    fontSize: 16,
  
    textAlign: 'center',
  },
  durationText: {
    color: '#fffefeff',
    fontSize: 12,
    fontFamily: 'Poppins_700Bold',
    textAlign: 'center',
    width: '100%',
  },
  durationSub: {
    color: '#808099',
    fontSize: 7,
    fontFamily: 'Poppins_400Regular', 
    textAlign: 'center',
    width: '100%',
  },
  activeDurationText: {
    color: '#fff',
    fontSize: 13,
    fontFamily: 'Poppins_700Bold',
    
  },
  activeDurationSub: {
    color: 'rgba(255,255,255,0.8)',
  },

  sliderContainer: {
    marginVertical: 12,
    marginBottom: 20,
  },
  sliderLine: {
    height: 6,
    backgroundColor: '#1A1A24',
    borderRadius: 3,
    position: 'relative',
    justifyContent: 'center',
  },
  sliderFill: {
    height: '100%',
    borderRadius: 3,
  },
  sliderThumb: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#fff',
    borderWidth: 0,
    shadowColor: '#fff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 10,
    transform: [{ translateX: -10 }],
  },

  boostFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
     
    marginBottom: 20,
  },
  footerLabel: {
    color: '#808099',
    fontSize: 10,
    fontFamily: 'Poppins_400Regular',
    marginBottom: 4,
  },
  footerValue: {
    color: '#fff',
    fontSize: 20, // Decreased from 28 
    fontFamily: 'Poppins_700Bold',
  },
  endsAtPill: {
    backgroundColor: '#292933',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    
    borderWidth: 1,
    borderColor: '#4d4d61',
  },
  endsAtLabel: {
    color: '#808099',
    fontSize: 10,
    fontFamily: 'Poppins_400Regular',
    
  },
  endsAtValue: {
    color: '#fff',
    fontSize: 14,

    fontFamily: 'Poppins_600SemiBold',
  },

  requirementContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#444',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  checkboxActive: {
    backgroundColor: '#fff',
    borderColor: '#fff',
  },
  requirementText: {
    color: '#E0E0E0',
    fontSize: 17,
    fontFamily: 'Poppins_500Medium',
  },

  actionButtons: { gap: 12, marginTop: 8 },
  postBtn: { borderRadius: 30, alignItems: 'center', justifyContent: 'center', paddingVertical: 17 },
  postBtnDisabled: { opacity: 0.6 },
  postBtnText: { color: '#fff', fontSize: 16, fontFamily: 'Poppins_500Medium' },
  draftBtn: {
    borderRadius: 30, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center', paddingVertical: 17,
  },
  draftBtnText: { fontSize: 16, fontFamily: 'Poppins_500Medium' },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#1C1C24',
    borderRadius: 32,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 30,
    alignItems: 'center',
  },
  modalIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#272730',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    color: '#fff',
    fontSize: 24,
    fontFamily: 'Poppins_700Bold',
    textAlign: 'center',
    marginBottom: 12,
  },
  modalMessage: {
    color: '#A0A0AB',
    fontSize: 15,
    fontFamily: 'Poppins_400Regular',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  modalButton: {
    width: '100%',
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
  },
  modalButtonGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'Poppins_600SemiBold',
  },
});
