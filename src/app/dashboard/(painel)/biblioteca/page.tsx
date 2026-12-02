import { redirect } from "next/navigation";
import { LibraryManager, type LibraryTab } from "@/features/dashboard/library/library-manager";
import { getStaffSession } from "@/lib/auth/dal";

export const metadata = { title: "Biblioteca" };

/** Gerenciamento da Biblioteca: administradores e equipe com o papel "Biblioteca". */
export default async function BibliotecaAdminPage({ searchParams }: PageProps<"/dashboard/biblioteca">) {
  const session = await getStaffSession();
  if (!session?.canManageLibrary) redirect("/dashboard");
  const { aba } = await searchParams;
  const tab: LibraryTab = aba === "videos" || aba === "musicas" ? aba : "atividades";
  return <LibraryManager key={tab} tab={tab} />;
}
