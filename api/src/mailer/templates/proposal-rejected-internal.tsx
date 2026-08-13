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

export interface ProposalRejectedInternalEmailProps {
  ownerName: string;
  proposalCode: string;
  proposalTitle: string;
  clientName: string;
  rejectionReason: string;
  proposalUrl: string;
}

export function subject({
  proposalCode,
}: ProposalRejectedInternalEmailProps): string {
  return `Proposta rejeitada — ${proposalCode}`;
}

export default function ProposalRejectedInternalEmail({
  ownerName,
  proposalCode,
  proposalTitle,
  clientName,
  rejectionReason,
  proposalUrl,
}: ProposalRejectedInternalEmailProps) {
  return (
    <EmailLayout previewText={`A proposta ${proposalCode} foi rejeitada pelo cliente`}>
      <Text style={headingStyle}>Olá, {ownerName}.</Text>
      <Text style={textStyle}>
        O cliente <strong>{clientName}</strong> rejeitou a proposta abaixo. Reveja o
        motivo indicado e, se aplicável, prepare uma nova versão.
      </Text>
      <Section
        style={{
          backgroundColor: '#fef2f2',
          border: '1px solid #fecaca',
          borderRadius: 8,
          padding: '20px 24px',
          margin: '24px 0',
        }}
      >
        <Text style={{ ...labelStyle, margin: 0 }}>Proposta</Text>
        <Text style={{ ...textStyle, margin: '4px 0 16px', fontWeight: 700, fontSize: 15 }}>
          {proposalCode} — {proposalTitle}
        </Text>
        <Text style={{ ...labelStyle, margin: 0 }}>Motivo da rejeição</Text>
        <Text style={{ ...textStyle, margin: '4px 0 0' }}>{rejectionReason}</Text>
      </Section>
      <div style={{ marginBottom: 8 }}>
        <a href={proposalUrl} style={{ ...buttonStyle, backgroundColor: BRAND.primaryDark }}>
          Ver proposta
        </a>
      </div>
    </EmailLayout>
  );
}
