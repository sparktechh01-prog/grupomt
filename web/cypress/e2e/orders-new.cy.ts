// ── Helpers ───────────────────────────────────────────────────────────────

function fillStep1PessoaSingular(stamp: number) {
  cy.get('[data-testid="order-toggle-new-client"]').click();
  cy.get('[data-testid="order-new-client-form"]').should("be.visible");
  cy.get('[data-testid="order-client-kind-PESSOA_SINGULAR"]').click();
  cy.get('[data-testid="order-new-client-name"]').type(`João Nkosi ${stamp}`);
  cy.get('[data-testid="order-new-client-email"]').type(
    `joao.nkosi+${stamp}@test.gb.co.mz`,
  );
  cy.get('[data-testid="order-new-client-submit"]').click();
  cy.get('[data-testid="order-client-search"]').should(
    "contain.value",
    `João Nkosi ${stamp}`,
  );
}

function fillStep1Empresa(stamp: number) {
  cy.get('[data-testid="order-toggle-new-client"]').click();
  cy.get('[data-testid="order-new-client-form"]').should("be.visible");
  cy.get('[data-testid="order-client-kind-EMPRESA"]').click();
  cy.get('[data-testid="order-new-client-name"]').type(`Maria Sitoe ${stamp}`);
  cy.get('[data-testid="order-new-client-company"]').type(
    `GreenBush Parceiros ${stamp} Lda`,
  );
  cy.get('[data-testid="order-new-client-email"]').type(
    `maria.sitoe+${stamp}@test.gb.co.mz`,
  );
  cy.get('[data-testid="order-new-client-submit"]').click();
  cy.get('[data-testid="order-client-search"]').should(
    "contain.value",
    `GreenBush Parceiros ${stamp} Lda`,
  );
}

// ── Suite ────────────────────────────────────────────────────────────────

describe("Novo pedido", () => {
  beforeEach(() => {
    cy.login();
    cy.visit("/admin/orders/new");
    cy.contains("h1", "Novo pedido").should("be.visible");
    // Aguarda hidratação React + categorias da API
    cy.get('[data-testid="order-categories"] button', {
      timeout: 20000,
    }).should("have.length.at.least", 1);
    cy.get('[data-testid="order-next"]').should("be.visible");
  });

  // ── Validações ──────────────────────────────────────────────────────────

  it("bloqueia o passo 1 sem cliente, nome nem categoria", () => {
    cy.get('[data-testid="order-next"]').click();
    cy.get('[data-testid="order-error-clientId"]')
      .should("exist")
      .and("contain", "cliente");
    cy.get('[data-testid="order-error-eventName"]')
      .should("exist")
      .and("contain", "nome do evento");
    cy.get('[data-testid="order-error-category"]')
      .should("exist")
      .and("contain", "categoria");
  });

  it("bloqueia criação de cliente sem nome e email", () => {
    cy.get('[data-testid="order-toggle-new-client"]').click();
    cy.get('[data-testid="order-new-client-form"]').should("be.visible");
    cy.get('[data-testid="order-new-client-submit"]').click();
    cy.get('[data-testid="order-new-client-error"]')
      .should("be.visible")
      .and("contain", "Nome e email são obrigatórios");
  });

  it("exige nome da empresa quando o tipo é Empresa", () => {
    cy.get('[data-testid="order-toggle-new-client"]').click();
    cy.get('[data-testid="order-client-kind-EMPRESA"]').click();
    cy.get('[data-testid="order-new-client-name"]').type("Contacto Teste");
    cy.get('[data-testid="order-new-client-email"]').type(
      "contacto@empresa.test",
    );
    cy.get('[data-testid="order-new-client-submit"]').click();
    cy.get('[data-testid="order-new-client-error"]')
      .should("be.visible")
      .and("contain", "nome da empresa é obrigatório");
  });

  it("bloqueia o passo 2 sem briefing", () => {
    const stamp = Date.now();
    fillStep1PessoaSingular(stamp);
    cy.get('[data-testid="order-event-name"]').type(
      `Evento Sem Briefing ${stamp}`,
    );
    cy.get('[data-testid="order-category-Evento"]').click();
    cy.get('[data-testid="order-next"]').click();

    cy.get('[data-testid="order-briefing"]').should("be.visible");
    cy.get('[data-testid="order-next"]').click();
    cy.get('[data-testid="order-error-briefing"]')
      .should("exist")
      .and("contain", "briefing é obrigatório");
  });

  // ── Criação — Pessoa Singular ───────────────────────────────────────────

  it("cria pedido como Pessoa Singular — categoria Evento, tipo Feira", () => {
    const stamp = Date.now();
    const eventName = `Feira de Arte ${stamp}`;

    // Passo 1 — Identificação
    fillStep1PessoaSingular(stamp);
    cy.get('[data-testid="order-event-name"]').type(eventName);
    cy.get('[data-testid="order-category-Evento"]').click();
    cy.get('[data-testid="order-category-Evento"]').should(
      "have.class",
      "border-primary",
    );

    cy.get('[data-testid="order-next"]').click();

    // Passo 2 — Detalhes
    cy.get('[data-testid="order-briefing"]').should("be.visible");
    // Tipo de evento: Feira
    cy.contains("button", "Feira").click();
    cy.contains("button", "Feira").should("have.class", "border-primary");
    cy.get('[data-testid="order-briefing"]').type(
      `Feira de arte ao ar livre no jardim municipal. Esperamos receber artistas locais e internacionais. Pedido criado em teste automatizado ${stamp}.`,
    );
    cy.get('[data-testid="order-next"]').click();

    // Passo 3 — Logística
    cy.contains("Logística").should("be.visible");
    cy.contains("label, span, p", "Nome do local")
      .closest("div")
      .find("input")
      .type("Jardim Municipal de Maputo");
    cy.contains("label, span, p", "Localização")
      .closest("div")
      .find("input")
      .type("Av. Eduardo Mondlane, Maputo");
    cy.contains("label, span, p", "Convidados esperados")
      .closest("div")
      .find("input")
      .type("500");
    cy.get('[data-testid="order-next"]').click();

    // Passo 4 — Qualificação
    cy.contains("Qualificação").should("be.visible");
    cy.contains("label, span, p", "Budget do Cliente")
      .closest("div")
      .find("input")
      .type("250000");
    cy.contains("button", "Alta").click();
    cy.get('[data-testid="order-submit"]').click();

    cy.url({ timeout: 20000 }).should("match", /\/admin\/orders\/[^/]+$/);
    cy.contains(eventName, { timeout: 10000 }).should("be.visible");
  });

  it("cria pedido como Pessoa Singular — categoria Festa", () => {
    const stamp = Date.now();
    const eventName = `Festa de Fim de Ano ${stamp}`;

    // Passo 1 — Identificação
    fillStep1PessoaSingular(stamp);
    cy.get('[data-testid="order-event-name"]').type(eventName);
    cy.get('[data-testid="order-category-Festa"]').click();
    cy.get('[data-testid="order-category-Festa"]').should(
      "have.class",
      "border-primary",
    );
    cy.get('[data-testid="order-next"]').click();

    // Passo 2 — Detalhes
    cy.get('[data-testid="order-briefing"]').type(
      `Festa corporativa de fim de ano para 200 colaboradores. Requer catering, decoração e DJ. Teste automatizado ${stamp}.`,
    );
    cy.get('[data-testid="order-next"]').click();

    // Passo 3 — Logística
    cy.get('[data-testid="order-next"]').click();

    // Passo 4 — Qualificação
    cy.contains("button", "Média").click();
    cy.get('[data-testid="order-submit"]').click();

    cy.url({ timeout: 20000 }).should("match", /\/admin\/orders\/[^/]+$/);
    cy.contains(eventName, { timeout: 10000 }).should("be.visible");
  });

  // ── Criação — Empresa ───────────────────────────────────────────────────

  it("cria pedido como Empresa — categoria Branding", () => {
    const stamp = Date.now();
    const eventName = `Lançamento de Marca ${stamp}`;

    // Passo 1 — Identificação
    fillStep1Empresa(stamp);
    cy.get('[data-testid="order-event-name"]').type(eventName);
    cy.get('[data-testid="order-category-Branding"]').click();
    cy.get('[data-testid="order-category-Branding"]').should(
      "have.class",
      "border-primary",
    );
    cy.get('[data-testid="order-next"]').click();

    // Passo 2 — Detalhes
    cy.get('[data-testid="order-briefing"]').should("be.visible");
    cy.get('[data-testid="order-briefing"]').type(
      `Evento de lançamento da nova identidade visual da empresa. Inclui apresentação institucional, cocktail e exposição de produtos. Teste automatizado ${stamp}.`,
    );
    // Adicionar condicionante
    cy.get(
      'input[placeholder*="condicionante"], input[placeholder*="Confirmação"]',
    ).type("Confirmação do espaço com 30 dias de antecedência");
    cy.contains("button", "Adicionar").click();
    cy.contains("Confirmação do espaço com 30 dias de antecedência").should(
      "be.visible",
    );

    cy.get('[data-testid="order-next"]').click();

    // Passo 3 — Logística
    cy.contains("Logística").should("be.visible");
    cy.contains("label, span, p", "Nome do local")
      .closest("div")
      .find("input")
      .type("Hotel Polana");
    cy.contains("label, span, p", "Localização")
      .closest("div")
      .find("input")
      .type("Av. Julius Nyerere, Maputo");
    cy.get('[data-testid="order-next"]').click();

    // Passo 4 — Qualificação
    cy.contains("Qualificação").should("be.visible");
    cy.contains("button", "Urgente").click();
    cy.contains("label, span, p", "Budget do Cliente")
      .closest("div")
      .find("input")
      .type("1500000");
    cy.get('[data-testid="order-submit"]').click();

    cy.url({ timeout: 20000 }).should("match", /\/admin\/orders\/[^/]+$/);
    cy.contains(eventName, { timeout: 10000 }).should("be.visible");
  });

  it("cria pedido como Empresa — categoria Evento, tipo Feira", () => {
    const stamp = Date.now();
    const eventName = `Feira Comercial ${stamp}`;

    // Passo 1 — Identificação
    fillStep1Empresa(stamp);
    cy.get('[data-testid="order-event-name"]').type(eventName);
    cy.get('[data-testid="order-category-Evento"]').click();
    cy.get('[data-testid="order-next"]').click();

    // Passo 2 — Detalhes
    cy.contains("button", "Feira").click();
    cy.get('[data-testid="order-briefing"]').type(
      `Feira comercial para exposição de produtos industriais. Stand de 20m² com necessidade de equipamento audiovisual. Teste automatizado ${stamp}.`,
    );
    cy.get('[data-testid="order-next"]').click();

    // Passo 3 — Logística
    cy.contains("label, span, p", "Convidados esperados")
      .closest("div")
      .find("input")
      .type("1000");
    cy.get('[data-testid="order-next"]').click();

    // Passo 4 — Qualificação
    cy.contains("button", "Alta").click();
    cy.get('[data-testid="order-submit"]').click();

    cy.url({ timeout: 20000 }).should("match", /\/admin\/orders\/[^/]+$/);
    cy.contains(eventName, { timeout: 10000 }).should("be.visible");
  });
});
