import Loading from "@/components/Loading";

export default function GlobalLoading() {
  return (
    <div className="flex-1 flex items-center justify-center py-20">
      <Loading message="Loading Campus Events Portal..." />
    </div>
  );
}
