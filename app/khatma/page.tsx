import type { Metadata } from 'next';
import { KhatmaRoute } from '@/components/khatma/khatma-route';
import { getAdminDb } from '@/lib/firebase/admin';

const SITE_NAME = 'Quran Khatma';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}): Promise<Metadata> {
  const { id } = await searchParams;
  if (!id) {
    return { title: SITE_NAME };
  }

  try {
    const snapshot = await getAdminDb().collection('khatmas').doc(id).get();
    if (!snapshot.exists) {
      return { title: `Khatma not found · ${SITE_NAME}` };
    }

    const data = snapshot.data() as { deceasedName?: string; description?: string };
    const name = data.deceasedName?.trim() || 'A shared khatma';
    const title = `${name} · ${SITE_NAME}`;
    const description =
      data.description?.trim() ||
      `Join this Quran khatma in remembrance of ${name} and help complete all 30 juz together.`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        siteName: SITE_NAME,
        type: 'website',
      },
      twitter: {
        card: 'summary',
        title,
        description,
      },
    };
  } catch {
    return { title: SITE_NAME };
  }
}

export default function KhatmaPage() {
  return <KhatmaRoute />;
}
