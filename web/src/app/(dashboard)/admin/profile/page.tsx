"use client";

import { KeyRound, Loader2, Save, User } from "lucide-react";
import { useEffect, useState } from "react";
import {
  changeMyPassword,
  getMe,
  ROLE_LABEL,
  type User as UserType,
  updateMyProfile,
} from "@/lib/users-api";

// ── Secção ─────────────────────────────────────────────────────────────────

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-5">
      <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">
        {title}
      </h2>
      {children}
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  /** `id` do controlo. Sem ele a etiqueta não fica associada — ver FieldLabel. */
  htmlFor?: string;
  children: React.ReactNode;
}) {
  const cls = "block text-xs font-medium text-slate-500";
  return (
    <div className="space-y-1.5">
      {htmlFor ? (
        <label className={cls} htmlFor={htmlFor}>
          {label}
        </label>
      ) : (
        <span className={cls}>{label}</span>
      )}
      {children}
    </div>
  );
}

const inputCls =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 disabled:bg-slate-50 disabled:text-slate-400";

// ── Página ─────────────────────────────────────────────────────────────────

export default function ProfilePage() {
  const [user, setUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(true);

  // Formulário de perfil
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [functionalArea, setFunctionalArea] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  // Formulário de senha
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  useEffect(() => {
    getMe()
      .then((u) => {
        setUser(u);
        setName(u.name);
        setPhone(u.phone ?? "");
        setFunctionalArea(u.functionalArea ?? "");
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const updated = await updateMyProfile({
        name: name.trim() || undefined,
        phone: phone.trim() || undefined,
        functionalArea: functionalArea.trim() || undefined,
      });
      setUser(updated);
      setProfileMsg({ ok: true, text: "Perfil actualizado com sucesso." });
    } catch (err) {
      setProfileMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Erro ao guardar.",
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setPwdMsg({ ok: false, text: "As palavras-passe não coincidem." });
      return;
    }
    if (newPassword.length < 8) {
      setPwdMsg({
        ok: false,
        text: "A nova palavra-passe deve ter pelo menos 8 caracteres.",
      });
      return;
    }
    setSavingPwd(true);
    setPwdMsg(null);
    try {
      await changeMyPassword({ currentPassword, newPassword });
      setPwdMsg({ ok: true, text: "Palavra-passe alterada com sucesso." });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPwdMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Erro ao alterar.",
      });
    } finally {
      setSavingPwd(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32 text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <p className="py-16 text-center text-sm text-red-500">
        Erro ao carregar perfil.
      </p>
    );
  }

  return (
    <div className="space-y-6 max-w-full">
      {/* Cabeçalho */}
      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <User className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{user.name}</h1>
          <p className="text-sm text-slate-500">{ROLE_LABEL[user.role]}</p>
        </div>
      </div>

      {/* Informações da conta (read-only) */}
      <Section title="Conta">
        <div className="grid grid-cols-2 gap-4">
          <Field label="E-mail">
            <input className={inputCls} value={user.email} disabled />
          </Field>
          <Field label="Função">
            <input
              className={inputCls}
              value={ROLE_LABEL[user.role]}
              disabled
            />
          </Field>
        </div>
      </Section>

      {/* Informações pessoais (editável) */}
      <Section title="Informações pessoais">
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <Field label="Nome completo">
            <input
              className={inputCls}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="O seu nome"
              required
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Telefone">
              <input
                className={inputCls}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+258 84 000 0000"
              />
            </Field>
            <Field label="Área funcional">
              <input
                className={inputCls}
                value={functionalArea}
                onChange={(e) => setFunctionalArea(e.target.value)}
                placeholder="ex: Operações, Vendas…"
              />
            </Field>
          </div>

          {profileMsg && (
            <p
              className={`text-sm ${profileMsg.ok ? "text-emerald-600" : "text-red-500"}`}
            >
              {profileMsg.text}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="flex items-center gap-2 rounded-xl bg-primary px-5 h-10 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60 transition-colors"
            >
              {savingProfile ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Guardar alterações
            </button>
          </div>
        </form>
      </Section>

      {/* Alterar palavra-passe */}
      <Section title="Alterar palavra-passe">
        <form onSubmit={handleChangePassword} className="space-y-4">
          <Field label="Palavra-passe actual">
            <input
              type="password"
              className={inputCls}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Nova palavra-passe">
              <input
                type="password"
                className={inputCls}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </Field>
            <Field label="Confirmar nova palavra-passe">
              <input
                type="password"
                className={inputCls}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </Field>
          </div>

          {pwdMsg && (
            <p
              className={`text-sm ${pwdMsg.ok ? "text-emerald-600" : "text-red-500"}`}
            >
              {pwdMsg.text}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingPwd}
              className="flex items-center gap-2 rounded-xl bg-slate-800 px-5 h-10 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60 transition-colors"
            >
              {savingPwd ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              Alterar palavra-passe
            </button>
          </div>
        </form>
      </Section>
    </div>
  );
}
