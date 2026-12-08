/**
 * PhoneFrame — wraps mobile pages in a 390px phone-sized frame
 * when viewport is wide (desktop). On mobile, fills the screen.
 */
export default function PhoneFrame({ children }) {
  return (
    <div className="flex justify-center">
      <div className="w-full max-w-[390px] min-h-screen sm:min-h-[700px] sm:my-6 sm:rounded-[2rem] sm:border-8 sm:border-slate-800 sm:shadow-2xl overflow-hidden bg-surface">
        {children}
      </div>
    </div>
  );
}
