import { Link } from 'expo-router';

import { EmptyState } from '@/components/empty-state';
import { ActionButton } from '@/components/lesson/action-button';
import { t } from '@/i18n';
import { illustrations } from '@/pictures/illustrations';

/** A track, lesson or address that does not exist: says which, and leads home. */
export function NotFound({ title }: { title: string }) {
  return (
    <EmptyState picture={illustrations.notFound} title={title} level={1} hint={t('notFound.hint')}>
      <Link href="/" asChild>
        <ActionButton label={t('notFound.home')} testID="home" />
      </Link>
    </EmptyState>
  );
}
