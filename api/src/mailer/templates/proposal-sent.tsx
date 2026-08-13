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

export interface ProposalSentEmailProps {
  clientName: string;
  proposalCode: string;
  proposalTitle: string;
  totalMzn: number;
  validUntil: string | null;
  eventDate: string | null;
  portalUrl: string;
}

export function subject({ proposalCode }: ProposalSentEmailProps): string {
  return `Nova proposta disponível — ${proposalCode}`;
}

export default function ProposalSentEmail({
  clientName,
  proposalCode,
  proposalTitle,
  totalMzn,
  validUntil,
  eventDate,
  portalUrl,
}: ProposalSentEmailProps) {
  return (
    <EmailLayout previewText={`A sua proposta ${proposalCode} está pronta para consulta`}>
      <Text style={headingStyle}>Olá, {clientName}.</Text>
      <Text style={textStyle}>
        Temos o prazer de lhe apresentar a proposta para o seu evento. Todos os
        detalhes técnicos e financeiros estão disponíveis no Portal do Cliente
        Greenbush.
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
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <tr>
              <td style={{ paddingBottom: 4 }}>
                <Text style={{ ...labelStyle, margin: 0 }}>Valor total</Text>
                <Text
                  style={{
                    ...textStyle,
                    margin: '4px 0 0',
                    fontWeight: 700,
                    fontSize: 20,
                    color: BRAND.primaryDark,
                  }}
                >
                  {formatMzn(totalMzn)}
                </Text>
              </td>
            </tr>
            {eventDate && (
              <tr>
                <td style={{ paddingTop: 12 }}>
                  <Text style={{ ...labelStyle, margin: 0 }}>Data do evento</Text>
                  <Text style={{ ...textStyle, margin: '2px 0 0' }}>{eventDate}</Text>
                </td>
              </tr>
            )}
            {validUntil && (
              <tr>
                <td style={{ paddingTop: 12 }}>
                  <Text style={{ ...labelStyle, margin: 0 }}>Válida até</Text>
                  <Text style={{ ...textStyle, margin: '2px 0 0' }}>{validUntil}</Text>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Section>
      <Text style={{ ...textStyle, color: BRAND.muted, fontSize: 13, marginBottom: 24 }}>
        Pode aceitar, solicitar ajustes ou esclarecer dúvidas directamente através do
        Portal do Cliente.
      </Text>
      <div style={{ marginBottom: 8 }}>
        <a href={portalUrl} style={buttonStyle}>
          Consultar proposta
        </a>
      </div>
    </EmailLayout>
  );
}
