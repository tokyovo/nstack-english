import { Stack } from 'expo-router';
import { ChevronRight, CircleAlert, Mail, UserRound, Users } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type TextInputInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { signIn, signUp, type AccountError, type Profile, type User } from '@/account';
import { useAccount } from '@/account/use-account';
import { useLearner } from '@/account/use-learner';
import { BackLink } from '@/components/back-link';
import { IconTile } from '@/components/icon-tile';
import { ActionButton } from '@/components/lesson/action-button';
import { ListRow } from '@/components/list-row';
import { Notice } from '@/components/notice';
import { ParentGate } from '@/components/parent-gate';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Space } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import { signOutOfDevice } from '@/sync';

type Mode = 'signIn' | 'signUp';

const copy = {
  signIn: {
    heading: 'account.signInHeading',
    submit: 'account.signIn',
    submitting: 'account.signingIn',
    switchTo: 'account.toSignUp',
    passwordAutoComplete: 'current-password',
  },
  signUp: {
    heading: 'account.signUpHeading',
    submit: 'account.signUp',
    submitting: 'account.signingUp',
    switchTo: 'account.toSignIn',
    passwordAutoComplete: 'new-password',
  },
} as const;

/** Sign in or create an account; what the learner typed stays after an error. */
function AccountForm({ onSignedIn }: { onSignedIn: (user: User, profiles: Profile[]) => void }) {
  const theme = useTheme();
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<AccountError | null>(null);
  const emailInput = useRef<TextInputInstance>(null);
  const passwordInput = useRef<TextInputInstance>(null);
  const text = copy[mode];
  const canSubmit = email.trim() !== '' && password !== '' && !submitting;
  const message = error && t(`account.error.${error.code}`);

  async function submit() {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    const result = await (mode === 'signIn' ? signIn : signUp)(email.trim(), password);
    setSubmitting(false);
    if (result.ok) {
      onSignedIn(result.user, result.profiles);
      return;
    }
    setError(result.error);
    if (result.error.field === 'email') emailInput.current?.focus();
    if (result.error.field === 'password') passwordInput.current?.focus();
  }

  function switchMode() {
    setMode(mode === 'signIn' ? 'signUp' : 'signIn');
    setError(null);
  }

  return (
    <View style={[styles.card, { backgroundColor: theme.surface }]}>
      <ThemedText type="heading" role="heading" aria-level={2}>
        {t(text.heading)}
      </ThemedText>
      <ThemedText>{t('account.intro')}</ThemedText>
      <TextField
        ref={emailInput}
        nativeID="account-email"
        label={t('account.email')}
        error={error?.field === 'email' ? (message ?? undefined) : undefined}
        value={email}
        onChangeText={setEmail}
        onSubmitEditing={() => passwordInput.current?.focus()}
        autoComplete="email"
        textContentType="emailAddress"
        keyboardType="email-address"
        inputMode="email"
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        returnKeyType="next"
        submitBehavior="submit"
        testID="account-email"
      />
      <TextField
        ref={passwordInput}
        nativeID="account-password"
        label={t('account.password')}
        hint={mode === 'signUp' ? t('account.passwordRule') : undefined}
        error={error?.field === 'password' ? (message ?? undefined) : undefined}
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={submit}
        secureTextEntry
        autoComplete={text.passwordAutoComplete}
        textContentType={mode === 'signIn' ? 'password' : 'newPassword'}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        returnKeyType="go"
        submitBehavior="submit"
        testID="account-password"
      />
      {error && !error.field && <FormError message={message ?? ''} />}
      <ActionButton
        label={t(submitting ? text.submitting : text.submit)}
        disabled={!canSubmit}
        loading={submitting}
        onPress={submit}
        testID="account-submit"
      />
      <ActionButton kind="secondary" label={t(text.switchTo)} onPress={switchMode} testID="account-switch" />
    </View>
  );
}

function FormError({ message }: { message: string }) {
  return <Notice icon={CircleAlert} hue="danger" role="alert" nativeID="account-form-error" message={message} />;
}

type SignOutStep = { status: 'idle' } | { status: 'signingOut' } | { status: 'unsaved'; reason: 'offline' | 'failed' };

/** Signing out clears this device's progress; when it could not be saved first, the learner is asked. */
function SignedIn({ user, onSignedOut }: { user: User; onSignedOut: () => void }) {
  const theme = useTheme();
  const [step, setStep] = useState<SignOutStep>({ status: 'idle' });

  async function leave(discardUnsynced: boolean) {
    setStep({ status: 'signingOut' });
    const result = await signOutOfDevice({ discardUnsynced });
    if (result === 'signedOut') onSignedOut();
    else setStep({ status: 'unsaved', reason: result });
  }

  const stay = () => setStep({ status: 'idle' });
  const signingOut = step.status === 'signingOut';
  const signOutLabel = signingOut ? t('account.signingOut') : t('account.signOut');

  return (
    <View style={styles.section}>
      <View style={[styles.card, styles.row, { backgroundColor: theme.surface }]}>
        <IconTile icon={Mail} hue="ink" />
        <ThemedText type="lead" style={styles.rowText}>
          {t('account.signedInAs', { email: user.email })}
        </ThemedText>
      </View>
      <ListRow
        href="/profiles"
        testID="account-profiles"
        accessibilityLabel={t('account.profilesLabel', { title: t('account.profiles'), hint: t('account.profilesHint') })}>
        <View style={styles.row}>
          <IconTile icon={Users} hue="ink" />
          <View style={styles.rowText}>
            <ThemedText type="label">{t('account.profiles')}</ThemedText>
            <ThemedText>{t('account.profilesHint')}</ThemedText>
          </View>
          <ChevronRight color={theme.ink.text} size={24} aria-hidden />
        </View>
      </ListRow>
      {step.status === 'unsaved' ? (
        <>
          <FormError message={t(`account.signOutUnsaved.${step.reason}`)} />
          <ActionButton label={t('account.signOutStay')} onPress={stay} />
          <ActionButton
            kind="secondary"
            label={t('account.signOutDiscard')}
            onPress={() => leave(true)}
            testID="account-signout-discard"
          />
        </>
      ) : (
        <>
          <ThemedText type="meta">{t('account.signOutHint')}</ThemedText>
          <ActionButton
            kind="secondary"
            label={signOutLabel}
            loading={signingOut}
            onPress={() => leave(false)}
            testID="account-signout"
          />
        </>
      )}
    </View>
  );
}

export default function AccountScreen() {
  const theme = useTheme();
  const [account, setAccount] = useAccount();
  const learner = useLearner();
  const showSignedIn = (user: User, profiles: Profile[]) => setAccount({ status: 'signedIn', user, profiles });
  const showSignedOut = () => setAccount({ status: 'signedOut' });

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: t('account.title') }} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.column}>
          <BackLink href="/" label={t('account.back')} />
          <View style={styles.row}>
            <IconTile icon={UserRound} hue="ink" size={56} />
            <ThemedText type="title" role="heading" aria-level={1} style={styles.rowText}>
              {t('account.title')}
            </ThemedText>
          </View>
          {learner.status === 'loading' || account.status === 'loading' ? (
            <ThemedText>{t('account.loading')}</ThemedText>
          ) : learner.child ? (
            <ParentGate child={learner.child} />
          ) : account.status === 'signedOut' ? (
            <AccountForm onSignedIn={showSignedIn} />
          ) : (
            <SignedIn user={account.user} onSignedOut={showSignedOut} />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
  },
  column: {
    width: '100%',
    maxWidth: MaxContentWidth.narrow,
    paddingHorizontal: Space.xl,
    paddingVertical: Space.xxxl,
    gap: Space.xl,
  },
  section: {
    gap: Space.lg,
  },
  card: {
    gap: Space.lg,
    borderRadius: Radius.card,
    padding: Space.lg,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  rowText: { flex: 1, minWidth: 0 },
});
