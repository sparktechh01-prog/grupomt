import * as React from 'react';
import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Img,
  Preview,
  Section,
  Text,
  Row,
  Column,
  Link,
} from '@react-email/components';

export const BRAND = {
  primary: '#1a472a',
  primaryLight: '#e8f0ed',
  primaryDark: '#0d2b1a',
  primaryMuted: '#5a7d6a',
  accent: '#c8a86e',
  accentLight: '#f5efe4',
  gold: '#b8943c',
  foreground: '#1a1a1a',
  muted: '#6b7a73',
  mutedLight: '#a0b0a8',
  border: '#e5e9e7',
  borderLight: '#eef2f0',
  background: '#f7f9f8',
  cardBg: '#ffffff',
  shadow: '0 4px 30px rgba(26, 71, 42, 0.06), 0 1px 8px rgba(26, 71, 42, 0.04)',
  shadowHover: '0 8px 48px rgba(26, 71, 42, 0.10), 0 2px 12px rgba(26, 71, 42, 0.06)',
};

const FONT_STACK =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Times New Roman", Georgia, serif';

interface EmailLayoutProps {
  previewText: string;
  children: React.ReactNode;
}

export function EmailLayout({ previewText, children }: EmailLayoutProps) {
  return (
    <Html lang="pt">
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta httpEquiv="Content-Type" content="text/html; charset=UTF-8" />
      </Head>
      <Preview>{previewText}</Preview>
      <Body
        style={{
          backgroundColor: BRAND.background,
          margin: 0,
          padding: '48px 16px',
          fontFamily: FONT_STACK,
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
        }}
      >
        <Container style={{ maxWidth: 600, margin: '0 auto' }}>
          {/* Card principal */}
          <Container
            style={{
              backgroundColor: BRAND.cardBg,
              borderRadius: 16,
              overflow: 'hidden',
              boxShadow: BRAND.shadow,
              border: `1px solid ${BRAND.border}`,
            }}
          >
            {/* Linha decorativa superior - fina e elegante */}
            <Section
              style={{
                background: `linear-gradient(90deg, ${BRAND.primary} 0%, ${BRAND.accent} 50%, ${BRAND.primary} 100%)`,
                padding: '2px 0',
                fontSize: 0,
                lineHeight: 0,
              }}
            >
              &nbsp;
            </Section>

            {/* Logo centralizado */}
            <Section style={{ textAlign: 'center', padding: '32px 0 0 0' }}>
              <Img
                src="cid:greenbush-logo"
                height="40"
                alt="Greenbush Productions"
                style={{
                  display: 'inline-block',
                  height: '40px',
                  marginBottom: '8px',
                }}
              />
              <Text
                style={{
                  color: BRAND.mutedLight,
                  fontSize: 12,
                  letterSpacing: '0.15em',
                  textTransform: 'uppercase',
                  margin: 0,
                  fontWeight: 300,
                }}
              >
                Eventos &amp; Branding
              </Text>
            </Section>

            {/* Conteúdo */}
            <Section style={{ padding: '32px 48px 40px' }}>{children}</Section>

            <Hr
              style={{
                border: 'none',
                borderTop: `1px solid ${BRAND.border}`,
                margin: 0,
              }}
            />

            {/* Footer */}
            <Section
              style={{
                padding: '24px 48px 32px',
                backgroundColor: '#fafbfa',
              }}
            >
              <Row>
                <Column>
                  <Text
                    style={{
                      color: BRAND.mutedLight,
                      fontSize: 12,
                      margin: 0,
                      lineHeight: '20px',
                      textAlign: 'center',
                    }}
                  >
                    <span style={{ color: BRAND.primary, fontWeight: 500 }}>
                      Greenbush Productions
                    </span>
                    {' — '}
                    <span style={{ color: BRAND.mutedLight }}>
                      Este é um e-mail automático. Por favor, não responda.
                    </span>
                  </Text>
                </Column>
              </Row>
              <Row style={{ marginTop: 12 }}>
                <Column style={{ textAlign: 'center' }}>
                  <Link
                    href="#"
                    style={{
                      color: BRAND.mutedLight,
                      fontSize: 11,
                      textDecoration: 'none',
                      margin: '0 12px',
                      borderRight: `1px solid ${BRAND.border}`,
                      paddingRight: '12px',
                    }}
                  >
                    Ajuda
                  </Link>
                  <Link
                    href="#"
                    style={{
                      color: BRAND.mutedLight,
                      fontSize: 11,
                      textDecoration: 'none',
                      margin: '0 12px',
                      borderRight: `1px solid ${BRAND.border}`,
                      paddingRight: '12px',
                    }}
                  >
                    Política de Privacidade
                  </Link>
                  <Link
                    href="#"
                    style={{
                      color: BRAND.mutedLight,
                      fontSize: 11,
                      textDecoration: 'none',
                      margin: '0 12px',
                    }}
                  >
                    Contacto
                  </Link>
                </Column>
              </Row>
            </Section>
          </Container>

          {/* Rodapé externo */}
          <Container style={{ marginTop: 24, textAlign: 'center' }}>
            <Text
              style={{
                color: BRAND.mutedLight,
                fontSize: 11,
                margin: '0 0 4px 0',
                lineHeight: '20px',
              }}
            >
              © {new Date().getFullYear()} Greenbush Productions
            </Text>
            <Text
              style={{
                color: '#c8d0cc',
                fontSize: 10,
                margin: 0,
                lineHeight: '18px',
              }}
            >
              Todos os direitos reservados
            </Text>
          </Container>
        </Container>
      </Body>
    </Html>
  );
}

// === BOTÕES CENTRALIZADOS ===

export const buttonBase: React.CSSProperties = {
  display: 'inline-block',
  padding: '14px 40px',
  borderRadius: 8,
  fontSize: 14,
  fontWeight: 500,
  textDecoration: 'none',
  textAlign: 'center',
  letterSpacing: '0.02em',
  transition: 'all 0.3s ease',
  cursor: 'pointer',
};

export const buttonPrimary: React.CSSProperties = {
  ...buttonBase,
  backgroundColor: BRAND.primary,
  color: '#ffffff',
  boxShadow: '0 4px 16px rgba(26, 71, 42, 0.20)',
};

export const buttonStyle: React.CSSProperties = buttonPrimary;

export const buttonSecondary: React.CSSProperties = {
  ...buttonBase,
  backgroundColor: 'transparent',
  color: BRAND.primary,
  border: `1.5px solid ${BRAND.primary}`,
};

export const buttonGold: React.CSSProperties = {
  ...buttonBase,
  backgroundColor: BRAND.gold,
  color: '#ffffff',
  boxShadow: '0 4px 16px rgba(184, 148, 60, 0.25)',
};

export const buttonOutlineGold: React.CSSProperties = {
  ...buttonBase,
  backgroundColor: 'transparent',
  color: BRAND.gold,
  border: `1.5px solid ${BRAND.gold}`,
};

// Container centralizado para botões
export const buttonContainer: React.CSSProperties = {
  textAlign: 'center',
  marginTop: 24,
  marginBottom: 8,
};

// === TIPOGRAFIA PREMIUM ===

export const headingStyle: React.CSSProperties = {
  color: BRAND.foreground,
  fontSize: 24,
  fontWeight: 400,
  margin: '0 0 12px 0',
  letterSpacing: '-0.02em',
  lineHeight: '1.3',
  fontFamily: '"Times New Roman", Georgia, serif',
};

export const headingAccent: React.CSSProperties = {
  ...headingStyle,
  color: BRAND.gold,
  fontWeight: 500,
};

export const headingSubStyle: React.CSSProperties = {
  color: BRAND.muted,
  fontSize: 16,
  fontWeight: 300,
  margin: '0 0 28px 0',
  lineHeight: '1.6',
};

export const textStyle: React.CSSProperties = {
  color: BRAND.foreground,
  fontSize: 15,
  lineHeight: '26px',
  margin: '0 0 16px 0',
  fontWeight: 300,
};

export const textPremium: React.CSSProperties = {
  ...textStyle,
  color: BRAND.primaryMuted,
  fontSize: 14,
  letterSpacing: '0.01em',
};

export const textSmallStyle: React.CSSProperties = {
  color: BRAND.muted,
  fontSize: 13,
  lineHeight: '22px',
  margin: '0 0 12px 0',
};

export const labelStyle: React.CSSProperties = {
  color: BRAND.muted,
  fontSize: 10,
  textTransform: 'uppercase',
  letterSpacing: '0.12em',
  fontWeight: 400,
  margin: '0 0 6px 0',
};

// === CARDS E DIVISÓRIAS ===

export const cardStyle: React.CSSProperties = {
  backgroundColor: BRAND.background,
  borderRadius: 12,
  padding: '20px 24px',
  marginBottom: 20,
  border: `1px solid ${BRAND.borderLight}`,
};

export const cardGoldStyle: React.CSSProperties = {
  ...cardStyle,
  backgroundColor: BRAND.accentLight,
  borderColor: BRAND.gold,
  borderWidth: 2,
};

export const dividerGold: React.CSSProperties = {
  border: 'none',
  borderTop: `1px solid ${BRAND.gold}`,
  margin: '32px 0',
  opacity: 0.3,
};

export const dividerStyle: React.CSSProperties = {
  border: 'none',
  borderTop: `1px solid ${BRAND.border}`,
  margin: '24px 0',
};

// === TABELAS ===

export const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
  marginTop: 8,
  marginBottom: 20,
};

export const thStyle: React.CSSProperties = {
  textAlign: 'left',
  fontSize: 10,
  fontWeight: 400,
  color: BRAND.muted,
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
  borderBottom: `1px solid ${BRAND.border}`,
  padding: '8px 12px',
  backgroundColor: BRAND.background,
};

export const tdStyle: React.CSSProperties = {
  fontSize: 14,
  color: BRAND.foreground,
  borderBottom: `1px solid ${BRAND.border}`,
  padding: '12px 12px',
  fontWeight: 300,
};

export const tdTotalStyle: React.CSSProperties = {
  ...tdStyle,
  fontWeight: 500,
  borderBottom: 'none',
  paddingTop: 16,
};

// === UTILITÁRIOS ===

export function formatMzn(value: number): string {
  try {
    return new Intl.NumberFormat('pt-MZ', {
      style: 'currency',
      currency: 'MZN',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} MZN`;
  }
}

export function formatDate(date: Date | string): string {
  try {
    const d = typeof date === 'string' ? new Date(date) : date;
    return new Intl.DateTimeFormat('pt-MZ', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(d);
  } catch {
    return String(date);
  }
}

// === COMPONENTES ===

export function ButtonContainer({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div style={buttonContainer}>{children}</div>;
}

export function PremiumDivider() {
  return <Hr style={dividerGold} />;
}

export function InfoRow({
  label,
  value,
  highlight = false,
  gold = false,
}: {
  label: string;
  value: React.ReactNode;
  highlight?: boolean;
  gold?: boolean;
}) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        padding: '10px 0',
        borderBottom: `1px solid ${BRAND.border}`,
        ...(highlight && {
          backgroundColor: BRAND.primaryLight,
          margin: '0 -12px',
          padding: '10px 12px',
          borderRadius: 6,
          borderBottom: 'none',
        }),
        ...(gold && {
          backgroundColor: BRAND.accentLight,
          margin: '0 -12px',
          padding: '10px 12px',
          borderRadius: 6,
          borderBottom: 'none',
        }),
      }}
    >
      <span
        style={{
          color: BRAND.muted,
          fontSize: 13,
          fontWeight: 300,
        }}
      >
        {label}
      </span>
      <span
        style={{
          color: gold ? BRAND.gold : highlight ? BRAND.primary : BRAND.foreground,
          fontWeight: gold ? 500 : highlight ? 500 : 400,
          fontSize: 14,
        }}
      >
        {value}
      </span>
    </div>
  );
}

export function Badge({
  children,
  variant = 'default',
}: {
  children: React.ReactNode;
  variant?: 'default' | 'primary' | 'gold' | 'light';
}) {
  const colors = {
    default: { bg: '#f1f4f2', text: BRAND.muted },
    primary: { bg: BRAND.primaryLight, text: BRAND.primary },
    gold: { bg: BRAND.accentLight, text: BRAND.gold },
    light: { bg: '#ffffff', text: BRAND.mutedLight, border: BRAND.border },
  };

  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 14px',
        borderRadius: 20,
        fontSize: 11,
        fontWeight: 400,
        letterSpacing: '0.03em',
        backgroundColor: colors[variant].bg,
        color: colors[variant].text,
        ...(variant === 'light' && {
          border: `1px solid ${colors[variant].border}`,
        }),
      }}
    >
      {children}
    </span>
  );
}