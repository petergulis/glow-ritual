import { JournalEditor } from "@/components/journal-editor";

export default async function JournalEntryPage({ params }: PageProps<"/journal/[id]">) {
  const { id } = await params;
  return <JournalEditor id={id} />;
}
