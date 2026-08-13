import * as React from 'react';
import { Text } from '@react-email/components';
import { EmailLayout, headingStyle, textStyle } from './email-layout';

export interface ClientWelcomeEmailProps {
  name: string;
  email: string;
  loginUrl: string;
}

export function subject(): string {
  return 'Bem-vindo(a) ao Portal do Cliente Greenbush';
}

export default function ClientWelcomeEmail({
  name,
  email,
  loginUrl,
}: ClientWelcomeEmailProps) {
  return (
    <EmailLayout previewText={`Bem-vindo(a) ao Portal do Cliente Greenbush, ${name}`}>
      <Text style={headingStyle}>Bem-vindo(a), {name}.</Text>
      <Text style={textStyle}>
        A sua conta de acesso ao Portal do Cliente Greenbush foi criada com sucesso.
        Através do portal poderá acompanhar os seus projectos, consultar facturas e
        manter os seus dados de contacto actualizados.
      </Text>
      <Text style={textStyle}>
        Enviámos-lhe um e-mail adicional para <strong>{email}</strong> contendo uma
        palavra-passe temporária para o seu primeiro acesso ao portal.
      </Text>
    </EmailLayout>
  );
}
