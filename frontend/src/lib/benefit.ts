// How a policy pays out. Values match the BenefitOption enum on the server.
export const BENEFIT_OPTIONS = [
  { value: 'BURIAL_SERVICE', label: 'Burial service', hint: 'We and our trusted partners arrange the funeral.' },
  { value: 'CASH_BENEFIT', label: 'Cash benefit', hint: 'A cash payout to your beneficiary.' },
] as const;

export type BenefitOption = (typeof BENEFIT_OPTIONS)[number]['value'];

export const benefitLabel = (value: string | null | undefined) =>
  BENEFIT_OPTIONS.find((o) => o.value === value)?.label ?? '';
