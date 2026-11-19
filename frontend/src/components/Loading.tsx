interface LoadingProps {
  message?: string;
}

export default function Loading({
  message = "Loading campus events...",
}: LoadingProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      <div className="relative w-12 h-12">
        <div className="w-12 h-12 rounded-full border-3 border-blue-100 border-t-blue-600 animate-spin"></div>
      </div>
      <p className="mt-4 text-sm font-medium text-slate-600 animate-pulse">
        {message}
      </p>
    </div>
  );
}
