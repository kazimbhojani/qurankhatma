'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { DraftStore } from '@/lib/data/draft-store';
import type { JuzRecord, LocalKhatmaDraft } from '@/lib/types';
import { KhatmaView } from '@/components/khatma/khatma-view';
import { AuthModal } from '@/components/ui/auth-modal';
import { useAuth } from '@/components/providers/auth-provider';
import { useToast } from '@/components/providers/toast-provider';
import { promoteDraftToCloud } from '@/lib/repositories/cloud-khatmas';
import { SiteHeader } from '@/components/ui/site-header';
import { SiteFooter } from '@/components/ui/site-footer';
import { Panel } from '@/components/ui/panel';
import { ConfirmModal } from '@/components/ui/confirm-modal';

export function DraftPageContent({ id }: { id: string }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, sessionState } = useAuth();
  const { pushToast } = useToast();
  const [store, setStore] = useState<DraftStore | null>(null);
  const [draft, setDraft] = useState<LocalKhatmaDraft | null>(null);
  const [promoting, setPromoting] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(searchParams.get('share') === '1');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    const nextStore = new DraftStore(window.localStorage);
    setStore(nextStore);
    const nextDraft = nextStore.getDraft(id);
    if (nextDraft) {
      setDraft(nextDraft);
      nextStore.markVisited(nextDraft.id);
    }
  }, [id]);

  const persistDraft = (nextDraft: LocalKhatmaDraft) => {
    if (!store) return;
    store.saveDraft(nextDraft);
    setDraft(nextDraft);
  };

  const promote = useMemo(
    () => async () => {
      if (!draft || !store || !user) return;
      setPromoting(true);
      try {
        const token = await user.getIdToken();
        const promoted = await promoteDraftToCloud({ draft, currentUser: user, token });
        store.deleteDraft(draft.id);
        pushToast({ tone: 'success', title: 'Draft promoted. Your shared khatma is now live.' });
        router.replace(`/khatma?id=${promoted.id}`);
      } catch (error) {
        pushToast({ tone: 'error', title: error instanceof Error ? error.message : 'Could not promote this draft.' });
      } finally {
        setPromoting(false);
      }
    },
    [draft, pushToast, router, store, user],
  );

  const handleDelete = () => {
    if (!draft || !store) return;
    setShowDeleteConfirm(true);
  };

  const performDelete = () => {
    if (!draft || !store) return;
    store.deleteDraft(draft.id);
    pushToast({ tone: 'success', title: 'Draft deleted.' });
    router.push('/');
  };

  useEffect(() => {
    const isShareMode = searchParams.get('share') === '1';
    if ((showAuthModal || isShareMode) && sessionState === 'organizer' && user && !promoting) {
      if (showAuthModal) setShowAuthModal(false);
      void promote();
    }
  }, [promote, promoting, searchParams, sessionState, showAuthModal, user]);

  if (!draft) {
    return (
      <main className="page-shell pb-0">
        <SiteHeader />
        <div className="mx-auto max-w-3xl px-4 md:px-6 pt-12">
          <Panel>
            <h1 className="font-[var(--font-heading)] text-5xl">Draft not found</h1>
            <p className="mt-3 text-muted">This local draft exists only in the browser where it was created.</p>
          </Panel>
        </div>
        <SiteFooter />
      </main>
    );
  }

  return (
    <main className="page-shell pb-0">
      <SiteHeader />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pt-12 md:px-6 md:pt-20">
        <KhatmaView
          title={draft.deceasedName}
          description={draft.description}
          targetDate={draft.targetDate}
          ownerLabel={draft.organizerName || draft.ownerLabel}
          mode="local"
          juz={draft.juz}
          viewerUid={user?.uid ?? 'local-owner'}
          isOrganizer={true}
          shareActionLabel="Share and publish"
          shareHint="Sharing this draft will ask you to sign in, then convert it into a cloud-backed khatma that updates live for everyone."
          busy={promoting}
          onShare={() => {
            if (sessionState === 'organizer' && user) {
              void promote();
              return;
            }
            setShowAuthModal(true);
          }}
          onClaim={(juzNumber, name) => {
            const nextJuz = draft.juz.map((record) =>
              record.juzNumber === juzNumber
                ? ({
                    ...record,
                    state: 'claimed',
                    participantUid: user?.uid ?? 'local-owner',
                    participantName: name || null,
                    claimedAt: new Date().toISOString(),
                    completedAt: null,
                  } as JuzRecord)
                : record,
            );
            persistDraft({ ...draft, juz: nextJuz });
          }}
          onComplete={(juzNumber) => {
            const nextJuz = draft.juz.map((record) =>
              record.juzNumber === juzNumber
                ? ({ ...record, state: 'completed', completedAt: new Date().toISOString() } as JuzRecord)
                : record,
            );
            persistDraft({ ...draft, juz: nextJuz });
          }}
          onUndo={(juzNumber) => {
            const nextJuz = draft.juz.map((record) =>
              record.juzNumber === juzNumber
                ? ({ ...record, state: 'claimed', completedAt: null } as JuzRecord)
                : record,
            );
            persistDraft({ ...draft, juz: nextJuz });
          }}
          onRelease={(juzNumber) => {
            const nextJuz = draft.juz.map((record) =>
              record.juzNumber === juzNumber
                ? ({ juzNumber, state: 'available' } as JuzRecord)
                : record,
            );
            persistDraft({ ...draft, juz: nextJuz });
          }}
          onOrganizerRelease={(juzNumber) => {
            const nextJuz = draft.juz.map((record) =>
              record.juzNumber === juzNumber
                ? ({ juzNumber, state: 'available' } as JuzRecord)
                : record,
            );
            persistDraft({ ...draft, juz: nextJuz });
          }}
          onSaveMeta={(payload) => {
            persistDraft({
              ...draft,
              deceasedName: payload.deceasedName,
              organizerName: payload.organizerName,
              description: payload.description,
              targetDate: payload.targetDate,
            });
            pushToast({ tone: 'success', title: 'Local draft details saved.' });
          }}
          onDelete={handleDelete}
        />
      </div>
      <SiteFooter />
      <AuthModal
        open={showAuthModal && sessionState !== 'organizer'}
        onClose={() => setShowAuthModal(false)}
        title="Sign in to publish"
        description="Your draft will stay on this browser until you publish it. Once signed in, we will convert it into a shared khatma."
        redirectPath={`/draft?id=${draft.id}&share=1`}
      />
      <ConfirmModal
        open={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={performDelete}
        title="Delete Draft"
        description="Are you sure you want to delete this local draft? This action cannot be undone."
      />
    </main>
  );
}
