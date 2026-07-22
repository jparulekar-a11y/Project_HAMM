import { MonitorDisplay } from "@/components/MonitorDisplay";
import { MonitorProvider } from "@/lib/monitor-context";

export default function MonitorPage() {
  return (
    <main className="monitor-page">
      <MonitorProvider>
        <MonitorDisplay />
      </MonitorProvider>
    </main>
  );
}
