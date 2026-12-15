import { useRouter } from 'expo-router';
import React, { createContext, useCallback, useContext, useState } from 'react';
import { Alert } from 'react-native';
import CompleteProfileModal from '../Components/ui/CompleteProfileModal';
import { completeProfilePath } from '../Components/ui/ProfileTypeDropdown';
import ConfirmActionModal from '../Components/ui/ConfirmActionModal';
import { useAuth } from './AuthContext';

interface ProfileGateCtx {
    requireProfile: (action: string) => boolean;
    /** Opens the Complete Profile form (the profile type is picked there, in its dropdown). */
    openCompleteProfile: () => Promise<void>;
    isProfileCompleted: boolean;
}

const ProfileGateContext = createContext<ProfileGateCtx>({
    requireProfile: () => true,
    openCompleteProfile: async () => {},
    isProfileCompleted: false,
});

export function ProfileGateProvider({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const { isProfileCompleted, userRole, token, isGuest, needsRoleSelection, completeSignupRole } = useAuth();

    const [modalVisible, setModalVisible] = useState(false);
    const [pendingAction, setPendingAction] = useState('');
    const [guestGateVisible, setGuestGateVisible] = useState(false);
    const [pendingGuestAction, setPendingGuestAction] = useState('');

    const requireProfile = useCallback((action: string): boolean => {
        if (isGuest || !token) {
            setPendingGuestAction(action);
            setGuestGateVisible(true);
            return false;
        }
        if (isProfileCompleted) return true;

        setPendingAction(action);
        setModalVisible(true);
        return false;
    }, [isGuest, token, isProfileCompleted]);

    const handleGuestGateConfirm = useCallback(() => {
        setGuestGateVisible(false);
        router.push('/role-selection');
    }, [router]);

    const handleGuestGateDismiss = useCallback(() => {
        setGuestGateVisible(false);
    }, []);

    // Straight to the form: the profile type is chosen in the form's own dropdown, so there is
    // no separate role-selection screen. A number-only sign-in has no role yet, so it starts
    // as the role it signed in with (or Creator) and can be changed in that dropdown.
    const openCompleteProfile = useCallback(async () => {
        let role = userRole?.toUpperCase();
        if (needsRoleSelection) {
            const start = role === 'FREELANCER' || role === 'BRAND' ? role : 'CREATOR';
            const ok = await completeSignupRole(start);
            if (!ok) {
                Alert.alert('Could not continue', 'Please check your connection and try again.');
                return;
            }
            role = start;
        }
        router.push(completeProfilePath(role) as any);
    }, [userRole, needsRoleSelection, completeSignupRole, router]);

    const handleComplete = useCallback(() => {
        setModalVisible(false);
        setTimeout(() => { openCompleteProfile(); }, 250);
    }, [openCompleteProfile]);

    const handleDismiss = useCallback(() => {
        setModalVisible(false);
    }, []);

    return (
        <ProfileGateContext.Provider value={{ requireProfile, openCompleteProfile, isProfileCompleted: !!isProfileCompleted }}>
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
        </ProfileGateContext.Provider>
    );
}

export function useProfileGate() {
    return useContext(ProfileGateContext);
}
