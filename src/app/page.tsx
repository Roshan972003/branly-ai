import { getStore } from "@/db/store";
import { Workspace } from "@/components/Workspace";

export const dynamic = "force-dynamic";

export default async function Page() {
  const snapshot = await getStore().getSnapshot();
  return <Workspace initial={snapshot} />;
}
