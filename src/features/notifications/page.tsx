import { NotificationsHeader } from "./components/notifications-header";

import { NotificationsStats } from "./components/notifications-stats";
import { NotificationsToolbar } from "./components/notifications-toolbar";
import { NotificationsList } from "./components/notifications-list";
import { NotificationsAutoRead } from "./components/notifications-auto-read";

export function StudentNotificationsPage() {
  return (
    <div className="flex flex-1 flex-col">
      <NotificationsAutoRead />

      <main className="app-container flex flex-1 flex-col gap-8 py-10">
        <NotificationsHeader />
        <NotificationsStats />
        <NotificationsToolbar />
        <NotificationsList />
      </main>
    </div>
  );
}