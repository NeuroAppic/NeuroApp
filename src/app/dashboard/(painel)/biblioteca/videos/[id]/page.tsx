import { redirect } from "next/navigation";
import { MediaEditor } from "@/features/dashboard/library/media-editor";
import { getStaffSession } from "@/lib/auth/dal";

export const metadata = { title: "Vídeo · Biblioteca" };

export default async function MediaEditorPage({ params }: PageProps<"/dashboard/biblioteca/videos/[id]">) {
  const session = await getStaffSession();
  if (!session?.canManageLibrary) redirect("/dashboard");
  const { id } = await params;
  if (id !== "novo" && !/^[0-9a-f-]{36}$/i.test(id)) redirect("/dashboard/biblioteca?aba=videos");
  return <MediaEditor key={id} kind="video" id={id === "novo" ? null : id} />;
}
