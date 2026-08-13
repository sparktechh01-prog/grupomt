import * as React from 'react';
import { Text } from '@react-email/components';
import { ROLE_LABELS_PT } from '../role-labels';
import { EmailLayout, headingStyle, textStyle } from './email-layout';

export interface WelcomeEmailProps {
  name: string;
  email: string;
  role: string;
  loginUrl: string;
}

export function subject(): string {
  return 'Bem-vindo(a) à Greenbush';
}

export default function WelcomeEmail({
  name,
  email,
  role,
  loginUrl,
}: WelcomeEmailProps) {
  const roleLabel = ROLE_LABELS_PT[role] ?? role;
  return (
    <EmailLayout previewText={`Bem-vindo(a) à Greenbush, ${name}`}>
      <Text style={headingStyle}>Bem-vindo(a) à Greenbush, {name}.</Text>
      <Text style={textStyle}>
        A sua conta de acesso foi criada com sucesso na plataforma de gestão de eventos
        e branding da Greenbush, com o perfil de <strong>{roleLabel}</strong>.
      </Text>
      <Text style={textStyle}>
        Enviámos-lhe um e-mail adicional para <strong>{email}</strong> contendo uma
        palavra-passe temporária para o seu primeiro acesso à nossa plataforma.
      </Text>
    </EmailLayout>
  );
}
