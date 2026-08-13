import * as React from 'react';
import { Section, Text } from '@react-email/components';
import {
  BRAND,
  EmailLayout,
  buttonStyle,
  headingStyle,
  textStyle,
} from './email-layout';

export interface InitialPasswordEmailProps {
  name: string;
  email: string;
  temporaryPassword: string;
  loginUrl: string;
}

export function subject(): string {
  return 'A sua palavra-passe de acesso — Greenbush';
}

export default function InitialPasswordEmail({
  name,
  email,
  temporaryPassword,
  loginUrl,
}: InitialPasswordEmailProps) {
  return (
    <EmailLayout previewText={`Palavra-passe temporária de acesso para ${name}`}>
      <Text style={headingStyle}>Olá, {name}.</Text>
      <Text style={textStyle}>
        A sua conta na plataforma Greenbush foi criada com sucesso. Utilize a palavra-passe
        temporária abaixo para iniciar sessão — por motivos de segurança, ser-lhe-á solicitado
        que defina uma nova palavra-passe imediatamente após o acesso.
      </Text>
      <Section
        style={{
          backgroundColor: BRAND.primaryLight,
          border: `1px solid ${BRAND.borderLight}`,
          borderRadius: 8,
          padding: '20px 24px',
          margin: '24px 0',
        }}
      >
        <Text style={{ ...textStyle, margin: 0, color: BRAND.muted, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          E-mail de acesso
        </Text>
        <Text style={{ ...textStyle, margin: '4px 0 16px', fontWeight: 700, fontSize: 15 }}>
          {email}
        </Text>
        <Text style={{ ...textStyle, margin: 0, color: BRAND.muted, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Palavra-passe temporária
        </Text>
        <Text
          style={{
            ...textStyle,
            margin: '4px 0 0',
            fontWeight: 700,
            fontSize: 20,
            letterSpacing: '0.08em',
            color: BRAND.primaryDark,
          }}
        >
          {temporaryPassword}
        </Text>
      </Section>
      <Text style={{ ...textStyle, color: BRAND.muted, fontSize: 13, marginBottom: 24 }}>
        Nota: Esta palavra-passe temporária é de uso único e expira após o primeiro início de sessão.
      </Text>
      <div style={{ textAlign: 'center', marginBottom: 8 }}>
        <a href={loginUrl} style={buttonStyle}>
          Iniciar sessão
        </a>
      </div>
    </EmailLayout>
  );
}
