export default function Loading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center p-8">
      <div className="flex flex-col items-center gap-3">
        <div
          className="h-9 w-9 animate-spin rounded-full border-2 border-arco/30 border-t-arco-light"
          aria-hidden
        />
        <p className="text-sm text-violet-200/70">Carregando…</p>
      </div>
    </div>
  );
}
