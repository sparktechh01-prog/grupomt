import * as React from 'react';
import { Section, Text } from '@react-email/components';
import {
  BRAND,
  EmailLayout,
  buttonStyle,
  formatMzn,
  headingStyle,
  labelStyle,
  textStyle,
} from './email-layout';

export interface ProposalAcceptedInternalEmailProps {
  ownerName: string;
  proposalCode: string;
  proposalTitle: string;
  clientName: string;
  totalMzn: number;
  projectCode: string;
  projectUrl: string;
}

export function subject({
  proposalCode,
}: ProposalAcceptedInternalEmailProps): string {
  return `Proposta aceite — ${proposalCode}`;
}

export default function ProposalAcceptedInternalEmail({
  ownerName,
  proposalCode,
  proposalTitle,
  clientName,
  totalMzn,
  projectCode,
  projectUrl,
}: ProposalAcceptedInternalEmailProps) {
  return (
    <EmailLayout previewText={`A proposta ${proposalCode} foi aceite pelo cliente`}>
      <Text style={headingStyle}>Boas notícias, {ownerName}.</Text>
      <Text style={textStyle}>
        O cliente <strong>{clientName}</strong> aceitou a proposta abaixo. Um novo
        projecto foi criado automaticamente na plataforma.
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
        <Text style={{ ...labelStyle, margin: 0 }}>Proposta</Text>
        <Text style={{ ...textStyle, margin: '4px 0 16px', fontWeight: 700, fontSize: 15 }}>
          {proposalCode} — {proposalTitle}
        </Text>
        <Text style={{ ...labelStyle, margin: 0 }}>Valor total</Text>
        <Text
          style={{
            ...textStyle,
            margin: '4px 0 16px',
            fontWeight: 700,
            fontSize: 20,
            color: BRAND.primaryDark,
          }}
        >
          {formatMzn(totalMzn)}
        </Text>
        <Text style={{ ...labelStyle, margin: 0 }}>Novo projecto</Text>
        <Text style={{ ...textStyle, margin: '4px 0 0', fontWeight: 700, fontSize: 15 }}>
          {projectCode}
        </Text>
      </Section>
      <div style={{ marginBottom: 8 }}>
        <a href={projectUrl} style={buttonStyle}>
          Ver projecto
        </a>
      </div>
    </EmailLayout>
  );
}
