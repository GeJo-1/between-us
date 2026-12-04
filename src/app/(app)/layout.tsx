import { BottomNav } from "@/components/bottom-nav";
import { BadgeSync } from "@/components/badge-sync";
import { NotificationListener } from "@/components/notification-listener";
import { PresenceBeat } from "@/components/presence-beat";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <NotificationListener />
      <BadgeSync />
      <PresenceBeat />
      <BottomNav />
    </>
  );
}