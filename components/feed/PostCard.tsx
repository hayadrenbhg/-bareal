import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui/Avatar';
import { useColorScheme } from '@/components/useColorScheme';
import Colors, { Brand } from '@/constants/Colors';
import { REACTIONS, getReactionEmoji, type ReactionType } from '@/constants/reactions';
import { Spacing } from '@/constants/spacing';
import { FontSize } from '@/constants/typography';
import type { FeedPost, MentionedUser } from '@/services/posts.service';
import { formatPostTime } from '@/utils/post-timing';
import { PostModerationActions } from '@/components/moderation/PostModerationActions';
import { WeightComparison } from '@/components/workout/WeightComparison';
import { formatKg } from '@/utils/workout-totals';

type PostCardProps = {
  post: FeedPost;
  onReact: (type: ReactionType) => void;
  onPress?: () => void;
  onProfilePress?: () => void;
  onLongPress?: () => void;
  onCommentPress?: () => void;
  moderation?: {
    viewerId: string;
    onBlocked?: () => void | Promise<void>;
  };
  /** 詳細画面ではコメント件数の下に一覧があるのでリンク文言を弱める */
  compactComments?: boolean;
};

function mentionLabel(user: MentionedUser): string {
  return user.display_name?.trim() || user.username;
}

export function PostCard({
  post,
  onReact,
  onPress,
  onProfilePress,
  onLongPress,
  onCommentPress,
  moderation,
  compactComments = false,
}: PostCardProps) {
  const colors = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const [photoOpen, setPhotoOpen] = useState(false);
  const counts = REACTIONS.map((reaction) => ({
    ...reaction,
    count: post.reactions.filter((r) => r.reaction_type === reaction.type).length,
  }));

  const timingLabel =
    post.timing_status === 'on_time'
      ? 'ON TIME'
      : post.timing_status === 'late'
        ? 'LATE'
        : null;

  const mentions = post.mentions ?? [];
  const commentCount = post.commentCount ?? 0;

  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} style={styles.wrap}>
      <View style={styles.header}>
        {onProfilePress ? (
          <Pressable
            style={styles.headerMain}
            onPress={onProfilePress}
            onLongPress={onLongPress}
            accessibilityRole="button"
            accessibilityLabel={`${post.profile.username}のプロフィール`}
          >
            <Avatar uri={post.profile.avatar_url} name={post.profile.username} size={36} />
            <View style={styles.headerText}>
              <Text style={[styles.username, { color: colors.text }]}>
                @{post.profile.username}
              </Text>
              <Text style={[styles.time, { color: colors.textSecondary }]}>
                {formatPostTime(post.posted_at)}
                {timingLabel ? ` · ${timingLabel}` : ''}
              </Text>
            </View>
          </Pressable>
        ) : (
          <View style={styles.headerMain}>
            <Avatar uri={post.profile.avatar_url} name={post.profile.username} size={36} />
            <View style={styles.headerText}>
              <Text style={[styles.username, { color: colors.text }]}>
                @{post.profile.username}
              </Text>
              <Text style={[styles.time, { color: colors.textSecondary }]}>
                {formatPostTime(post.posted_at)}
                {timingLabel ? ` · ${timingLabel}` : ''}
              </Text>
            </View>
          </View>
        )}
        {moderation ? (
          <PostModerationActions
            viewerId={moderation.viewerId}
            postId={post.id}
            authorId={post.user_id}
            username={post.profile.username}
            onBlocked={moderation.onBlocked}
          />
        ) : null}
      </View>

      <Pressable
        style={styles.imageWrap}
        onPress={() => setPhotoOpen(true)}
        onLongPress={onLongPress}
        accessibilityRole="button"
        accessibilityLabel="投稿写真を表示"
      >
        <Image source={{ uri: post.image_url }} style={styles.image} contentFit="cover" />
        <View style={styles.imageOverlay}>
          <Text style={styles.overlayTitle} numberOfLines={1}>
            {post.workout?.bodyPartsLabel || `@${post.profile.username}`}
          </Text>
          {post.caption ? (
            <Text style={styles.overlayCaption} numberOfLines={1}>
              {post.caption}
            </Text>
          ) : null}
        </View>
      </Pressable>

      <Modal
        visible={photoOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setPhotoOpen(false)}
      >
        <View style={styles.viewer}>
          <Image
            source={{ uri: post.image_url }}
            style={styles.viewerImage}
            contentFit="contain"
          />
          <Pressable
            style={[styles.viewerClose, { top: insets.top + Spacing.md }]}
            onPress={() => setPhotoOpen(false)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="写真を閉じる"
          >
            <Ionicons name="close" size={28} color="#FFFFFF" />
          </Pressable>
        </View>
      </Modal>

      {mentions.length > 0 ? (
        <View style={styles.mentionsRow}>
          {mentions.map((m, index) => (
            <View key={m.id} style={styles.mentionItem}>
              {index > 0 ? (
                <Text style={[styles.mentionsPrefix, { color: colors.textSecondary }]}>
                  、
                </Text>
              ) : null}
              <Pressable
                onPress={() => router.push(`/user/${m.id}`)}
                hitSlop={4}
                style={styles.mentionPress}
              >
                <Avatar uri={m.avatar_url} name={m.username} size={20} />
                <Text style={[styles.mentionName, { color: colors.text }]}>
                  {mentionLabel(m)}
                </Text>
              </Pressable>
            </View>
          ))}
          <Text style={[styles.mentionsPrefix, { color: colors.textSecondary }]}>
            とトレーニング
          </Text>
        </View>
      ) : null}


      {post.workout && (post.workout.totalExercises ?? 0) > 0 ? (
        <Pressable
          onPress={() =>
            router.push({ pathname: '/workout/[id]', params: { id: post.workout!.id } })
          }
          style={styles.summary}
        >
          <Text style={[styles.summaryText, { color: colors.text }]}>
            {post.workout.bodyPartsLabel}
          </Text>
          <Text style={[styles.summaryMeta, { color: colors.textSecondary }]}>
            {post.workout.totalExercises}種目 · {post.workout.totalSets}セット
          </Text>
          <Text style={[styles.summaryMeta, { color: colors.text }]}>
            {formatKg(post.workout.totalVolume ?? 0)} kg
          </Text>
          <WeightComparison totalKg={post.workout.totalVolume} variant="feed" />
        </Pressable>
      ) : post.workout?.exerciseDetails && post.workout.exerciseDetails.length > 0 ? (
        <Text
          style={[styles.exercises, { color: colors.textSecondary }]}
          numberOfLines={3}
        >
          {post.workout.exerciseDetails
            .map((ex) => {
              const bits = [ex.name];
              if (ex.weightKg != null) bits.push(`${ex.weightKg}kg`);
              if (ex.reps != null) bits.push(`×${ex.reps}`);
              if (ex.sets != null) bits.push(`×${ex.sets}`);
              return bits.join(' ');
            })
            .join(' · ')}
        </Text>
      ) : post.workout?.exercises && post.workout.exercises.length > 0 ? (
        <Text
          style={[styles.exercises, { color: colors.textSecondary }]}
          numberOfLines={2}
        >
          {post.workout.exercises.join(' · ')}
        </Text>
      ) : null}

      <View style={styles.reactions}>
        {counts.map((reaction) => {
          const active = post.myReaction === reaction.type;
          return (
            <Pressable
              key={reaction.type}
              onPress={() => onReact(reaction.type)}
              hitSlop={6}
              style={styles.reactionButton}
            >
              <Text style={[styles.reactionEmoji, active && styles.reactionActive]}>
                {reaction.emoji}
              </Text>
              {reaction.count > 0 ? (
                <Text
                  style={[
                    styles.reactionCount,
                    { color: active ? Brand.accent : colors.textSecondary },
                  ]}
                >
                  {reaction.count}
                </Text>
              ) : null}
            </Pressable>
          );
        })}

        <Pressable
          onPress={onCommentPress ?? onPress}
          hitSlop={6}
          style={styles.reactionButton}
        >
          <Ionicons
            name="chatbubble-outline"
            size={18}
            color={colors.textSecondary}
          />
          <Text style={[styles.reactionCount, { color: colors.textSecondary }]}>
            {commentCount}
          </Text>
        </Pressable>
      </View>

      {!compactComments && commentCount > 0 ? (
        <Pressable
          onPress={onCommentPress ?? onPress}
          hitSlop={6}
          style={styles.commentLink}
        >
          <Text style={[styles.commentLinkText, { color: colors.textSecondary }]}>
            コメント{commentCount}件を表示
          </Text>
        </Pressable>
      ) : null}
    </Pressable>
  );
}

export function ReactionSummary({ reactions }: { reactions: FeedPost['reactions'] }) {
  if (reactions.length === 0) return null;
  const summary = REACTIONS.map((r) => ({
    ...r,
    count: reactions.filter((x) => x.reaction_type === r.type).length,
  })).filter((r) => r.count > 0);

  return (
    <Text>
      {summary.map((r) => `${getReactionEmoji(r.type)} ${r.count}`).join('  ')}
    </Text>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: Spacing.lg,
    marginHorizontal: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  headerMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  headerText: {
    flex: 1,
  },
  username: {
    fontSize: FontSize.body,
    fontWeight: '600',
  },
  time: {
    fontSize: FontSize.caption,
    marginTop: 2,
  },
  imageWrap: {
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#111',
  },
  image: {
    width: '100%',
    aspectRatio: 1.35,
    backgroundColor: '#111',
  },
  viewer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  viewerImage: {
    flex: 1,
  },
  viewerClose: {
    position: 'absolute',
    right: Spacing.lg,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  overlayTitle: {
    color: '#FFFFFF',
    fontSize: FontSize.bodyLarge,
    fontWeight: '700',
  },
  overlayCaption: {
    color: '#FFFFFF',
    fontSize: FontSize.caption,
    marginTop: 2,
  },
  mentionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    paddingTop: Spacing.md,
    gap: 4,
  },
  mentionsPrefix: {
    fontSize: FontSize.caption,
  },
  mentionItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mentionPress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  mentionName: {
    fontSize: FontSize.caption,
    fontWeight: '600',
  },
  summary: {
    paddingTop: Spacing.sm,
  },
  summaryText: {
    fontSize: FontSize.body,
    fontWeight: '700',
  },
  summaryMeta: {
    marginTop: 2,
    fontSize: FontSize.caption,
  },
  exercises: {
    paddingTop: Spacing.xs,
    fontSize: FontSize.caption,
  },
  reactions: {
    flexDirection: 'row',
    gap: Spacing.lg,
    paddingTop: Spacing.md,
  },
  reactionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minHeight: 36,
  },
  reactionEmoji: {
    fontSize: 20,
  },
  reactionActive: {
    opacity: 1,
  },
  reactionCount: {
    fontSize: FontSize.caption,
    fontWeight: '600',
  },
  commentLink: {
    paddingTop: Spacing.sm,
  },
  commentLinkText: {
    fontSize: FontSize.caption,
    fontWeight: '600',
  },
});
