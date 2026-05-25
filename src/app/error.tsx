"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center bg-black p-8 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-400">
        Erro
      </p>
      <h1 className="mt-2 text-xl font-bold text-white">
        Não foi possível carregar esta página
      </h1>
      <p className="mt-2 max-w-md text-sm text-zinc-500">
        {error.message || "Erro interno. Tente recarregar."}
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-6 rounded-lg bg-lime-400 px-5 py-2.5 text-sm font-bold text-black hover:bg-lime-300"
      >
        Tentar novamente
      </button>
    </div>
  );
}
