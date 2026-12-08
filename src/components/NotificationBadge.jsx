/**
 * NotificationBadge — small red dot on the Driver tab
 * when a new task arrives.
 */
export default function NotificationBadge({ show, children }) {
  return (
    <div className="relative">
      {children}
      {show && (
        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-alert rounded-full ring-2 ring-white" />
      )}
    </div>
  );
}
