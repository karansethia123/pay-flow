/**
 * Org membership check.
 *
 * In production this should hit your own API (e.g. POST /api/check-org) to
 * determine whether an organization already exists for the given email/phone.
 * The stub below mimics the shape so swapping in a real fetch is a one-liner.
 */

export interface CheckOrganizationInput {
  email: string
  phone: string
}

export interface CheckOrganizationResult {
  exists: boolean
}

const TEST_EMAIL = 'karan@gm.com'
const TEST_PHONE = '9999499802'

export async function checkOrganization(
  input: CheckOrganizationInput
): Promise<CheckOrganizationResult> {
  // Simulate network latency so the UI behaves the same as it will in prod.
  await new Promise((resolve) => setTimeout(resolve, 200))

  const email = input.email.trim().toLowerCase()
  const phone = input.phone.trim()

  const exists = email === TEST_EMAIL || phone === TEST_PHONE
  return { exists }
}
