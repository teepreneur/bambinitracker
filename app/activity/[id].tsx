import { ActivityFeedbackModal } from '@/components/ActivityFeedbackModal';
import { CelebrationOverlay } from '@/components/CelebrationOverlay';
import { MilestoneConfirmationModal } from '@/components/MilestoneConfirmationModal';
import { BambiniCard } from '@/components/design-system/BambiniCard';
import { BambiniSkeleton } from '@/components/design-system/BambiniSkeleton';
import { BambiniText } from '@/components/design-system/BambiniText';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { useCompleteActivity, useDailySummary, useMilestonesCatalog, useToggleChildMilestone, useChildren } from '@/hooks/useData';
import { supabase } from '@/lib/supabase';
import { getActivityEmoji, getDomainColor, withAlpha } from '@/utils/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BookOpen, CheckCircle2, ChevronLeft, Clock, ShoppingBag, Sparkles, Target } from 'lucide-react-native';
import React, { useState, useMemo } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ActivityDetailScreen() {
    const insets = useSafeAreaInsets();
    const { id, childId } = useLocalSearchParams();
    const router = useRouter();
    const colorScheme = useColorScheme();
    const theme = Colors[colorScheme === 'dark' ? 'dark' : 'light'];
    const queryClient = useQueryClient();

    // Fetch the actual activity from Supabase
    const { data: activity, isLoading } = useQuery({
        queryKey: ['activity_detail', id],
        enabled: !!id,
        queryFn: async () => {
            const { data, error } = await supabase
                .from('activities')
                .select('*')
                .eq('id', id)
                .single();

            if (error) throw error;
            return data;
        },
    });

    // Check if this activity has been completed
    const { data: isCompleted } = useQuery({
        queryKey: ['activity_completed', id, childId],
        enabled: !!id && !!childId,
        queryFn: async () => {
            const { data } = await supabase
                .from('observations')
                .select('id')
                .eq('activity_id', id)
                .eq('child_id', childId)
                .limit(1);
            return data && data.length > 0;
        },
    });

    const completeActivity = useCompleteActivity();
    const toggleMilestone = useToggleChildMilestone();
    const { data: milestonesCatalog } = useMilestonesCatalog();
    const { data: allChildren } = useChildren();

    const [justCompleted, setJustCompleted] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [celebrationVisible, setCelebrationVisible] = useState(false);
    const [milestoneModalVisible, setMilestoneModalVisible] = useState(false);

    const { data: dailySummary } = useDailySummary(childId as string);

    const child = useMemo(() => {
        return allChildren?.find(c => c.id === childId);
    }, [allChildren, childId]);

    const targetMilestone = useMemo(() => {
        if (!activity?.target_milestone || !milestonesCatalog) return null;
        
        const search = activity.target_milestone.trim().toLowerCase();
        
        // 1. Try exact match (case-insensitive)
        let found = milestonesCatalog.find(m => m.title.trim().toLowerCase() === search);
        
        // 2. Try partial match if exact fails (e.g. AI adds extra context)
        if (!found) {
            found = milestonesCatalog.find(m => 
                search.includes(m.title.trim().toLowerCase()) || 
                m.title.trim().toLowerCase().includes(search)
            );
        }
        
        return found || null;
    }, [activity, milestonesCatalog]);

    const handleOpenModal = () => {
        if (!childId || !id) {
            Alert.alert("Error", "Missing child or activity information.");
            return;
        }
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setModalVisible(true);
    };

    const handleFeedbackSubmit = (rating: string, note: string, mediaUrls: string[]) => {
        completeActivity.mutate(
            { childId: childId as string, activityId: id as string, rating, note, mediaUrls },
            {
                onSuccess: () => {
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    setJustCompleted(true);

                    // Swap feedback modal for the celebration overlay. The overlay's
                    // opaque backdrop covers the detail screen, so the "Activity
                    // Completed!" button never shows alongside it.
                    setModalVisible(false);
                    setTimeout(() => {
                        setCelebrationVisible(true);
                    }, 250);

                    queryClient.invalidateQueries({ queryKey: ['activity_completed', id, childId] });
                },
                onError: (err) => {
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                    Alert.alert("Error", err.message || "Failed to mark as complete.");
                }
            }
        );
    };

    const handleCelebrationClose = () => {
        setCelebrationVisible(false);
        // If there's a target milestone, show the confirmation modal
        if (targetMilestone) {
            setTimeout(() => {
                setMilestoneModalVisible(true);
            }, 600);
        }
    };

    const handleMilestoneConfirm = (status: 'achieved' | 'emerging' | 'not_yet') => {
        if (!targetMilestone || !childId) return;
        toggleMilestone.mutate({
            childId: childId as string,
            milestoneId: targetMilestone.id,
            status,
        });
    };

    const domainColor = getDomainColor(activity?.domain || 'Cognitive');
    const emoji = getActivityEmoji(activity?.title || '');
    const completed = isCompleted || justCompleted;

    const instructions: string[] = activity?.instructions || [];
    const materials: string[] = activity?.materials || [];
    const tips: string[] = activity?.tips || [];

    if (isLoading) {
        return (
            <View style={[styles.container, { backgroundColor: theme.background }]}>
                <View style={[styles.heroHeader, { backgroundColor: theme.surface, paddingBottom: 60 }]}>
                    <TouchableOpacity style={[styles.backButtonFloating, { backgroundColor: theme.surfaceAlt }]} onPress={() => router.back()}>
                        <ChevronLeft color={theme.text} size={28} />
                    </TouchableOpacity>
                    <BambiniSkeleton width={120} height={120} borderRadius={60} style={{ alignSelf: 'center', marginTop: 100 }} />
                </View>
                <View style={styles.bodyContainer}>
                    <BambiniSkeleton width="80%" height={32} borderRadius={8} style={{ marginBottom: 16 }} />
                    <BambiniSkeleton width="40%" height={20} borderRadius={8} style={{ marginBottom: 24 }} />
                    <BambiniSkeleton width="100%" height={120} borderRadius={16} style={{ marginBottom: 24 }} />
                </View>
            </View>
        );
    }

    if (!activity) {
        return (
            <View style={[styles.container, { backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }]}>
                <TouchableOpacity style={[styles.backButtonFloating, { backgroundColor: theme.surfaceAlt }]} onPress={() => router.back()}>
                    <ChevronLeft color={theme.text} size={28} />
                </TouchableOpacity>
                <BambiniText variant="h2" weight="bold" color={theme.textSecondary}>Activity not found</BambiniText>
            </View>
        );
    }

    return (
        <View style={{ flex: 1, backgroundColor: theme.background }}>
            <ScrollView 
                style={styles.container} 
                showsVerticalScrollIndicator={false} 
                bounces={false}
                contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 100 }}
            >
                {/* Hero Header - White Card with Shadow */}
                <View style={[styles.heroHeader, {
                    backgroundColor: theme.surface,
                    shadowColor: domainColor,
                    shadowOffset: { width: 0, height: 12 },
                    shadowOpacity: 0.15,
                    shadowRadius: 32,
                    elevation: 10,
                }]}>
                    <TouchableOpacity style={[styles.backButtonFloating, { backgroundColor: theme.surfaceAlt }]} onPress={() => router.back()}>
                        <ChevronLeft color={theme.text} size={28} />
                    </TouchableOpacity>

                    {/* Massive Immersive Emoji Container */}
                    <View style={styles.emojiContainer}>
                        <View style={[styles.emojiBackgroundRingLarge, { backgroundColor: domainColor + '08' }]} />
                        <View style={[styles.emojiBackgroundRingMedium, { backgroundColor: domainColor + '15' }]} />
                        <View style={[styles.emojiBackgroundRingSmall, { backgroundColor: domainColor + '25' }]} />
                        <BambiniText style={styles.immersiveEmoji}>{emoji}</BambiniText>
                    </View>

                    <BambiniText variant="h1" weight="bold" style={{ fontSize: 28, color: theme.text, textAlign: 'center', marginTop: 16 }}>
                        {activity.title}
                    </BambiniText>

                    <View style={styles.metaRow}>
                        <View style={[styles.domainBadgeHeader, { borderColor: domainColor, borderWidth: 1, backgroundColor: theme.surface }]}>
                            <BambiniText variant="caption" weight="bold" color={domainColor}>
                                {activity.domain}
                            </BambiniText>
                        </View>
                        {activity.estimated_duration_minutes && (
                            <View style={[styles.metaPill, { backgroundColor: theme.surfaceAlt }]}>
                                <Clock color={theme.textSecondary} size={14} />
                                <BambiniText variant="caption" weight="bold" color={theme.textSecondary} style={{ marginLeft: 4 }}>
                                    {activity.estimated_duration_minutes} min
                                </BambiniText>
                            </View>
                        )}
                        {completed && (
                            <View style={[styles.metaPill, { backgroundColor: withAlpha('#4CAF50', 0.16) }]}>
                                <CheckCircle2 color="#4CAF50" size={14} />
                                <BambiniText variant="caption" weight="bold" color="#4CAF50" style={{ marginLeft: 4 }}>
                                    Done
                                </BambiniText>
                            </View>
                        )}
                    </View>
                </View>

                {/* Content Body */}
                <View style={styles.bodyContainer}>

                    {/* Description */}
                    <BambiniText variant="body" color={theme.textSecondary} style={styles.description}>
                        {activity.description}
                    </BambiniText>

                    {/* The Why (AI Insight) */}
                    {activity.target_milestone && (
                        <BambiniCard
                            style={[styles.whyCard, { backgroundColor: domainColor + '10', borderColor: domainColor + '30', borderWidth: 1 }]}
                            variant="flat"
                        >
                            <View style={styles.whyHeader}>
                                <Target color={domainColor} size={20} />
                                <BambiniText variant="h3" weight="bold" color={domainColor} style={{ marginLeft: 8 }}>
                                    The Why
                                </BambiniText>
                            </View>
                            <BambiniText variant="body" color={theme.text} weight="bold" style={{ marginTop: 12, fontSize: 17 }}>
                                Targeting: {activity.target_milestone}
                            </BambiniText>
                            <BambiniText variant="body" color={theme.textSecondary} style={{ marginTop: 8, lineHeight: 22 }}>
                                {activity.extended_description || `This activity was specifically selected by our specialists to help your child practice and master this key developmental milestone.`}
                            </BambiniText>
                        </BambiniCard>
                    )}

                    {/* Extended Description (Legacy fallback) */}
                    {activity.extended_description && !activity.target_milestone && (
                        <BambiniCard
                            style={[styles.extendedDescCard, { backgroundColor: theme.surface, borderColor: domainColor + '30', borderWidth: 1 }]}
                            variant="flat"
                        >
                            <View style={styles.extendedDescHeader}>
                                <Sparkles color={domainColor} size={20} />
                                <BambiniText variant="h3" weight="bold" color={theme.text} style={{ marginLeft: 8 }}>
                                    Why this matters
                                </BambiniText>
                            </View>
                            <BambiniText variant="body" color={theme.textSecondary} style={{ lineHeight: 24, marginTop: 10 }}>
                                {activity.extended_description}
                            </BambiniText>
                        </BambiniCard>
                    )}

                    {/* Instructions Checklist */}
                    {instructions.length > 0 && (
                        <View style={styles.sectionBlock}>
                            <View style={styles.sectionHeader}>
                                <View style={[styles.iconHighlight, { backgroundColor: domainColor + '15' }]}>
                                    <BookOpen color={domainColor} size={22} />
                                </View>
                                <BambiniText variant="h2" weight="bold" color={theme.text} style={{ marginLeft: 12 }}>
                                    How to play
                                </BambiniText>
                            </View>

                            <BambiniCard variant="elevated" style={[styles.stepsCard, { backgroundColor: theme.surface }]}>
                                {instructions.map((step: string, index: number) => (
                                    <View key={index} style={[
                                        styles.instructionStep,
                                        index !== instructions.length - 1 && [styles.stepDivider, { borderBottomColor: theme.border }]
                                    ]}>
                                        <View style={[styles.stepNumber, { backgroundColor: domainColor }]}>
                                            <BambiniText variant="caption" weight="bold" color="#FFFFFF">
                                                {index + 1}
                                            </BambiniText>
                                        </View>
                                        <BambiniText variant="body" color={theme.text} style={styles.stepText}>
                                            {step}
                                        </BambiniText>
                                    </View>
                                ))}
                            </BambiniCard>
                        </View>
                    )}

                    {/* Materials */}
                    {materials.length > 0 && (
                        <View style={styles.sectionBlock}>
                            <BambiniText variant="h3" weight="bold" color={theme.text} style={{ marginBottom: 12 }}>
                                You'll need
                            </BambiniText>
                            <View style={styles.materialsContainer}>
                                {materials.map((mat: string, idx: number) => (
                                    <View key={idx} style={[styles.materialPill, { borderColor: theme.border, backgroundColor: theme.surface }]}>
                                        <BambiniText variant="body" color={theme.text}>{mat}</BambiniText>
                                    </View>
                                ))}
                            </View>

                            {/* Shop Link Banner */}
                            <TouchableOpacity 
                                style={[styles.shopProrolledCard, { backgroundColor: domainColor + '08', borderColor: domainColor + '20' }]}
                                onPress={() => router.push({
                                    pathname: '/(tabs)/shop',
                                })}
                                activeOpacity={0.8}
                            >
                                <View style={[styles.shopIconContainer, { backgroundColor: domainColor }]}>
                                    <ShoppingBag size={20} color="#FFF" />
                                </View>
                                <View style={{ flex: 1, marginLeft: 12 }}>
                                    <BambiniText variant="h3" color={theme.text} style={{ fontSize: 16 }}>Need these items?</BambiniText>
                                    <BambiniText variant="caption" color={theme.textSecondary}>Shop the curated material kit for this age group.</BambiniText>
                                </View>
                                <ChevronLeft size={20} color={domainColor} style={{ transform: [{ rotate: '180deg' }] }} />
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* Tips */}
                    {tips.length > 0 && (
                        <View style={styles.sectionBlock}>
                            <BambiniText variant="h3" weight="bold" color={theme.text} style={{ marginBottom: 16 }}>
                                💡 Helpful Tips
                            </BambiniText>
                            <View style={[styles.tipsContainer, { backgroundColor: theme.surface }]}>
                                {tips.map((tip: string, idx: number) => (
                                    <View key={idx} style={styles.tipRow}>
                                        <View style={[styles.tipDot, { backgroundColor: domainColor }]} />
                                        <BambiniText variant="body" color={theme.textSecondary} style={{ flex: 1, lineHeight: 22 }}>
                                            {tip}
                                        </BambiniText>
                                    </View>
                                ))}
                            </View>
                        </View>
                    )}
                </View>

                {/* Bottom Spacing for floating button */}
                <View style={{ height: 120 }} />
            </ScrollView>

            {/* Floating Complete Button */}
            {!completed ? (
                <View style={[
                    styles.floatingButtonContainer,
                    { paddingBottom: Math.max(insets.bottom, 20) + 12 }
                ]}>
                    <TouchableOpacity
                        style={[styles.completeButton, { backgroundColor: domainColor }]}
                        onPress={handleOpenModal}
                        activeOpacity={0.8}
                    >
                        <CheckCircle2 color="#FFFFFF" size={24} />
                        <BambiniText variant="h3" weight="bold" color="#FFFFFF" style={{ marginLeft: 12 }}>
                            Mark as Complete 🎉
                        </BambiniText>
                    </TouchableOpacity>
                </View>
            ) : (
                <View style={[
                    styles.floatingButtonContainer,
                    { paddingBottom: Math.max(insets.bottom, 20) + 12 }
                ]}>
                    <View style={[styles.completeButton, { backgroundColor: '#4CAF50' }]}>
                        <CheckCircle2 color="#FFFFFF" size={24} />
                        <BambiniText variant="h3" weight="bold" color="#FFFFFF" style={{ marginLeft: 12 }}>
                            Activity Completed!
                        </BambiniText>
                    </View>
                </View>
            )}

            <ActivityFeedbackModal
                visible={modalVisible}
                childId={childId as string}
                activityId={id as string}
                activityTitle={activity?.title || ''}
                onClose={() => setModalVisible(false)}
                onSubmit={handleFeedbackSubmit}
                isSubmitting={completeActivity.isPending}
            />

            <CelebrationOverlay
                visible={celebrationVisible}
                onClose={handleCelebrationClose}
                activityTitle={activity?.title || ''}
                completedCount={dailySummary?.completedCount || 0}
                goal={dailySummary?.goal || 5}
            />

            <MilestoneConfirmationModal
                visible={milestoneModalVisible}
                onClose={() => setMilestoneModalVisible(false)}
                childName={child?.name || 'your child'}
                milestone={targetMilestone ? {
                    id: targetMilestone.id,
                    title: targetMilestone.title,
                    description: targetMilestone.description,
                    domain: targetMilestone.domain
                } : null}
                onConfirm={handleMilestoneConfirm}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    heroHeader: {
        width: '100%',
        backgroundColor: '#FFFFFF',
        borderBottomLeftRadius: 48,
        borderBottomRightRadius: 48,
        paddingTop: 80,
        paddingBottom: 40,
        paddingHorizontal: 24,
        alignItems: 'center',
        zIndex: 10,
        overflow: 'hidden', // Contain the large decorative rings
    },
    emojiContainer: {
        width: 220,
        height: 220,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        marginBottom: 20,
        marginTop: 20,
    },
    emojiBackgroundRingLarge: {
        width: 280,
        height: 280,
        borderRadius: 140,
        position: 'absolute',
    },
    emojiBackgroundRingMedium: {
        width: 200,
        height: 200,
        borderRadius: 100,
        position: 'absolute',
    },
    emojiBackgroundRingSmall: {
        width: 140,
        height: 140,
        borderRadius: 70,
        position: 'absolute',
    },
    immersiveEmoji: {
        fontSize: 100,
        zIndex: 10,
        includeFontPadding: false,
        textShadowColor: 'rgba(0,0,0,0.1)',
        textShadowOffset: { width: 0, height: 4 },
        textShadowRadius: 8,
    },
    domainBadgeHeader: {
        paddingHorizontal: 16,
        paddingVertical: 6,
        borderRadius: 20,
    },
    backButtonFloating: {
        position: 'absolute',
        top: 60,
        left: 20,
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#f9f5ea',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#1A1A1A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        zIndex: 100,
    },
    bodyContainer: {
        paddingHorizontal: 20,
        paddingTop: 32,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 16,
    },
    metaPill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
    },
    description: {
        lineHeight: 26,
        fontSize: 16,
        marginBottom: 24,
        textAlign: 'center',
    },
    sectionBlock: {
        marginBottom: 32,
    },
    whyCard: {
        borderRadius: 24,
        padding: 24,
        marginBottom: 32,
    },
    whyHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    extendedDescCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 24,
        marginBottom: 32,
    },
    extendedDescHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    iconHighlight: {
        width: 44,
        height: 44,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    stepsCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 20,
        borderWidth: 0,
        shadowColor: 'rgba(0,0,0,0.05)',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 1,
        shadowRadius: 10,
        elevation: 2,
    },
    instructionStep: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingVertical: 14,
    },
    stepDivider: {
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    stepNumber: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
        marginTop: 2,
    },
    stepText: {
        flex: 1,
        lineHeight: 24,
        fontSize: 15,
    },
    materialsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    materialPill: {
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    tipsContainer: {
        gap: 14,
        backgroundColor: '#FFFFFF',
        padding: 20,
        borderRadius: 24,
    },
    tipRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    tipDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 12,
        marginTop: 8,
    },
    floatingButtonContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingHorizontal: 24,
        paddingVertical: 20,
        paddingBottom: Platform.OS === 'ios' ? 44 : 24,
        backgroundColor: 'rgba(249, 245, 234, 0.95)',
    },
    completeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 20,
        borderRadius: 32,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.1,
        shadowRadius: 16,
        elevation: 5,
    },
    shopProrolledCard: {
        marginTop: 16,
        padding: 16,
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderStyle: 'dashed',
    },
    shopIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    }
});
