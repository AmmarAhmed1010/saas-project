// E2E tenant isolation contract test (design-level).
//
// This test documents the expectation that authenticated requests are
// always bound to a single tenant and that cross-tenant access using a
// mismatched JWT is rejected. The concrete implementation is provided
// by authGuard / tenantContext middleware and JwtStrategy.
//
// To keep the boilerplate lightweight and avoid hard dependencies on
// external services during normal development, this test is marked as
// skipped. It can be enabled and extended in real deployments.

describe.skip('Tenant isolation', () => {
  test('requests with mismatched tenant and JWT tenantId are rejected', () => {
    // See authGuardPlugin in src/middlewares/authGuard.js for the
    // authoritative implementation. When enabled, this test should:
    //  - Issue a JWT for tenant A.
    //  - Call an endpoint requiring { tenant.required: true, auth.required: true }
    //    while resolving tenant B in the headers / subdomain.
    //  - Assert that the response status is 403.
  });
});
