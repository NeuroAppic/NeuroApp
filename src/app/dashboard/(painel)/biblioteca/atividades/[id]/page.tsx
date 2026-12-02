import { redirect } from "next/navigation";
import { ActivityEditor } from "@/features/dashboard/library/activity-editor";
import { getStaffSession } from "@/lib/auth/dal";

export const metadata = { title: "Atividade · Biblioteca" };

export default async function AtividadeEditorPage({ params }: PageProps<"/dashboard/biblioteca/atividades/[id]">) {
  const session = await getStaffSession();
  if (!session?.canManageLibrary) redirect("/dashboard");
  const { id } = await params;
  if (id !== "novo" && !/^[0-9a-f-]{36}$/i.test(id)) redirect("/dashboard/biblioteca");
  return <ActivityEditor key={id} id={id === "novo" ? null : id} />;
}
