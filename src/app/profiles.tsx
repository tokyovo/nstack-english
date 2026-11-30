import { Link, Stack, useRouter } from 'expo-router';
import { CircleAlert, CircleCheck, House, Info, UserPlus, UserRound, Users } from 'lucide-react-native';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { ScrollView, StyleSheet, View, type PressableInstance, type TextInputInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { loadAccount, startChildSession, type ChildSessionResult, type Profile } from '@/account';
import {
  addChild,
  deleteChild,
  loadProgressSummary,
  updateChild,
  type ChildInput,
  type ProfileError,
  type ProfileResult,
  type ProgressSummary,
} from '@/account/profiles';
import { useAccount } from '@/account/use-account';
import { useLearner } from '@/account/use-learner';
import { BackLink } from '@/components/back-link';
import { EmptyState } from '@/components/empty-state';
import { IconHeading } from '@/components/icon-heading';
import { IconTile } from '@/components/icon-tile';
import { ActionButton } from '@/components/lesson/action-button';
import { moveFocus } from '@/components/move-focus';
import { Notice } from '@/components/notice';
import { ParentGate } from '@/components/parent-gate';
import { Picture } from '@/components/picture';
import { AVATAR_SIZE, PicturePicker } from '@/components/picture-picker';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Border, MaxContentWidth, Radius, Space } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import { avatars } from '@/pictures/avatars';
import { illustrations } from '@/pictures/illustrations';
import { MAX_CHILDREN, MAX_NICKNAME, PROFILE_PICTURES } from '@/profiles/child-profile';

/** The tile an avatar sits on, beside a profile's name. */
const AVATAR_DISC = 56;

type SummaryState = { status: 'loading' } | { status: 'ready'; summary: ProgressSummary } | { status: 'unavailable' };

/** What a child's row shows: its summary, its edit form, or the delete confirmation. */
type RowMode = 'view' | 'edit' | 'delete';

/** Each profile's progress summary, read once per set of profiles. */
function useSummaries(profiles: Profile[]): Record<string, SummaryState> {
  const [summaries, setSummaries] = useState<Record<string, SummaryState>>({});
  const ids = profiles.map((profile) => profile.id).join(' ');

  useEffect(() => {
    let current = true;
    const now = new Date();
    for (const id of ids.split(' ').filter(Boolean)) {
      loadProgressSummary(id, now).then(
        (summary): void => {
          if (current) setSummaries((all) => ({ ...all, [id]: summary ? { status: 'ready', summary } : { status: 'unavailable' } }));
        },
        () => current && setSummaries((all) => ({ ...all, [id]: { status: 'unavailable' } }))
      );
    }
    return () => {
      current = false;
    };
  }, [ids]);

  return summaries;
}

function summaryLine(state: SummaryState | undefined): string {
  if (!state || state.status === 'loading') return t('profiles.summaryLoading');
  if (state.status === 'unavailable') return t('profiles.summaryUnavailable');
  const { lessonsCompleted: lessons, itemsDue: due } = state.summary;
  return due === 0 ? t('profiles.summaryNoneDue', { lessons }) : t('profiles.summary', { lessons, due });
}

function displayName(profile: Profile): string {
  return profile.kind === 'owner' ? t('profiles.owner') : profile.name;
}

type ChildFormProps = {
  /** The inputs' ids start with it, e.g. `profile-new-name`. */
  nativeID: string;
  nameLabel: string;
  initial: ChildInput;
  submitLabel: string;
  submittingLabel: string;
  /** Empties the form after it was sent, for adding the next child. */
  clearOnSuccess?: boolean;
  onSubmit: (input: ChildInput) => Promise<ProfileResult>;
  onDone: () => void;
  /** Editing an existing child: the form opens with the nickname focused and can be closed. */
  onCancel?: () => void;
  /** The nickname input, for moving focus to it. */
  nameRef?: RefObject<TextInputInstance | null>;
};

/** A child's nickname and picture; what the parent typed stays after an error. */
function ChildForm(props: ChildFormProps) {
  const { nativeID, initial, onSubmit, onDone, onCancel } = props;
  const [name, setName] = useState(initial.name);
  const [picture, setPicture] = useState(initial.picture);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ProfileError | null>(null);
  const ownNameInput = useRef<TextInputInstance>(null);
  const nameInput = props.nameRef ?? ownNameInput;
  const message = error && t(`profiles.error.${error.code}`);
  const canSubmit = name !== '' && !submitting;

  async function submit() {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    const result = await onSubmit({ name: name.trim(), picture });
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      if (result.error.field === 'name') nameInput.current?.focus();
      return;
    }
    if (props.clearOnSuccess) {
      setName('');
      setPicture(PROFILE_PICTURES[0]);
    }
    onDone();
  }

  return (
    <View style={styles.form}>
      <TextField
        ref={nameInput}
        nativeID={`${nativeID}-name`}
        label={props.nameLabel}
        hint={t('profiles.nameHint')}
        error={error?.field === 'name' ? (message ?? undefined) : undefined}
        value={name}
        onChangeText={setName}
        onSubmitEditing={submit}
        maxLength={MAX_NICKNAME}
        autoComplete="off"
        autoCorrect={false}
        autoFocus={onCancel !== undefined}
        returnKeyType="done"
        submitBehavior="blurAndSubmit"
        testID={`${nativeID}-name`}
      />
      <PicturePicker
        nativeID={`${nativeID}-picture`}
        label={t('profiles.picture')}
        value={picture}
        onChange={setPicture}
      />
      {error && error.field !== 'name' && <FormError message={message ?? ''} />}
      <ActionButton
        label={submitting ? props.submittingLabel : props.submitLabel}
        disabled={!canSubmit}
        loading={submitting}
        onPress={submit}
        testID={`${nativeID}-submit`}
      />
      {onCancel && <ActionButton kind="secondary" label={t('profiles.cancel')} onPress={onCancel} />}
    </View>
  );
}

function FormError({ message }: { message: string }) {
  return <Notice icon={CircleAlert} hue="danger" role="alert" message={message} />;
}

/** A child's chosen picture, or a person icon for the parent, on a disc of the same size. */
function Avatar({ profile }: { profile: Profile }) {
  const theme = useTheme();
  if (!profile.picture) return <IconTile icon={UserRound} hue="ink" size={AVATAR_DISC} />;
  return (
    <View style={[styles.avatar, { backgroundColor: theme.ink.tint }]}>
      <Picture slug={avatars[profile.picture].slug} size={AVATAR_SIZE} />
    </View>
  );
}


type ProfileRowProps = {
  profile: Profile;
  summary: SummaryState | undefined;
  mode: RowMode;
  onMode: (mode: RowMode) => void;
  onChanged: () => void;
  onDeleted: (name: string) => void;
};

function ProfileRow({ profile, summary, mode, onMode, onChanged, onDeleted }: ProfileRowProps) {
  const theme = useTheme();
  const name = displayName(profile);
  const child = profile.kind === 'child';
  const startEditing = () => onMode('edit');
  const startDeleting = () => onMode('delete');
  const close = () => onMode('view');
  const deleteButton = useRef<PressableInstance>(null);
  // Keeping the child puts focus back on the Xóa button the confirmation replaced.
  const refocusDelete = useRef(false);
  const keep = () => {
    refocusDelete.current = true;
    close();
  };

  useEffect(() => {
    if (mode !== 'view' || !refocusDelete.current) return;
    refocusDelete.current = false;
    moveFocus(deleteButton.current);
  }, [mode]);

  return (
    <View testID={`profile-${profile.id}`} style={[styles.row, { borderColor: theme.line }]}>
      <View style={styles.rowHeader}>
        <Avatar profile={profile} />
        <View style={styles.rowText}>
          <ThemedText type="label">{name}</ThemedText>
          <ThemedText type="meta">{summaryLine(summary)}</ThemedText>
        </View>
      </View>
      {child && mode === 'view' && <HandToChild profile={profile} />}
      {child && mode === 'view' && (
        <View style={styles.rowActions}>
          <ActionButton
            kind="secondary"
            label={t('profiles.edit')}
            accessibilityLabel={t('profiles.editLabel', { name })}
            onPress={startEditing}
            style={styles.rowAction}
            testID={`profile-${profile.id}-edit`}
          />
          <ActionButton
            ref={deleteButton}
            kind="secondary"
            label={t('profiles.delete')}
            accessibilityLabel={t('profiles.deleteLabel', { name })}
            onPress={startDeleting}
            style={styles.rowAction}
            testID={`profile-${profile.id}-delete`}
          />
        </View>
      )}
      {child && profile.picture && mode === 'edit' && (
        <ChildForm
          nativeID={`profile-${profile.id}`}
          nameLabel={t('profiles.newName', { name })}
          initial={{ name: profile.name, picture: profile.picture }}
          submitLabel={t('profiles.save')}
          submittingLabel={t('profiles.saving')}
          onSubmit={(input) => updateChild(profile.id, input)}
          onDone={onChanged}
          onCancel={close}
        />
      )}
      {child && mode === 'delete' && (
        <DeleteConfirmation profile={profile} onKeep={keep} onDeleted={() => onDeleted(name)} />
      )}
    </View>
  );
}

/** Hands the device to this child: home then shows the child's own learning. */
function HandToChild({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState<Extract<ChildSessionResult, { ok: false }>['error'] | null>(null);

  async function start() {
    setSwitching(true);
    setError(null);
    const result = await startChildSession(profile.id);
    if (result.ok) {
      router.dismissTo('/');
      return;
    }
    setSwitching(false);
    setError(result.error);
  }

  return (
    <>
      <ActionButton
        kind="secondary"
        label={switching ? t('profiles.switching') : t('profiles.switch')}
        accessibilityLabel={t('profiles.switchLabel', { name: profile.name })}
        loading={switching}
        onPress={start}
        testID={`profile-${profile.id}-switch`}
      />
      {error && <FormError message={t(`profiles.error.${error}`)} />}
    </>
  );
}

function DeleteConfirmation({ profile, onKeep, onDeleted }: { profile: Profile; onKeep: () => void; onDeleted: () => void }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<ProfileError | null>(null);
  const keepButton = useRef<PressableInstance>(null);

  // Focus starts on the safe choice, not on the deletion.
  useEffect(() => moveFocus(keepButton.current), []);

  async function confirm() {
    setDeleting(true);
    setError(null);
    const result = await deleteChild(profile.id);
    setDeleting(false);
    if (result.ok) onDeleted();
    else setError(result.error);
  }

  return (
    <View style={styles.form}>
      <ThemedText role="alert">{t('profiles.deleteWarning', { name: profile.name })}</ThemedText>
      {error && <FormError message={t(`profiles.error.${error.code}`)} />}
      <ActionButton
        kind="danger"
        label={deleting ? t('profiles.deleting') : t('profiles.deleteConfirm')}
        loading={deleting}
        onPress={confirm}
        testID={`profile-${profile.id}-confirm-delete`}
      />
      <ActionButton
        ref={keepButton}
        kind="secondary"
        label={t('profiles.keep')}
        onPress={onKeep}
        testID={`profile-${profile.id}-keep`}
      />
    </View>
  );
}

function SignedOut() {
  return (
    <EmptyState picture={illustrations.noChildren} title={t('profiles.signedOutTitle')} hint={t('profiles.signedOut')}>
      <Link href="/account" asChild>
        <ActionButton label={t('profiles.signIn')} />
      </Link>
    </EmptyState>
  );
}

function Profiles({ profiles, onChanged }: { profiles: Profile[]; onChanged: () => void }) {
  const summaries = useSummaries(profiles);
  const [open, setOpen] = useState<{ id: string; mode: RowMode } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const children = profiles.filter((profile) => profile.kind === 'child');
  // After a deletion the row is gone; focus goes to adding a profile once the add form is there.
  // Its nickname rather than its button: the button is disabled while the nickname is empty,
  // and a disabled button cannot take focus on web.
  const addName = useRef<TextInputInstance>(null);
  const [focusAdd, setFocusAdd] = useState(false);

  useEffect(() => {
    if (!focusAdd || !addName.current) return;
    setFocusAdd(false);
    moveFocus(addName.current);
  }, [focusAdd, profiles]);

  const modeOf = (id: string): RowMode => (open?.id === id ? open.mode : 'view');

  function openRow(id: string, mode: RowMode) {
    setNotice(null);
    setOpen(mode === 'view' ? null : { id, mode });
  }

  function changed() {
    setOpen(null);
    onChanged();
  }

  return (
    <>
      <View style={styles.section}>
        <IconHeading icon={Users} title={t('profiles.learners')} level={2} />
        {notice && <Notice icon={CircleCheck} hue="success" role="status" message={notice} />}
        {profiles.map((profile) => (
          <ProfileRow
            key={profile.id}
            profile={profile}
            summary={summaries[profile.id]}
            mode={modeOf(profile.id)}
            onMode={(mode) => openRow(profile.id, mode)}
            onChanged={changed}
            onDeleted={(name) => {
              setNotice(t('profiles.deleted', { name }));
              setFocusAdd(true);
              changed();
            }}
          />
        ))}
        {children.length === 0 && (
          <EmptyState
            picture={illustrations.noChildren}
            title={t('profiles.noChildren')}
            level={3}
            hint={t('profiles.noChildrenHint')}
          />
        )}
      </View>
      <View style={styles.section}>
        <IconHeading icon={UserPlus} title={t('profiles.addHeading')} level={2} />
        {children.length >= MAX_CHILDREN ? (
          <Notice icon={Info} hue="ink" message={t('profiles.full')} />
        ) : (
          <ChildForm
            nativeID="profile-new"
            nameLabel={t('profiles.name')}
            initial={{ name: '', picture: PROFILE_PICTURES[0] }}
            submitLabel={t('profiles.add')}
            submittingLabel={t('profiles.adding')}
            clearOnSuccess
            nameRef={addName}
            onSubmit={(input) => {
              setNotice(null);
              return addChild(input);
            }}
            onDone={changed}
          />
        )}
      </View>
    </>
  );
}

export default function ProfilesScreen() {
  const theme = useTheme();
  const [account, setAccount] = useAccount();
  const learner = useLearner();
  // A session the server no longer knows comes back signed out, and the screen says so.
  const reload = () => loadAccount().then(setAccount, () => setAccount({ status: 'signedOut' }));

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: t('profiles.title') }} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.column}>
          <BackLink href="/account" label={t('profiles.back')} />
          <View style={styles.section}>
            <IconHeading icon={House} title={t('profiles.title')} level={1} />
            <ThemedText>{t('profiles.intro')}</ThemedText>
          </View>
          {learner.status === 'loading' || account.status === 'loading' ? (
            <ThemedText>{t('profiles.loading')}</ThemedText>
          ) : learner.child ? (
            <ParentGate child={learner.child} />
          ) : account.status === 'signedOut' ? (
            <SignedOut />
          ) : (
            <Profiles profiles={account.profiles} onChanged={reload} />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: 'center' },
  column: {
    width: '100%',
    maxWidth: MaxContentWidth.narrow,
    paddingHorizontal: Space.xl,
    paddingVertical: Space.xxxl,
    gap: Space.xxl,
  },
  section: { gap: Space.lg },
  form: { gap: Space.lg },
  // A grouped row on the page background, so its white buttons and fields stand out.
  row: {
    borderWidth: Border,
    borderRadius: Radius.card,
    padding: Space.lg,
    gap: Space.lg,
  },
  rowHeader: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  avatar: {
    width: AVATAR_DISC,
    height: AVATAR_DISC,
    borderRadius: Radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1, minWidth: 0, gap: Space.xs },
  rowActions: { flexDirection: 'row', gap: Space.md },
  rowAction: { flex: 1 },
});
