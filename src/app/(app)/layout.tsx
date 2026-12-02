import { BottomNav } from "@/components/bottom-nav";
import { NotificationListener } from "@/components/notification-listener";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <NotificationListener />
      <BottomNav />
    </>
  );
}