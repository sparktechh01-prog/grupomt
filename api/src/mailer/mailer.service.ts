import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { render } from '@react-email/render';
import * as path from 'path';
import * as React from 'react';
import type { ComponentType } from 'react';

import type { WelcomeEmailProps } from './templates/welcome';
import type { PasswordResetEmailProps } from './templates/password-reset';
import type { InitialPasswordEmailProps } from './templates/initial-password';
import type { ProposalSentEmailProps } from './templates/proposal-sent';
import type { ProposalAcceptedInternalEmailProps } from './templates/proposal-accepted-internal';
import type { ProposalRejectedInternalEmailProps } from './templates/proposal-rejected-internal';
import type { ClientWelcomeEmailProps } from './templates/client-welcome';
import type { ContractCelebrationEmailProps } from './templates/contract-celebration';

import WelcomeEmail, { subject as welcomeSubject } from './templates/welcome';
import PasswordResetEmail, {
  subject as passwordResetSubject,
} from './templates/password-reset';
import InitialPasswordEmail, {
  subject as initialPasswordSubject,
} from './templates/initial-password';
import ProposalSentEmail, {
  subject as proposalSentSubject,
} from './templates/proposal-sent';
import ProposalAcceptedInternalEmail, {
  subject as proposalAcceptedInternalSubject,
} from './templates/proposal-accepted-internal';
import ProposalRejectedInternalEmail, {
  subject as proposalRejectedInternalSubject,
} from './templates/proposal-rejected-internal';
import ClientWelcomeEmail, {
  subject as clientWelcomeSubject,
} from './templates/client-welcome';
import ContractCelebrationEmail, {
  subject as contractCelebrationSubject,
} from './templates/contract-celebration';

export interface EmailPropsMap {
  welcome: WelcomeEmailProps;
  'password-reset': PasswordResetEmailProps;
  'initial-password': InitialPasswordEmailProps;
  'proposal-sent': ProposalSentEmailProps;
  'proposal-accepted-internal': ProposalAcceptedInternalEmailProps;
  'proposal-rejected-internal': ProposalRejectedInternalEmailProps;
  'client-welcome': ClientWelcomeEmailProps;
  'contract-celebration': ContractCelebrationEmailProps;
}

export type EmailTemplateName = keyof EmailPropsMap;

const TEMPLATE_COMPONENTS: Record<EmailTemplateName, ComponentType<any>> = {
  welcome: WelcomeEmail,
  'password-reset': PasswordResetEmail,
  'initial-password': InitialPasswordEmail,
  'proposal-sent': ProposalSentEmail,
  'proposal-accepted-internal': ProposalAcceptedInternalEmail,
  'proposal-rejected-internal': ProposalRejectedInternalEmail,
  'client-welcome': ClientWelcomeEmail,
  'contract-celebration': ContractCelebrationEmail,
};

const TEMPLATE_SUBJECTS: Record<EmailTemplateName, (props: any) => string> = {
  welcome: welcomeSubject,
  'password-reset': passwordResetSubject,
  'initial-password': initialPasswordSubject,
  'proposal-sent': proposalSentSubject,
  'proposal-accepted-internal': proposalAcceptedInternalSubject,
  'proposal-rejected-internal': proposalRejectedInternalSubject,
  'client-welcome': clientWelcomeSubject,
  'contract-celebration': contractCelebrationSubject,
};

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);
  private readonly transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT ?? 587),
    secure: process.env.EMAIL_SECURE === 'true',
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASSWORD },
  });

  async send<T extends EmailTemplateName>(
    template: T,
    to: string,
    props: EmailPropsMap[T],
  ): Promise<void> {
    try {
      const Component = TEMPLATE_COMPONENTS[template];
      const html = await render(React.createElement(Component, props));
      const subject = TEMPLATE_SUBJECTS[template](props);

      await this.transporter.sendMail({
        from: `"${process.env.EMAIL_FROM_NAME ?? process.env.EMAIL_NAME}" <${process.env.EMAIL_FROM}>`,
        to,
        subject,
        html,
        attachments: [
          {
            filename: 'greenbush-logo.png',
            path: path.join(__dirname, 'assets', 'logo.png'),
            cid: 'greenbush-logo',
            contentDisposition: 'inline',
          },
        ],
      });
    } catch (err) {
      this.logger.error(`Falha ao enviar email '${template}' para ${to}:`, err);
      throw err;
    }
  }
}
