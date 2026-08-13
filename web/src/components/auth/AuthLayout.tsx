"use client";

import Image from "next/image";

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 lg:flex-row lg:h-screen lg:overflow-hidden lg:bg-white">
      {/* Formulário */}
      <div className="flex min-h-screen lg:min-h-0 lg:w-1/2 items-center justify-center p-6 sm:p-10 lg:p-16 order-2 lg:order-1 lg:overflow-y-auto">
        <div className="w-full max-w-105 rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60 sm:p-8 lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none">
          {children}
        </div>
      </div>

      {/* Banner lateral (desktop) */}
      <div className="hidden lg:block lg:order-2 lg:w-1/2 lg:h-screen lg:shrink-0">
        <div className="relative h-full min-h-screen w-full overflow-hidden">
          {/* Imagem de fundo */}
          <Image
            src="/hero.png"
            alt="Greenbush hero"
            fill
            sizes="50vw"
            className="object-cover"
            quality={90}
            priority
          />
          {/* Overlay escuro */}
          <div className="absolute inset-0 bg-black/50" />

          {/* Conteúdo sobre a imagem */}
          <div className="relative z-10 flex flex-col justify-between h-full min-h-screen p-12 xl:p-16">
            <Image
              src="/greenbushlogo.png"
              alt="Greenbush"
              width={48}
              height={48}
              style={{ width: "48px", height: "auto" }}
              priority
            />

            <p className="text-xs text-white/40 uppercase tracking-widest">
              Greenbush
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
