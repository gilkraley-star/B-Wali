import { prisma } from "../db";
import { deleteMedia } from "./media";
import { deletePhoto } from "./uploads";

/**
 * Supprime un compte et TOUTES ses données : messages privés, discussions, vocaux, photos,
 * inscriptions, étoiles… Tout ou rien (transaction) ; les fichiers ne sont effacés qu'une fois
 * la base à jour, pour ne jamais laisser un compte à moitié supprimé.
 */
export async function deleteAccount(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { photoUrl: true } });
  if (!user) return;

  const files = await prisma.$transaction(async (tx) => {
    const mine = { OR: [{ authorId: userId }, { post: { authorId: userId } }] };
    const media = await tx.forumComment.findMany({ where: { ...mine, mediaUrl: { not: null } }, select: { mediaUrl: true } });

    const convo = { conversation: { OR: [{ userId }, { proId: userId }] } };
    await tx.dmReport.deleteMany({ where: convo });
    await tx.directMessage.deleteMany({ where: convo });
    await tx.conversation.deleteMany({ where: { OR: [{ userId }, { proId: userId }] } });

    await tx.report.deleteMany({
      where: { OR: [{ reporterId: userId }, { post: { authorId: userId } }, { comment: mine }] },
    });
    await tx.forumReaction.deleteMany({ where: { userId } });
    await tx.forumComment.deleteMany({ where: mine });
    await tx.forumPost.deleteMany({ where: { authorId: userId } });

    await tx.enrollment.deleteMany({ where: { userId } });
    await tx.starEvent.deleteMany({ where: { userId } });
    await tx.gameLevel.deleteMany({ where: { userId } });
    // Cycle, symptômes, rappels et fiches gardées partent avec le compte (onDelete: Cascade).
    await tx.user.delete({ where: { id: userId } });
    return media.map((m) => m.mediaUrl);
  });

  files.forEach((url) => deleteMedia(url));
  deletePhoto(user.photoUrl);
}
