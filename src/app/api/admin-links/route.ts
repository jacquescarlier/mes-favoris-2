import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function GET() {
  const isAdmin = cookies().get('admin_session')?.value === 'authenticated';

  if (!isAdmin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  const rawLinks = [
    {
      label: process.env.ADMIN_LINK_1_LABEL || 'Lien Admin 1',
      url: process.env.ADMIN_LINK_1_URL,
    },
    {
      label: process.env.ADMIN_LINK_2_LABEL || 'Lien Admin 2',
      url: process.env.ADMIN_LINK_2_URL,
    },
    {
      label: process.env.ADMIN_LINK_3_LABEL || 'Lien Admin 3',
      url: process.env.ADMIN_LINK_3_URL,
    },
  ];

  const links = rawLinks.filter((link) => Boolean(link.url));

  return NextResponse.json({ links });
}
