import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  const isAdmin = cookies().get('admin_session')?.value === 'authenticated';
  if (!isAdmin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  try {
    const id = Number(params.id);
    const { title, url, description, categoryId } = await request.json();

    if (!title || !url || !categoryId) {
      return NextResponse.json(
        { error: 'Champs obligatoires manquants' },
        { status: 400 }
      );
    }

    const updatedBookmark = await prisma.bookmark.update({
      where: { id },
      data: {
        title,
        url,
        description: description || null,
        categoryId: Number(categoryId),
      },
    });

    return NextResponse.json(updatedBookmark);
  } catch (error) {
    console.error('Erreur PUT /api/bookmarks/[id]:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour du favori' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const isAdmin = cookies().get('admin_session')?.value === 'authenticated';
  if (!isAdmin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  try {
    const id = Number(params.id);
    await prisma.bookmark.delete({
      where: { id },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Erreur DELETE /api/bookmarks/[id]:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la suppression du favori' },
      { status: 500 }
    );
  }
}
