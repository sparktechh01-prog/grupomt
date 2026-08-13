describe("Tela de Login", () => {
  beforeEach(() => {
    cy.visit("/login");
  });

  it("deve exibir erro com palavra-passe incorrecta", () => {
    cy.get("#email").type("admin@gb.co.mz");
    cy.get("#password").type("SenhaErrada999!");
    cy.contains("button", "Entrar").click();

    cy.url().should("include", "/login");
    cy.get('[role="alert"]').should("be.visible").and("not.be.empty");
  });

  it("deve bloquear envio com campos vazios", () => {
    cy.contains("button", "Entrar").click();

    cy.url().should("include", "/login");
    // Validação nativa HTML (required) — a app não mostra texto custom nestes casos
    cy.get("#email")
      .invoke("prop", "validity")
      .its("valueMissing")
      .should("be.true");
  });

  it("deve bloquear email com formato inválido", () => {
    cy.get("#email").type("emailinvalido.com");
    cy.get("#password").type("ChangeMe123!");
    cy.contains("button", "Entrar").click();

    cy.url().should("include", "/login");
    cy.get("#email")
      .invoke("prop", "validity")
      .its("typeMismatch")
      .should("be.true");
  });

  it("deve fazer login com credenciais válidas", () => {
    cy.get("#email").type("admin@gb.co.mz");
    cy.get("#password").type("ChangeMe123!");
    cy.contains("button", "Entrar").click();

    cy.url().should("not.include", "/login");
  });
});
