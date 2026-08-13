import { SetMetadata } from '@nestjs/common';

export const REQUIRE_COMPANY_CONTEXT_KEY = 'REQUIRE_COMPANY_CONTEXT';

/**
 * Exige que a sessão tenha uma empresa activa seleccionada (Session.
 * activeCompanyId) e que o utilizador tenha uma CompanyMembership activa
 * nessa empresa. Ver CompanyContextGuard — sem este decorator o guard é
 * um no-op, tal como RequireSection/SectionAccessGuard.
 */
export const RequireCompanyContext = () =>
  SetMetadata(REQUIRE_COMPANY_CONTEXT_KEY, true);
