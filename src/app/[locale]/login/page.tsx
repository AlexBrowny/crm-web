import { getLocale, getTranslations } from "next-intl/server";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { FadeIn } from "@/components/motion/FadeIn";
import { LoginBackdrop } from "@/features/auth/LoginBackdrop";
import { LoginForm } from "@/features/auth/LoginForm";
import { redirect } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/session";

export default async function LoginPage() {
  // Уже вошедшего не держим на странице входа
  if (await getCurrentUser()) {
    redirect({ href: "/", locale: await getLocale() });
  }

  const t = await getTranslations("login");

  return (
    <div className="mx-auto grid min-h-screen max-w-[1400px] lg:grid-cols-[1.1fr_1fr]">
      <LoginBackdrop />
      <main className="relative flex items-center justify-center px-6 py-12">
        <div className="absolute top-5 right-5">
          <LanguageSwitcher />
        </div>
        <FadeIn
          delay={0.15}
          className="glass w-full max-w-md rounded-[2rem] p-8 sm:p-10"
        >
          <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
          <p className="mt-2 mb-8 text-sm text-slate-500">{t("subtitle")}</p>
          <LoginForm />
        </FadeIn>
      </main>
    </div>
  );
}
