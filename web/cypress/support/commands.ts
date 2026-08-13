/// <reference types="cypress" />

Cypress.Commands.add(
  "login",
  (email = "admin@gb.co.mz", password = "ChangeMe123!") => {
    cy.session([email, password], () => {
      cy.visit("/login");
      cy.get("#email").clear().type(email);
      cy.get("#password").clear().type(password);
      cy.contains("button", "Entrar").click();
      cy.url().should("not.include", "/login");
    });
  },
);

declare global {
  namespace Cypress {
    interface Chainable {
      login(email?: string, password?: string): Chainable<void>;
    }
  }
}

export {};
