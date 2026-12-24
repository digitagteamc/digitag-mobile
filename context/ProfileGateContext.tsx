import { useRouter } from 'expo-router';
import React, { createContext, useCallback, useContext, useState } from 'react';
import CompleteProfileModal from '../Components/ui/CompleteProfileModal';
import { completeProfilePath } from '../Components/ui/ProfileTypeDropdown';
import ConfirmActionModal from '../Components/ui/ConfirmActionModal';
import { useAuth } from './AuthContext';

interface ProfileGateCtx {
    requireProfile: (action: string) => boolean;
    /**
     * Same check for only looking at something (a post, a profile). New users pass: they can browse
     * everything and are asked for a role only when they act (collab, follow, message, save, post…).
     * Everyone else gets requireProfile's answer.
     */
    requireProfileToView: (action: string) => boolean;
    /** Opens the Complete Profile form (the profile type is picked there, in its dropdown). */
    openCompleteProfile: () => Promise<void>;
    isProfileCompleted: boolean;
    /**
     * Signed in by OTP but no completed profile in any role yet (a new user). Their actions ask
     * them to choose a role first: pop-up → Role Selection → that role's Complete Profile.
     */
    isNewUser: boolean;
}

const ProfileGateContext = createContext<ProfileGateCtx>({
    requireProfile: () => true,
    requireProfileToView: () => true,
    openCompleteProfile: async () => {},
    isProfileCompleted: false,
    isNewUser: false,
});

export function ProfileGateProvider({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const { isProfileCompleted, userRole, token, isGuest, needsRoleSelection, profiles } = useAuth();
    // Existing users have finished a profile in at least one role; they keep the old flow.
    const hasAnyProfile = Boolean(isProfileCompleted || profiles?.CREATOR || profiles?.FREELANCER || profiles?.BRAND || profiles?.AGENCY);
    const isNewUser = Boolean(token) && !isGuest && (needsRoleSelection || !hasAnyProfile);

    const [modalVisible, setModalVisible] = useState(false);
    const [pendingAction, setPendingAction] = useState('');
    const [guestGateVisible, setGuestGateVisible] = useState(false);
    const [pendingGuestAction, setPendingGuestAction] = useState('');
    const [roleGateVisible, setRoleGateVisible] = useState(false);
    const [pendingRoleAction, setPendingRoleAction] = useState('');

    const requireProfile = useCallback((action: string): boolean => {
        if (isGuest || !token) {
            setPendingGuestAction(action);
            setGuestGateVisible(true);
            return false;
        }
        if (isProfileCompleted) return true;

        // New user: "choose your role" pop-up → Role Selection → that role's Complete Profile.
        // Existing users keep the Complete Profile pop-up.
        if (isNewUser) {
            setPendingRoleAction(action);
            setRoleGateVisible(true);
            return false;
        }

        setPendingAction(action);
        setModalVisible(true);
        return false;
    }, [isGuest, token, isProfileCompleted, isNewUser]);

    const requireProfileToView = useCallback(
        (action: string): boolean => isNewUser || requireProfile(action),
        [isNewUser, requireProfile],
    );

    const handleGuestGateConfirm = useCallback(() => {
        setGuestGateVisible(false);
        router.push('/role-selection');
    }, [router]);

    const handleGuestGateDismiss = useCallback(() => {
        setGuestGateVisible(false);
    }, []);

    const handleRoleGateConfirm = useCallback(() => {
        setRoleGateVisible(false);
        setTimeout(() => router.push('/role-selection'), 250);
    }, [router]);

    const handleRoleGateDismiss = useCallback(() => {
        setRoleGateVisible(false);
    }, []);

    // Existing users: straight to the form (the profile type is chosen in its own dropdown).
    // A new user picks a role on Role Selection first, which then opens that role's form.
    const openCompleteProfile = useCallback(async () => {
        if (isNewUser) {
            router.push('/role-selection');
            return;
        }
        router.push(completeProfilePath(userRole?.toUpperCase()) as any);
    }, [userRole, isNewUser, router]);

    const handleComplete = useCallback(() => {
        setModalVisible(false);
        setTimeout(() => { openCompleteProfile(); }, 250);
    }, [openCompleteProfile]);

    const handleDismiss = useCallback(() => {
        setModalVisible(false);
    }, []);

    return (
        <ProfileGateContext.Provider value={{ requireProfile, requireProfileToView, openCompleteProfile, isProfileCompleted: !!isProfileCompleted, isNewUser }}>
            {children}
            <CompleteProfileModal
                visible={modalVisible}
                role={userRole || 'CREATOR'}
                action={pendingAction}
                onComplete={handleComplete}
                onDismiss={handleDismiss}
            />
            <ConfirmActionModal
                visible={guestGateVisible}
                title="Login or sign up to continue"
                message={pendingGuestAction
                    ? `Create an account or log in to ${pendingGuestAction}.`
                    : 'Create an account or log in to continue.'}
                confirmLabel="Login / Sign Up"
                confirmColor="#ED2A91"
                onConfirm={handleGuestGateConfirm}
                onDismiss={handleGuestGateDismiss}
            />
            <ConfirmActionModal
                visible={roleGateVisible}
                title="Choose your role"
                message={pendingRoleAction && pendingRoleAction !== 'continue'
                    ? `You have to choose a role to ${pendingRoleAction}. Pick Creator, Freelancer or Brand, then complete your profile.`
                    : 'You have to choose a role to continue. Pick Creator, Freelancer or Brand, then complete your profile.'}
                confirmLabel="Choose role"
                confirmColor="#ED2A91"
                onConfirm={handleRoleGateConfirm}
                onDismiss={handleRoleGateDismiss}
            />
        </ProfileGateContext.Provider>
    );
}

export function useProfileGate() {
    return useContext(ProfileGateContext);
}
