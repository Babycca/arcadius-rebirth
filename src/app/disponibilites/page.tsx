import { PageShell, PageHeader } from "@/components/PageShell";
import DisponibilitesClient from "@/components/DisponibilitesClient";

export default function DisponibilitesPage() {
  return (
    <PageShell>
      <PageHeader title="Disponibilités" subtitle="La semaine type de chaque agent — valable tout le temps" />
      <DisponibilitesClient />
    </PageShell>
  );
}
