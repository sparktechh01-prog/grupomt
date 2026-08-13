import * as React from 'react';
import { Section, Text } from '@react-email/components';
import {
  BRAND,
  EmailLayout,
  buttonStyle,
  headingStyle,
  labelStyle,
  textStyle,
} from './email-layout';

export interface ContractCelebrationEmailProps {
  clientName: string;
  projectName: string;
  projectCode: string;
  portalUrl: string;
}

export function subject({
  projectCode,
}: ContractCelebrationEmailProps): string {
  return `Parabéns pelo novo projecto — ${projectCode}`;
}

export default function ContractCelebrationEmail({
  clientName,
  projectName,
  projectCode,
  portalUrl,
}: ContractCelebrationEmailProps) {
  return (
    <EmailLayout previewText={`Parabéns pela celebração do contrato, ${clientName}`}>
      <Text style={headingStyle}>Parabéns, {clientName}.</Text>
      <Text style={textStyle}>
        É com grande satisfação que celebramos consigo este novo contrato. A equipa
        Greenbush está pronta para transformar o seu projecto num evento memorável.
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
        <Text style={{ ...labelStyle, margin: 0 }}>Projecto</Text>
        <Text style={{ ...textStyle, margin: '4px 0 0', fontWeight: 700, fontSize: 15 }}>
          {projectCode} — {projectName}
        </Text>
      </Section>
      <Text style={textStyle}>
        Pode acompanhar a evolução do seu projecto a qualquer momento através do
        Portal do Cliente.
      </Text>
      <div style={{ textAlign: 'center', marginBottom: 8 }}>
        <a href={portalUrl} style={buttonStyle}>
          Aceder ao portal
        </a>
      </div>
    </EmailLayout>
  );
}
