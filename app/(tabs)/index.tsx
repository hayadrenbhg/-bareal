import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { EmptyState } from '@/components/layout/EmptyState';
import { PostCard } from '@/components/feed/PostCard';
import { Avatar } from '@/components/ui/Avatar';
import { useColorScheme } from '@/components/useColorScheme';
import Colors, { Brand } from '@/constants/Colors';
import type { ReactionType } from '@/constants/reactions';
import { Spacing } from '@/constants/spacing';
import { FontSize } from '@/constants/typography';
import { isAppStoreReviewAccount } from '@/constants/config';
import { useAuth } from '@/hooks/useAuth';
import { fetchUnreadNotificationCount } from '@/services/notifications.service';
import { fetchFeed, upsertReaction, type FeedPost } from '@/services/posts.service';
import { showPostModerationMenu } from '@/utils/post-moderation';

export default function HomeScreen() {
  const colors = Colors[useColorScheme()];
  const { user, profile } = useAuth();
  const displayName = profile?.display_name?.trim() || profile?.username || 'Forme';
  const reviewFeed = isAppStoreReviewAccount({
    id: user?.id,
    email: user?.email,
    username: profile?.username,
  });
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const data = await fetchFeed(user.id, 30, { skipFeedWindow: reviewFeed });
      setPosts(data);
      const unread = await fetchUnreadNotificationCount(user.id);
      setUnreadCount(unread);
    } catch (error) {
      Alert.alert(
        '読み込みエラー',
        error instanceof Error ? error.message : 'フィードの取得に失敗しました',
      );
    }
  }, [user, reviewFeed]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load().finally(() => setLoading(false));
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleReact = async (postId: string, type: ReactionType) => {
    if (!user) return;
    try {
      await upsertReaction(postId, user.id, type);
      await load();
    } catch (error) {
      Alert.alert(
        'エラー',
        error instanceof Error ? error.message : 'リアクションに失敗しました',
      );
    }
  };

  const handleLongPress = (post: FeedPost) => {
    if (!user) return;
    showPostModerationMenu({
      viewerId: user.id,
      postId: post.id,
      authorId: post.user_id,
      username: post.profile.username,
      onBlocked: () => {
        setPosts((current) => current.filter((item) => item.user_id !== post.user_id));
      },
    });
  };

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.tint} size="large" />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.topBar}>
        <View style={styles.identity}>
          <Avatar uri={profile?.avatar_url} name={profile?.username} size={40} />
          <View>
            <Text style={[styles.welcome, { color: colors.textSecondary }]}>Welcome!</Text>
            <Text style={[styles.title, { color: colors.text }]}>{displayName}</Text>
          </View>
        </View>
        <Pressable
          onPress={() => router.push('/notifications')}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={
            unreadCount > 0 ? `通知、未読${unreadCount}件` : '通知'
          }
        >
          <Ionicons name="notifications-outline" size={24} color={colors.text} />
          {unreadCount > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.tint} />
        }
        contentContainerStyle={posts.length === 0 ? styles.flexGrow : styles.list}
        ListEmptyComponent={
          <EmptyState
            title={
              reviewFeed ? '投稿はありません' : '直近24時間の投稿はありません'
            }
            message={
              reviewFeed
                ? undefined
                : '投稿から24時間たつと、ホームからは外れます'
            }
          />
        }
        renderItem={({ item }) => (
          <PostCard
            post={item}
            onReact={(type) => handleReact(item.id, type)}
            onPress={() => router.push({ pathname: '/post/[id]', params: { id: item.id } })}
            onProfilePress={() =>
              router.push({ pathname: '/user/[id]', params: { id: item.user_id } })
            }
            onLongPress={() => handleLongPress(item)}
            moderation={
              user
                ? {
                    viewerId: user.id,
                    onBlocked: () => {
                      setPosts((current) =>
                        current.filter((post) => post.user_id !== item.user_id),
                      );
                    },
                  }
                : undefined
            }
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flexGrow: { flexGrow: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  welcome: {
    fontSize: FontSize.caption,
  },
  title: { fontSize: FontSize.section, fontWeight: '700' },
  badge: {
    position: 'absolute',
    top: -6,
    right: -8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: Brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: Brand.onAccent,
    fontSize: 11,
    fontWeight: '700',
  },
  list: { paddingTop: Spacing.sm, paddingBottom: Spacing.xl },
});
