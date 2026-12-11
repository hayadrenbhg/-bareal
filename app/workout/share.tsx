import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Avatar } from '@/components/ui/Avatar';
import { useColorScheme } from '@/components/useColorScheme';
import Colors, { Brand } from '@/constants/Colors';
import { AppConfig } from '@/constants/config';
import { Spacing } from '@/constants/spacing';
import { FontSize } from '@/constants/typography';
import { useAuth } from '@/hooks/useAuth';
import { fetchFriends, type FriendListItem } from '@/services/friends.service';
import { createPost, getRemainingPostsToday } from '@/services/posts.service';

export default function ShareWorkoutScreen() {
  const colors = Colors[useColorScheme()];
  const { user } = useAuth();
  const { workoutId } = useLocalSearchParams<{ workoutId: string }>();
  const cameraRef = useRef<CameraView>(null);
  const [facing, setFacing] = useState<CameraType>('back');
  const [permission, requestPermission] = useCameraPermissions();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [friends, setFriends] = useState<FriendListItem[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    void fetchFriends(user.id).then(setFriends).catch(() => setFriends([]));
    void getRemainingPostsToday(user.id).then(setRemaining).catch(() => setRemaining(null));
  }, [user]);

  const pickGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('写真を選べません', '設定アプリで写真へのアクセスをオンにすると、ライブラリから選べます。', [
        { text: 'キャンセル', style: 'cancel' },
        { text: '設定を開く', onPress: () => void Linking.openSettings() },
      ]);
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });
    if (!result.canceled && result.assets[0]?.uri) setPhotoUri(result.assets[0].uri);
  };

  const takePhoto = async () => {
    const photo = await cameraRef.current?.takePictureAsync({ quality: 0.85 });
    if (photo?.uri) setPhotoUri(photo.uri);
  };

  const submit = async () => {
    if (!user || !photoUri || !workoutId || saving) return;
    if (remaining === 0) {
      setError('今日の投稿は2回までです');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createPost({
        userId: user.id,
        localImageUri: photoUri,
        caption: caption.trim(),
        existingWorkoutId: workoutId,
        mentionedUserIds: selected,
      });
      router.replace('/(tabs)');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : '投稿に失敗しました');
      setSaving(false);
    }
  };

  const toggleFriend = (id: string) => {
    setSelected((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= AppConfig.post.maxMentions) return current;
      return [...current, id];
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ title: '投稿' }} />
      {photoUri ? (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Image source={{ uri: photoUri }} style={styles.preview} />
          <TextInput
            value={caption}
            onChangeText={setCaption}
            placeholder="ひとこと"
            placeholderTextColor={colors.textSecondary}
            maxLength={AppConfig.post.captionMaxLength}
            style={[styles.caption, { color: colors.text, borderColor: colors.border }]}
          />
          <Text style={[styles.label, { color: colors.textSecondary }]}>一緒にトレーニングした友達</Text>
          {friends.map((item) => {
            const active = selected.includes(item.friend.id);
            return (
              <Pressable key={item.friend.id} onPress={() => toggleFriend(item.friend.id)} style={styles.friend}>
                <Avatar uri={item.friend.avatar_url} name={item.friend.username} size={36} />
                <Text style={{ color: colors.text, flex: 1 }}>
                  {item.friend.display_name?.trim() || item.friend.username}
                </Text>
                <Text style={{ color: active ? Brand.accent : colors.textSecondary, fontWeight: '700' }}>
                  {active ? '選択中' : '追加'}
                </Text>
              </Pressable>
            );
          })}
          {error ? <Text style={{ color: colors.error, marginTop: Spacing.md }}>{error}</Text> : null}
          {remaining != null ? (
            <Text style={[styles.remaining, { color: colors.textSecondary }]}>今日あと{remaining}回投稿できます</Text>
          ) : null}
          <Pressable onPress={submit} disabled={saving} style={[styles.primary, saving && styles.disabled]}>
            <Text style={styles.primaryText}>{saving ? '投稿しています' : '投稿する'}</Text>
          </Pressable>
          <Pressable onPress={() => setPhotoUri(null)} style={styles.secondary}>
            <Text style={{ color: colors.text }}>写真を選び直す</Text>
          </Pressable>
        </ScrollView>
      ) : !permission?.granted ? (
        <View style={styles.permission}>
          <Text style={[styles.permissionText, { color: colors.text }]}>
            {permission?.canAskAgain === false
              ? '写真を撮るには、設定アプリでカメラをオンにしてください。'
              : '写真を撮って、今日のトレーニングを投稿できます。'}
          </Text>
          <Pressable
            onPress={() => {
              if (permission?.canAskAgain === false) {
                void Linking.openSettings();
                return;
              }
              void requestPermission();
            }}
            style={styles.primary}
          >
            <Text style={styles.primaryText}>
              {permission?.canAskAgain === false ? '設定を開く' : '続ける'}
            </Text>
          </Pressable>
          <Pressable onPress={pickGallery} style={styles.secondary}>
            <Text style={{ color: colors.text, fontWeight: '700' }}>ギャラリーから選ぶ</Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <CameraView ref={cameraRef} style={{ flex: 1 }} facing={facing} />
          <View style={styles.cameraBar}>
            <Pressable onPress={pickGallery}>
              <Text style={styles.cameraAction}>ギャラリー</Text>
            </Pressable>
            <Pressable onPress={takePhoto} style={styles.shutter} />
            <Pressable
              onPress={() => setFacing((current) => (current === 'back' ? 'front' : 'back'))}
              accessibilityLabel="カメラを反転"
            >
              <Text style={[styles.cameraAction, styles.cameraActionEnd]}>反転</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  preview: { width: '100%', aspectRatio: 1, borderRadius: 12, backgroundColor: '#111' },
  caption: {
    marginTop: Spacing.md,
    borderWidth: 1,
    borderRadius: 10,
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    fontSize: FontSize.body,
  },
  label: { marginTop: Spacing.lg, fontSize: FontSize.caption },
  friend: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.sm },
  remaining: { marginTop: Spacing.md, textAlign: 'center' },
  primary: {
    marginTop: Spacing.lg,
    backgroundColor: Brand.accent,
    borderRadius: 12,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: Brand.onAccent, fontWeight: '700' },
  secondary: { marginTop: Spacing.md, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.5 },
  permission: { flex: 1, justifyContent: 'center', padding: Spacing.xl },
  permissionText: { textAlign: 'center', fontSize: FontSize.body, lineHeight: 22 },
  cameraBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.lg,
    backgroundColor: '#000',
  },
  cameraAction: { color: '#fff', fontWeight: '700', width: 72 },
  cameraActionEnd: { textAlign: 'right' },
  shutter: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 4,
    borderColor: '#fff',
    backgroundColor: Brand.accent,
  },
});