import { supabase } from '@/lib/supabase';
import { deleteUserStorage } from '@/lib/storage';
import type { Profile } from '@/types/database';
import type { SignInInput, SignUpInput } from '@/types/app';

const OFFLINE_MESSAGE =
  'サーバーに接続できません。通信環境を確認して、もう一度お試しください';

function isOfflineMessage(message: string): boolean {
  return (
    message.includes('Failed to fetch') ||
    message.includes('Network request failed') ||
    message.includes('NetworkError') ||
    message.includes('Load failed') ||
    message.includes('AuthRetryableFetchError')
  );
}

function mapAuthError(message: string, code?: string): string {
  if (isOfflineMessage(message)) {
    return OFFLINE_MESSAGE;
  }
  if (
    code === 'user_already_exists' ||
    message.includes('User already registered') ||
    message.includes('already been registered')
  ) {
    return 'このメールアドレスは既に登録されています';
  }
  if (
    code === 'weak_password' ||
    message.includes('Password should be at least') ||
    message.includes('weak and easy to guess') ||
    message.includes('known to be weak')
  ) {
    return 'このパスワードは使えないか、短すぎます。8文字以上の別のパスワードにしてください';
  }
  if (
    code === 'over_request_rate_limit' ||
    code === 'over_email_send_rate_limit' ||
    message.toLowerCase().includes('rate limit') ||
    message.includes('only request this after')
  ) {
    return '連続して試せません。少し待ってからもう一度お試しください';
  }
  if (message.includes('Invalid login credentials')) {
    return 'メールアドレスまたはパスワードが正しくありません';
  }
  if (
    message.includes('duplicate key') ||
    message.includes('profiles_username_key') ||
    message.includes('already been taken')
  ) {
    return 'このユーザー名は既に使用されています';
  }
  if (
    message.includes('profiles_username_format') ||
    message.includes('username is required')
  ) {
    return 'ユーザー名は英数字のみ、20文字以内にしてください';
  }
  if (message.includes('Email not confirmed') || code === 'email_not_confirmed') {
    return 'メール確認が有効なため、登録直後に入れません。Supabase の Confirm email をオフにしてください';
  }
  if (
    message.includes('Invalid Refresh Token') ||
    message.includes('Refresh Token Not Found') ||
    message.includes('Auth session missing') ||
    code === 'session_not_found' ||
    code === 'refresh_token_not_found'
  ) {
    return '前のログイン情報が残っています。もう一度登録を完了してください';
  }
  if (message.includes('Database error saving new user') || message.includes('database error')) {
    return 'アカウントの作成に失敗しました。ユーザー名を変えてもう一度お試しください';
  }
  return '認証エラーが発生しました。もう一度お試しください';
}

function isExistingAccountError(message: string, code?: string): boolean {
  return (
    code === 'user_already_exists' ||
    message.includes('User already registered') ||
    message.includes('already been registered')
  );
}

export async function signUp({ username, email, password }: SignUpInput) {
  const normalizedEmail = email.trim();
  const normalizedUsername = username.trim().toLowerCase();

  const { data: existing } = await supabase.auth.getSession();
  const currentEmail = existing.session?.user.email?.trim().toLowerCase() ?? '';
  if (existing.session && currentEmail === normalizedEmail.toLowerCase()) {
    return { user: existing.session.user, session: existing.session };
  }

  // 別アカウント登録時、前のセッションをリクエストに載せない
  if (existing.session) {
    await supabase.auth.signOut({ scope: 'local' });
  }

  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password,
    options: {
      data: { username: normalizedUsername },
    },
  });

  if (error) {
    if (isExistingAccountError(error.message, error.code)) {
      return signIn({ email: normalizedEmail, password });
    }
    throw new Error(mapAuthError(error.message, error.code));
  }

  if (data.session) {
    return data;
  }

  // 確認メールなしなら、登録と同時にセッションを取る。ログイン画面には戻さない。
  const signedIn = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (signedIn.error) {
    throw new Error(mapAuthError(signedIn.error.message, signedIn.error.code));
  }

  return signedIn.data;
}

export async function signIn({ email, password }: SignInInput) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) {
    throw new Error(mapAuthError(error.message, error.code));
  }

  if (!data.session) {
    throw new Error(mapAuthError('Email not confirmed', 'email_not_confirmed'));
  }

  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error('ログアウトに失敗しました');
  }
}

/** 本人のアカウントと関連データを削除する（App Store 要件） */
export async function deleteOwnAccount(): Promise<void> {
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (userId) {
    await deleteUserStorage(userId).catch(() => undefined);
  }

  const { error } = await supabase.rpc('delete_own_account');
  if (error) {
    throw new Error('アカウントの削除に失敗しました');
  }
  // ユーザー削除後はセッションが無効なので、失敗しても無視する
  await supabase.auth.signOut().catch(() => undefined);
}

function isMissingOwnProfileRpc(message: string, code?: string): boolean {
  return (
    code === 'PGRST202' ||
    message.includes('Could not find the function') ||
    message.includes('schema cache')
  );
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data: rpcData, error: rpcError } = await supabase.rpc('get_own_profile');

  if (!rpcError) {
    const row = rpcData?.[0] ?? null;
    if (!row || row.id !== userId) return null;
    return row;
  }

  if (!isMissingOwnProfileRpc(rpcError.message ?? '', rpcError.code)) {
    throw new Error('プロフィールの取得に失敗しました');
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw new Error('プロフィールの取得に失敗しました');
  }

  return data;
}

/** 登録前のユーザー名重複チェック */
export async function isUsernameAvailable(username: string): Promise<boolean> {
  const normalized = username.trim().toLowerCase();
  const { data, error } = await supabase.rpc('is_username_available', {
    check_username: normalized,
  });

  if (error) {
    const message = error.message ?? '';
    if (isOfflineMessage(message)) {
      throw new Error(OFFLINE_MESSAGE);
    }
    throw new Error('ユーザー名の確認に失敗しました');
  }

  return data === true;
}

export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw new Error('セッションの取得に失敗しました');
  }
  return data.session;
}
