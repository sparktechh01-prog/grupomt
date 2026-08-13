"use client";

import { Activity, ClipboardList, DollarSign, UserCheck } from "lucide-react";
import { StatCard } from "./StatCard";

export function StatsRow() {
  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
      <StatCard
        icon={Activity}
        label="Projectos activos"
        value={12}
        sub="em execução"
        color="green"
        href="/dashboard/projectos"
      />
      <StatCard
        icon={DollarSign}
        label="Gasto total"
        value="1 250 000 MT"
        sub="este mês"
        color="amber"
        href="/dashboard/pedidos"
      />
      <StatCard
        icon={ClipboardList}
        label="Pedidos a aprovar"
        value={4}
        sub="aguardam decisão"
        color="purple"
        href="/dashboard/pedidos"
      />
      <StatCard
        icon={UserCheck}
        label="Utilizadores activos"
        value={28}
        sub="com acesso"
        color="blue"
        href="/dashboard"
      />
    </div>
  );
}
