export function WarningBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="fixed top-0 inset-x-0 z-50 bg-red-600 text-white text-center text-sm font-medium py-2 px-4 shadow-md">
      {message}
    </div>
  );
}
