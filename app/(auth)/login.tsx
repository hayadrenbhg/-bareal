import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { LoadingScreen } from '@/components/layout/LoadingScreen';
import { ScreenWrapper } from '@/components/layout/ScreenWrapper';
import { Button, Input } from '@/components/ui/Form';
import Colors, { Brand } from '@/constants/Colors';
import { Spacing } from '@/constants/spacing';
import { FontSize } from '@/constants/typography';
import { useAuth } from '@/hooks/useAuth';
import { LegalLinks } from '@/components/legal/LegalLinks';
import { validateEmail, validatePassword } from '@/utils/validation';

export default function LoginScreen() {
  const colors = Colors.dark;
  const { signIn, session, loading: authLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);

  const clearError = (field: string) => {
    if (!errors[field]) return;
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleLogin = async () => {
    const emailResult = validateEmail(email);
    const passwordResult = validatePassword(password);

    const newErrors: Record<string, string> = {};
    if (!emailResult.valid) newErrors.email = emailResult.message!;
    if (!passwordResult.valid) newErrors.password = passwordResult.message!;

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    if (!agreed) {
      setFormError('利用規約とプライバシーポリシーに同意してください');
      return;
    }

    setErrors({});
    setFormError(null);
    setLoading(true);

    try {
      await signIn({ email: email.trim().toLowerCase(), password });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'ログインに失敗しました');
    } finally {
      setLoading(false);
    }
  };

  if (session || authLoading) {
    return <LoadingScreen />;
  }

  return (
    <ScreenWrapper scroll>
      <View style={styles.header}>
        <Text style={[styles.logo, { color: Brand.accent }]}>{Brand.name}</Text>
        <Text style={[styles.tagline, { color: colors.textSecondary }]}>
          筋トレを、もっと続けやすく。
        </Text>
      </View>

      <View style={styles.form}>
        <Input
          label="メールアドレス"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            clearError('email');
          }}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="username"
          placeholder="you@example.com"
        />
        <Input
          label="パスワード"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            clearError('password');
          }}
          error={errors.password}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          autoCorrect={false}
          placeholder="パスワード"
        />
      </View>

      {formError ? (
        <Text style={[styles.formError, { color: colors.error }]}>{formError}</Text>
      ) : null}

      <LegalLinks agreed={agreed} onToggle={() => setAgreed((value) => !value)} />

      <Button
        title="ログイン"
        onPress={handleLogin}
        loading={loading}
        disabled={!agreed}
        style={styles.cta}
      />

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: colors.textSecondary }]}>
          アカウントをお持ちでないですか？
        </Text>
        <Link href="/(auth)/register" style={[styles.link, { color: Brand.accent }]}>
          新規登録
        </Link>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: {
    marginTop: Spacing.xxxl,
    marginBottom: Spacing.xl,
  },
  logo: {
    fontSize: FontSize.brand,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  tagline: {
    fontSize: FontSize.body,
    marginTop: Spacing.sm,
    lineHeight: 22,
  },
  form: {
    marginBottom: Spacing.sm,
  },
  formError: {
    marginTop: Spacing.md,
    fontSize: FontSize.body,
    lineHeight: 22,
  },
  cta: {
    marginTop: Spacing.lg,
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.xl,
    gap: Spacing.xs,
  },
  footerText: {
    fontSize: 14,
  },
  link: {
    fontSize: 14,
    fontWeight: '600',
  },
});
